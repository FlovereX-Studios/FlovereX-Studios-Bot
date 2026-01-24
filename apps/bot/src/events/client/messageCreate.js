// floverexstudiosdiscordbot
//
// Copyright 2026 FlovereX Studios All Right Reserved
//
// You are strictly prohibited from:
//
// Copying or redistributing this code.
// Using this code in your own projects (private or commercial).
// Modifying this code and claiming it as your own.
// Permission to use this software is granted only to specific clients under a written contract.
//
// To purchase a license or host this bot, contact FlovereX Studios at: hello@floverex.dev.

const { Collection, EmbedBuilder } = require("discord.js");
const { LevelProfile } = require("@floverex/data-models");
const { createLogger } = require("@floverex/shared-logger");
const { getLevelSettings, formatLevelMessage } = require("../../utils/levels");
const {
  getAutomodConfig,
  shouldBypass,
  applyAction,
} = require("../../utils/automodHandler");
const { SpamTracker } = require("../../utils/spamTracker");

const logger = createLogger("LevelSystem");

const DEFAULT_COOLDOWN_MS = 60 * 1000;
const DEFAULT_XP_MIN = 5;
const DEFAULT_XP_MAX = 15;

const cooldowns = new Collection();
const spamTracker = new SpamTracker();

function getRequiredXp(level) {
  return 5 * Math.pow(level, 2) + 50 * level + 100;
}

function getRandomXp(min, max) {
  const lower = Number.isFinite(min) ? min : DEFAULT_XP_MIN;
  const upper = Number.isFinite(max) ? max : DEFAULT_XP_MAX;
  const floor = Math.max(1, Math.min(lower, upper));
  const ceil = Math.max(floor, Math.max(lower, upper));
  return Math.floor(Math.random() * (ceil - floor + 1)) + floor;
}

module.exports = {
  name: "messageCreate",
  async execute(message) {
    // Comprehensive null/undefined guards for all required properties
    if (!message || !message.guild || !message.author || message.author.bot) {
      return;
    }

    try {
      if (message.partial) {
        await message.fetch().catch(() => null);
        if (!message || !message.guild || !message.author) {
          return;
        }
      }

      const guildId = message.guild?.id;
      if (!guildId) {
        return;
      }

      // ===== AUTOMOD CHECK (runs first, early exit if action taken) =====
      try {
        const automodConfig = await getAutomodConfig(guildId);
        if (automodConfig && automodConfig.rules?.length > 0) {
          if (!shouldBypass(message, automodConfig)) {
            const detection = spamTracker.track(message, automodConfig.rules);
            if (detection) {
              // Update stats and apply action
              await applyAction(message, detection, automodConfig);
              return; // Exit early - message was actioned
            }
          }
        }

        // Update scan counter regardless
        if (automodConfig) {
          await automodConfig.updateOne(
            { guildId },
            { $inc: { "stats.messagesScanned": 1 } },
          );
        }
      } catch (automodError) {
        logger.warn(
          { error: automodError, guildId, errorMessage: automodError?.message },
          "AutoMod check failed, continuing",
        );
        // Don't stop event processing if automod fails
      }

      // ===== LEVEL SYSTEM (existing code) =====
      const userId = message.author.id;
      const settings = await getLevelSettings(guildId);
      if (!settings || settings.enabled === false) {
        return;
      }

      const cooldownMs = settings.cooldownMs ?? DEFAULT_COOLDOWN_MS;
      const xpMin = settings.xpMin ?? DEFAULT_XP_MIN;
      const xpMax = settings.xpMax ?? DEFAULT_XP_MAX;

      const key = `${guildId}:${userId}`;
      const now = Date.now();

      const lastTrigger = cooldowns.get(key) || 0;
      if (now - lastTrigger < cooldownMs) {
        return;
      }
      cooldowns.set(key, now);

      let profile = await LevelProfile.findOne({ guildId, userId });
      if (!profile) {
        profile = new LevelProfile({ guildId, userId });
      }

      const previousLevel = profile.level;

      const xpGain = getRandomXp(xpMin, xpMax);
      profile.messageCount += 1;
      profile.totalXp += xpGain;
      profile.xp += xpGain;
      profile.lastMessageAt = new Date(now);

      let leveledUp = false;
      let levelsGained = 0;
      while (profile.xp >= getRequiredXp(profile.level)) {
        const required = getRequiredXp(profile.level);
        profile.xp -= required;
        profile.level += 1;
        levelsGained += 1;
        leveledUp = true;
      }

      await profile.save();

      if (leveledUp) {
        const member = await message.guild.members
          .fetch(userId)
          .catch(() => null);

        const nextLevelXp = getRequiredXp(profile.level);
        const levelMessage = formatLevelMessage(settings.levelUpMessage, {
          user: member ? member : `<@${userId}>`,
          level: profile.level,
          xp: profile.xp,
          next_xp: nextLevelXp,
          total_xp: profile.totalXp,
        });
        const embed = new EmbedBuilder()
          .setColor(0x5865f2)
          .setTitle("Level Up!")
          .setDescription(levelMessage)
          .addFields(
            {
              name: "XP",
              value: `${profile.xp}/${nextLevelXp} to next level`,
            },
            {
              name: "Total XP",
              value: `${profile.totalXp}`,
              inline: true,
            },
            {
              name: "Messages",
              value: `${profile.messageCount}`,
              inline: true,
            },
          );

        let announceChannel = null;
        if (settings.announceChannelId) {
          announceChannel = await message.guild.channels
            .fetch(settings.announceChannelId)
            .catch(() => null);
        }
        const targetChannel = announceChannel || message.channel;

        await targetChannel.send({ embeds: [embed] }).catch(() => null);

        if (levelsGained > 1) {
          logger.info(
            { guildId, userId, levelsGained },
            "User gained multiple levels in one message",
          );
        }

        const rewards = (settings.roleRewards || [])
          .filter(
            (reward) =>
              Number.isFinite(reward.level) &&
              reward.roleId &&
              reward.level > previousLevel &&
              reward.level <= profile.level,
          )
          .sort((a, b) => a.level - b.level);

        if (member && rewards.length) {
          for (const reward of rewards) {
            const role = message.guild.roles.cache.get(reward.roleId);
            if (!role) continue;
            if (member.roles.cache.has(role.id)) continue;
            await member.roles.add(role).catch(() => null);
          }
        }
      }
    } catch (error) {
      logger.error({ err: error }, "Failed to process leveling for message");
    }
  },
};
