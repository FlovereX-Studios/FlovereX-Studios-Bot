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
const { LevelProfile, LevelSettings } = require("@floverex/data-models");
const { createLogger } = require("@floverex/shared-logger");

const router = express.Router();
const logger = createLogger("FlovereX API - Levels");

// GET /api/levels/profiles/:guildId
// Get leaderboard for a guild
router.get("/profiles/:guildId", async (req, res, next) => {
  try {
    const { guildId } = req.params;
    let { limit = 50, skip = 0, sortBy = "level" } = req.query;

    if (!guildId || typeof guildId !== "string") {
      return res.status(400).json({ error: "guildId is required" });
    }

    // Validate and sanitize numeric inputs
    limit = Math.min(Math.max(parseInt(limit) || 50, 1), 200); // Max 200 results
    skip = Math.max(parseInt(skip) || 0, 0);

    // Validate sortBy parameter to prevent injection
    if (!"level|totalxp".includes(sortBy)) {
      sortBy = "level";
    }

    // Build sort query
    const sortQuery =
      sortBy === "totalxp"
        ? { totalXp: -1, level: -1 }
        : { level: -1, totalXp: -1 };

    const profiles = await LevelProfile.find({ guildId })
      .sort(sortQuery)
      .skip(Number(skip))
      .limit(Number(limit))
      .lean();

    const total = await LevelProfile.countDocuments({ guildId });

    res.json({
      data: profiles,
      pagination: {
        total,
        limit: Number(limit),
        skip: Number(skip),
        pages: Math.ceil(total / Number(limit)),
      },
    });
  } catch (error) {
    next(error);
  }
});

// GET /api/levels/profiles/:guildId/:userId
// Get a specific user's level profile
router.get("/profiles/:guildId/:userId", async (req, res, next) => {
  try {
    const { guildId, userId } = req.params;

    if (
      !guildId ||
      !userId ||
      typeof guildId !== "string" ||
      typeof userId !== "string"
    ) {
      return res.status(400).json({ error: "guildId and userId are required" });
    }

    // Validate ID format (Discord IDs are numeric strings)
    if (!guildId.match(/^\d+$/) || !userId.match(/^\d+$/)) {
      return res
        .status(400)
        .json({ error: "Invalid guildId or userId format" });
    }

    const profile = await LevelProfile.findOne({ guildId, userId }).lean();

    if (!profile) {
      return res.status(404).json({ error: "Profile not found" });
    }

    // Calculate rank
    const rank = await LevelProfile.countDocuments({
      guildId,
      $or: [
        { level: { $gt: profile.level } },
        {
          level: profile.level,
          totalXp: { $gt: profile.totalXp },
        },
      ],
    });

    res.json({
      data: profile,
      rank: rank + 1,
    });
  } catch (error) {
    next(error);
  }
});

// GET /api/levels/settings/:guildId
// Get level settings for a guild
router.get("/settings/:guildId", async (req, res, next) => {
  try {
    const { guildId } = req.params;

    if (!guildId || typeof guildId !== "string") {
      return res.status(400).json({ error: "guildId is required" });
    }

    // Validate guildId is numeric (Discord format)
    if (!guildId.match(/^\d+$/)) {
      return res.status(400).json({ error: "Invalid guildId format" });
    }

    let settings = await LevelSettings.findOne({ guildId }).lean();

    if (!settings) {
      settings = await LevelSettings.create({ guildId });
      settings = settings.toObject();
    }

    res.json({ data: settings });
  } catch (error) {
    next(error);
  }
});

