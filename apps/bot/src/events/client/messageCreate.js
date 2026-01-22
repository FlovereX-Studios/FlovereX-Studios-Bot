const { Collection, EmbedBuilder } = require("discord.js");
const { LevelProfile } = require("@floverex/data-models");
const { createLogger } = require("@floverex/shared-logger");
const { getLevelSettings, formatLevelMessage } = require("../../utils/levels");

const logger = createLogger("LevelSystem");

const DEFAULT_COOLDOWN_MS = 60 * 1000;
const DEFAULT_XP_MIN = 5;
const DEFAULT_XP_MAX = 15;

const cooldowns = new Collection();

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
    if (!message || !message.guild || message.author.bot) {
      return;
    }

    try {
      if (message.partial) {
        await message.fetch().catch(() => null);
        if (!message || !message.guild) {
          return;
        }
      }

      const guildId = message.guild.id;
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
