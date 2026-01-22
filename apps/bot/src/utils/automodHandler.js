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

const { PermissionFlagsBits, EmbedBuilder } = require("discord.js");
const { AutomodConfig, AutomodAction } = require("@floverex/data-models");
const { createModerationCase } = require("./moderationCases");
const {
  trackWarningAndEscalate,
  getEscalationStatus,
  getNextActionByStrikes,
} = require("./escalation");
const { createLogger } = require("@floverex/shared-logger");

const logger = createLogger("AutoMod Handler");

/**
 * Get automod config for a guild with defaults
 */
async function getAutomodConfig(guildId) {
  let config = await AutomodConfig.findOne({ guildId }).lean();

  if (!config) {
    // Create default config if it doesn't exist
    config = {
      guildId,
      rules: [
        {
          type: "RAPID_MESSAGES",
          enabled: true,
          threshold: 5,
          timewindow: 10,
          action: "WARN",
        },
        {
          type: "MENTION_FLOOD",
          enabled: true,
          threshold: 5,
          timewindow: 10,
          action: "WARN",
        },
        {
          type: "LINK_FLOOD",
          enabled: true,
          threshold: 3,
          timewindow: 10,
          action: "WARN",
        },
        {
          type: "INVITE_LINK",
          enabled: true,
          threshold: 1,
          action: "WARN",
        },
        {
          type: "REPEATING_CHARS",
          enabled: true,
          threshold: 1,
          action: "WARN",
        },
      ],
      bypassRoles: [],
      bypassUsers: [],
      bypassChannels: [],
      escalationEnabled: true,
      strikeThreshold: 3,
      logChannelId: null,
      stats: {
        messagesScanned: 0,
        actionsTriggered: 0,
        lastTriggeredAt: null,
      },
    };
  }

  return config;
}

/**
 * Check if user should bypass automod
 */
function shouldBypass(message, config) {
  // Bot admins always bypass
  if (message.author.id === message.guild.ownerId) return true;

  // Check bypass roles
  if (config.bypassRoles?.length > 0) {
    const hasRole = message.member.roles.cache.some((r) =>
      config.bypassRoles.includes(r.id)
    );
    if (hasRole) return true;
  }

  // Check bypass users
  if (config.bypassUsers?.includes(message.author.id)) return true;

  // Check bypass channels
  if (config.bypassChannels?.includes(message.channelId)) return true;

  return false;
}

/**
 * Apply action for automod violation
 * @param {Message} message
 * @param {Object} detection Detection result from SpamTracker
 * @param {Object} config AutomodConfig
 */