// PATCH /api/levels/settings/:guildId
// Update level settings for a guild
router.patch("/settings/:guildId", async (req, res, next) => {
  try {
    const { guildId } = req.params;
    const updates = req.body;

    if (!guildId) {
      return res.status(400).json({ error: "guildId is required" });
    }

    // Validate update fields
    const allowedFields = [
      "enabled",
      "cooldownMs",
      "xpMin",
      "xpMax",
      "announceChannelId",
      "levelUpMessage",
      "roleRewards",
    ];

    const filteredUpdates = {};
    for (const key of allowedFields) {
      if (key in updates) {
        filteredUpdates[key] = updates[key];
      }
    }

    const settings = await LevelSettings.findOneAndUpdate(
      { guildId },
      { $set: filteredUpdates },
      {
        upsert: true,
        new: true,
        setDefaultsOnInsert: true,
      },
    );

    logger.info(
      { guildId, updates: Object.keys(filteredUpdates) },
      "Updated level settings",
    );

    res.json({ data: settings });
  } catch (error) {
    next(error);
  }
});

// GET /api/levels/rank/:guildId/:userId
// Get user's rank and percentile
router.get("/rank/:guildId/:userId", async (req, res, next) => {
  try {
    const { guildId, userId } = req.params;

    if (!guildId || !userId) {
      return res.status(400).json({ error: "guildId and userId are required" });
    }

    const profile = await LevelProfile.findOne({ guildId, userId }).lean();

    if (!profile) {
      return res.status(404).json({ error: "Profile not found" });
    }

    // Calculate rank and percentile
    const usersWithHigherRank = await LevelProfile.countDocuments({
      guildId,
      $or: [
        { level: { $gt: profile.level } },
        {
          level: profile.level,
          totalXp: { $gt: profile.totalXp },
        },
      ],
    });

    const totalUsers = await LevelProfile.countDocuments({ guildId });
    const rank = usersWithHigherRank + 1;
    const percentile = ((totalUsers - usersWithHigherRank) / totalUsers) * 100;

    res.json({
      data: profile,
      rank,
      percentile: Math.round(percentile * 10) / 10,
      totalUsers,
    });
  } catch (error) {
    next(error);
  }
});

// POST /api/levels/profiles/:guildId/:userId/xp
// Add XP to a user (for external integrations)
router.post("/profiles/:guildId/:userId/xp", async (req, res, next) => {
  try {
    const { guildId, userId } = req.params;
    const { xpAmount, reason } = req.body;

    if (!guildId || !userId || !xpAmount) {
      return res.status(400).json({
        error: "guildId, userId, and xpAmount are required",
      });
    }

    const xpNum = Number(xpAmount);
    if (!Number.isFinite(xpNum) || xpNum <= 0) {
      return res
        .status(400)
        .json({ error: "xpAmount must be a positive number" });
    }

    let profile = await LevelProfile.findOne({ guildId, userId });

    if (!profile) {
      profile = new LevelProfile({ guildId, userId });
    }

    profile.totalXp += xpNum;
    profile.xp += xpNum;
    await profile.save();

    logger.info(
      { guildId, userId, xpAmount: xpNum, reason },
      "Added XP to profile via API",
    );

    res.json({
      data: profile,
      message: `Added ${xpNum} XP to ${userId}`,
    });
  } catch (error) {
    next(error);
  }
});

// GET /api/levels/stats/:guildId
// Get overall level system stats for a guild
router.get("/stats/:guildId", async (req, res, next) => {
  try {
    const { guildId } = req.params;

    if (!guildId) {
      return res.status(400).json({ error: "guildId is required" });
    }

    const totalProfiles = await LevelProfile.countDocuments({ guildId });
    const totalXpDistributed = await LevelProfile.aggregate([
      { $match: { guildId } },
      { $group: { _id: null, totalXp: { $sum: "$totalXp" } } },
    ]);

    const topLevel = await LevelProfile.findOne({ guildId })
      .sort({ level: -1 })
      .lean();

    const stats = {
      totalProfiles,
      totalXpDistributed: totalXpDistributed[0]?.totalXp || 0,
      topLevel: topLevel?.level || 0,
      averageLevel:
        totalProfiles > 0
          ? Math.round(
              (
                await LevelProfile.aggregate([
                  { $match: { guildId } },
                  { $group: { _id: null, avgLevel: { $avg: "$level" } } },
                ])
              )[0]?.avgLevel * 100,
            ) / 100
          : 0,
    };

    res.json({ data: stats });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
