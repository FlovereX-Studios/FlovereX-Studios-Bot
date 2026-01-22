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

const express = require("express");
const { AutomodConfig, AutomodAction } = require("@floverex/data-models");
const { createLogger } = require("@floverex/shared-logger");

const router = express.Router();
const logger = createLogger("FlovereX API - AutoMod");

// Get automod config for a guild
router.get("/config/:guildId", async (req, res, next) => {
  try {
    const { guildId } = req.params;
    const config = await AutomodConfig.findOne({ guildId }).lean();

    if (!config) {
      return res.status(404).json({ error: "AutoMod config not found" });
    }

    res.json({ data: config });
  } catch (error) {
    next(error);
  }
});

// Update automod rule
router.patch("/config/:guildId/rule/:ruleType", async (req, res, next) => {
  try {
    const { guildId, ruleType } = req.params;
    const { enabled, threshold, timewindow, action, actionDuration } = req.body;

    const config = await AutomodConfig.findOne({ guildId });
    if (!config) {
      return res.status(404).json({ error: "Config not found" });
    }

    let rule = config.rules.find((r) => r.type === ruleType);
    if (!rule) {
      return res
        .status(400)
        .json({ error: `Rule ${ruleType} not found` });
    }

    if (enabled !== undefined) rule.enabled = enabled;
    if (threshold !== undefined) rule.threshold = threshold;
    if (timewindow !== undefined) rule.timewindow = timewindow;
    if (action !== undefined) rule.action = action;
    if (actionDuration !== undefined) rule.actionDuration = actionDuration;

    await config.save();
    logger.info(
      { guildId, ruleType, enabled },
      `Rule ${ruleType} updated`
    );

    res.json({ data: rule });
  } catch (error) {
    next(error);
  }
});

// Get automod stats
router.get("/stats/:guildId", async (req, res, next) => {
  try {
    const { guildId } = req.params;
    const config = await AutomodConfig.findOne({ guildId }).lean();

    if (!config) {
      return res.status(404).json({ error: "Config not found" });
    }

    res.json({
      data: {
        guildId,
        stats: config.stats,
        rulesCount: config.rules.length,
        enabledRules: config.rules.filter((r) => r.enabled).length,
      },
    });
  } catch (error) {
    next(error);
  }
});

// Reset stats
router.post("/stats/:guildId/reset", async (req, res, next) => {
  try {
    const { guildId } = req.params;

    const config = await AutomodConfig.findOneAndUpdate(
      { guildId },
      {
        $set: {
          "stats.messagesScanned": 0,
          "stats.actionsTriggered": 0,
          "stats.lastTriggeredAt": null,
        },
      },
      { new: true }
    );

    if (!config) {
      return res.status(404).json({ error: "Config not found" });
    }

    logger.info({ guildId }, "AutoMod stats reset");
    res.json({ data: config.stats });
  } catch (error) {
    next(error);
  }
});

// Get automod action history for a user
router.get("/actions/:guildId/:userId", async (req, res, next) => {
  try {
    const { guildId, userId } = req.params;
    const { limit = 50 } = req.query;

    const actions = await AutomodAction.find({ guildId, userId })
      .sort({ executedAt: -1 })
      .limit(Number(limit))
      .lean();

    res.json({ data: actions });
  } catch (error) {
    next(error);
  }
});

// Get automod stats by rule type
router.get("/stats/:guildId", async (req, res, next) => {
  try {
    const { guildId } = req.params;

    const config = await AutomodConfig.findOne({ guildId }).lean();
    if (!config) {
      return res.status(404).json({ error: "Config not found" });
    }

    // Get breakdown by rule
    const rulesTriggered = await AutomodAction.aggregate([
      { $match: { guildId } },
      {
        $group: {
          _id: "$rule",
          count: { $sum: 1 },
        },
      },
    ]);

    // Get recent actions
    const recentActions = await AutomodAction.find({ guildId })
      .sort({ executedAt: -1 })
      .limit(10)
      .lean();

    res.json({
      data: {
        messagesScanned: config.stats.messagesScanned,
        actionsTriggered: config.stats.actionsTriggered,
        rulesTriggered: Object.fromEntries(
          rulesTriggered.map((r) => [r._id, r.count])
        ),
        lastTriggeredAt: config.stats.lastTriggeredAt,
        recentActions,
      },
    });
  } catch (error) {
    next(error);
  }
});

// Log an automod action
router.post("/actions", async (req, res, next) => {
  try {
    const { guildId, userId, username, rule, action, messageContent, channelId, severity } = req.body;

    const automodAction = await AutomodAction.create({
      guildId,
      userId,
      username,
      rule,
      action,
      messageContent,
      channelId,
      severity: severity || "LOW",
    });

    res.status(201).json({ data: automodAction });
  } catch (error) {
    next(error);
  }
});

// Resolve an automod action
router.patch("/actions/:actionId/resolve", async (req, res, next) => {
  try {
    const { actionId } = req.params;
    const { resolvedBy, reason } = req.body;

    const action = await AutomodAction.findByIdAndUpdate(
      actionId,
      {
        $set: {
          resolved: true,
          resolvedBy,
          resolvedReason: reason,
        },
      },
      { new: true }
    );

    if (!action) {
      return res.status(404).json({ error: "Action not found" });
    }

    logger.info({ actionId }, "AutoMod action resolved");
    res.json({ data: action });
  } catch (error) {
    next(error);
  }
});

// Get escalation status for a user
router.get("/escalation/status/:guildId/:userId", async (req, res, next) => {
  try {
    const { guildId, userId } = req.params;

    const strikeCount = await require("@floverex/data-models")
      .Strike.countDocuments({ guildId, userId });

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

    const config = await AutomodConfig.findOne({ guildId }).lean();
    const strikeThreshold = config?.strikeThreshold || 3;
    const escalationEnabled = config?.escalationEnabled ?? true;

    res.json({
      data: {
        strikeCount,
        warnCount,
        recentWarns,
        strikeThreshold,
        escalationEnabled,
        escalationRisk:
          recentWarns >= strikeThreshold - 1
            ? "HIGH"
            : recentWarns >= strikeThreshold - 2
              ? "MEDIUM"
              : "LOW",
      },
    });
  } catch (error) {
    next(error);
  }
});

// Get recent escalations (strikes issued in last 30 days)
router.get("/escalations/recent/:guildId", async (req, res, next) => {
  try {
    const { guildId } = req.params;
    const limit = Number(req.query.limit) || 25;

    const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);

    const escalations = await AutomodAction.find({
      guildId,
      escalatedToStrike: true,
      executedAt: { $gte: thirtyDaysAgo },
    })
      .sort({ executedAt: -1 })
      .limit(limit)
      .lean();

    res.json({ data: escalations });
  } catch (error) {
    next(error);
  }
});

// Update escalation settings for a guild
router.patch("/escalation/settings/:guildId", async (req, res, next) => {
  try {
    const { guildId } = req.params;
    const { escalationEnabled, strikeThreshold } = req.body;

    const config = await AutomodConfig.findOneAndUpdate(
      { guildId },
      {
        $set: {
          escalationEnabled,
          strikeThreshold,
        },
      },
      { new: true }
    );

    if (!config) {
      return res.status(404).json({ error: "Config not found" });
    }

    logger.info(
      { guildId, escalationEnabled, strikeThreshold },
      "Escalation settings updated"
    );

    res.json({ data: config });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
