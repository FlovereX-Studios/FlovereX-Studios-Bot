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

const { Strike, AutomodAction } = require("@floverex/data-models");
const { createLogger } = require("@floverex/shared-logger");

const logger = createLogger("AutoMod Escalation");

// Main escalation logic - track warns and issue strikes
async function trackWarningAndEscalate(
  guildId,
  userId,
  strikeThreshold = 3,
  reason = "Escalated from AutoMod warnings",
) {
  try {
    // Get warns in last 30 days for this user
    const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);

    const recentWarns = await AutomodAction.countDocuments({
      guildId,
      userId,
      action: "WARN",
      executedAt: { $gte: thirtyDaysAgo },
      resolved: false, // Only count unresolved warns
    });

    // Total warns all time
    const totalWarns = await AutomodAction.countDocuments({
      guildId,
      userId,
      action: "WARN",
    });

    let escalated = false;
    let strikeCount = 0;

    // Check if threshold reached
    if (recentWarns >= strikeThreshold) {
      escalated = true;

      // Use atomic check to prevent race condition
      // Only create strike if one hasn't been created in last 24 hours
      const oneDayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);
      const existingRecentStrike = await Strike.findOne({
        guildId,
        userId,
        source: "automod",
        timestamp: { $gte: oneDayAgo },
      });

      if (!existingRecentStrike) {
        const strike = new Strike({
          guildId,
          userId,
          reason,
          issuedBy: "AUTOMOD", // System-issued
          source: "automod",
          escalationContext: {
            warnCount: recentWarns,
            violationCount: totalWarns,
          },
          timestamp: new Date(),
        });

        await strike.save();
      }

      strikeCount = await Strike.countDocuments({ guildId, userId });

      logger.info(
        { guildId, userId, strikeCount, recentWarns },
        "User escalated to strike via AutoMod",
      );

      // Mark recent warns as escalated with atomic operation
      await AutomodAction.updateMany(
        {
          guildId,
          userId,
          action: "WARN",
          executedAt: { $gte: thirtyDaysAgo },
          escalatedToStrike: false, // Only mark unescalated warns
        },
        { $set: { escalatedToStrike: true } },
      );
    }

    return {
      escalated,
      strikeCount,
      totalWarns,
      recentWarnsInPeriod: recentWarns,
    };
  } catch (error) {
    logger.error(
      { error, guildId, userId },
      "Failed to check escalation threshold",
    );
    return {
      escalated: false,
      strikeCount: 0,
      totalWarns: 0,
      recentWarnsInPeriod: 0,
    };
  }
}

/**
 * Get escalation status for a user
 */
async function getEscalationStatus(guildId, userId) {
  try {
    const strikeCount = await Strike.countDocuments({ guildId, userId });
    const warnCount = await AutomodAction.countDocuments({
      guildId,
      userId,
      action: "WARN",
    });

    const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    const recentWarns = await AutomodAction.countDocuments({
      guildId,
      userId,
      action: "WARN",
      executedAt: { $gte: thirtyDaysAgo },
      resolved: false,
    });

    return {
      strikeCount,
      warnCount,
      recentWarns,
    };
  } catch (error) {
    logger.error({ error, guildId, userId }, "Failed to get escalation status");
    return {
      strikeCount: 0,
      warnCount: 0,
      recentWarns: 0,
    };
  }
}

/**
 * Determine action based on strike count
 */
function getNextActionByStrikes(strikeCount) {
  // TODO: could make this configurable per guild later
  if (strikeCount === 0) return "WARN";
  if (strikeCount === 1) return "MUTE";
  if (strikeCount === 2) return "KICK";
  return "BAN";
}

module.exports = {
  trackWarningAndEscalate,
  getEscalationStatus,
  getNextActionByStrikes,
};