async function applyAction(message, detection, config) {
  const { author, guild, channel, client } = message;
  const { action, duration } = detection;

  logger.info(
    { userId: author.id, guildId: guild.id, rule: detection.rule },
    `AutoMod triggered: ${detection.rule}`
  );

  try {
    // Delete the offending message
    await message.delete().catch(() => null);

    let actionTaken = false;
    let actionDescription = "";
    let escalationResult = null;

    if (action === "WARN") {
      // Send ephemeral warning
      await channel
        .send({
          content: `⚠️ ${author}, your message was removed for: **${detection.rule}**`,
          reply: { messageReference: message.id, failIfNotExists: false },
        })
        .then((msg) => setTimeout(() => msg.delete().catch(() => null), 5000));

      actionTaken = true;
      actionDescription = "Auto-warn";

      // Check escalation threshold
      // TODO: could cache this per user to avoid DB query every WARN
      if (config.escalationEnabled) {
        escalationResult = await trackWarningAndEscalate(
          guild.id,
          author.id,
          config.strikeThreshold || 3
        );

        if (escalationResult.escalated) {
          actionDescription += ` → **Escalated to Strike** (${escalationResult.strikeCount} strike${escalationResult.strikeCount !== 1 ? "s" : ""})`;
          logger.info(
            {
              userId: author.id,
              guildId: guild.id,
              strikeCount: escalationResult.strikeCount,
            },
            "User escalated to strike"
          );
        }
      }
    } else if (action === "MUTE") {
      // Apply timeout
      const durationMs = duration || 5 * 60 * 1000; // Default 5 min
      await message.member
        .timeout(durationMs, `AutoMod: ${detection.rule}`)
        .catch(() => null);

      actionTaken = true;
      actionDescription = `Auto-muted for ${Math.round(durationMs / 60000)}m`;
    } else if (action === "KICK") {
      await guild.members.kick(author.id, `AutoMod: ${detection.rule}`).catch(() => null);
      actionTaken = true;
      actionDescription = "Auto-kicked";
    } else if (action === "BAN") {
      await guild.members.ban(author.id, { reason: `AutoMod: ${detection.rule}` }).catch(() => null);
      actionTaken = true;
      actionDescription = "Auto-banned";
    }

    // Log to moderation cases
    if (actionTaken) {
      // Log to AutomodAction model for dashboard tracking
      try {
        await AutomodAction.create({
          guildId: guild.id,
          userId: author.id,
          username: author.username,
          rule: detection.rule,
          action,
          messageContent: message.content.substring(0, 500), // Store snippet
          channelId: message.channelId,
          severity:
            action === "BAN" ? "HIGH" : action === "KICK" ? "MEDIUM" : "LOW",
          escalatedToStrike: escalationResult?.escalated || false,
        });
      } catch (logErr) {
        logger.warn({ logErr }, "Failed to log automod action to database");
      }

      await createModerationCase(
        {
          guild,
          user: author,
          client,
          options: {
            getUser: () => author,
            getString: (key) => {
              const defaults = {
                reason: `${detection.rule}: ${JSON.stringify(detection.details)}`,
              };
              return defaults[key];
            },
          },
        },
        action.toLowerCase(),
        {
          targetUserId: author.id,
          reason: `${detection.rule} - ${JSON.stringify(detection.details)}`,
          metadata: {
            rule: detection.rule,
            details: detection.details,
            automod: true,
          },
        }
      );

      // Update stats
      await AutomodConfig.updateOne(
        { guildId: guild.id },
        {
          $inc: { "stats.actionsTriggered": 1 },
          $set: { "stats.lastTriggeredAt": new Date() },
        }
      );

      // Log to mod channel if configured
      if (config.logChannelId) {
        const logChannel = guild.channels.cache.get(config.logChannelId);
        if (logChannel) {
          const embed = new EmbedBuilder()
            .setColor(escalationResult?.escalated ? 0xff4444 : 0xff6b6b)
            .setTitle("🤖 AutoMod Action")
            .setDescription(`Rule: **${detection.rule}**`)
            .addFields(
              { name: "User", value: `${author} (${author.id})`, inline: true },
              { name: "Action", value: actionDescription, inline: true },
              {
                name: "Details",
                value: `\`\`\`json\n${JSON.stringify(detection.details, null, 2)}\`\`\``,
              }
            );

          // Add escalation info if applicable
          if (escalationResult?.escalated) {
            embed
              .addFields({
                name: "⚠️ Escalation Alert",
                value: `User has **${escalationResult.strikeCount}** strike${escalationResult.strikeCount !== 1 ? "s" : ""} (${escalationResult.recentWarnsInPeriod}/${config.strikeThreshold || 3} warns in 30d)`,
              })
              .setColor(0xff4444);
          }

          embed.setTimestamp();

          await logChannel.send({ embeds: [embed] }).catch(() => null);
        }
      }

      // Notify mods in thread (optional)
      if (config.notifyMods && actionDescription.includes("banned")) {
        try {
          await channel.send({
            content: `⚠️ **Moderators**: ${author} was ${actionDescription.toLowerCase()} by AutoMod for ${detection.rule}. Review in audit log.`,
            flags: ["SuppressNotifications"],
          });
        } catch (err) {
          logger.warn({ err }, "Failed to notify mods");
        }
      }
    }
  } catch (error) {
    logger.error(
      { error, userId: author.id, guildId: guild.id },
      "Failed to apply automod action"
    );
  }
}

/**
 * Update automod config for a guild
 */
async function updateAutomodConfig(guildId, updates) {
  return AutomodConfig.findOneAndUpdate(
    { guildId },
    { $set: updates },
    { upsert: true, new: true }
  );
}

module.exports = {
  getAutomodConfig,
  shouldBypass,
  applyAction,
  updateAutomodConfig,
};
