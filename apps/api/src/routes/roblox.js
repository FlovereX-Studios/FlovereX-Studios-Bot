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
const { createRobloxBridge } = require("@floverex/roblox-bridge");
const { createLogger } = require("@floverex/shared-logger");

const router = express.Router();
const bridge = createRobloxBridge();
const logger = createLogger("FlovereX API - Roblox");

router.get("/groups/:userId/roles", async (req, res, next) => {
  try {
    const { userId } = req.params;
    if (!userId) {
      return res.status(400).json({ error: "userId parameter is required." });
    }

    const roles = await bridge.fetchGroupRoles(userId);
    logger.info({ userId, roles: roles.length }, "Fetched Roblox group roles");
    res.json({ data: roles });
  } catch (error) {
    next(error);
  }
});

router.post("/topics/:topic", async (req, res, next) => {
  try {
    const { topic } = req.params;
    const { payload } = req.body || {};

    if (!topic) {
      return res.status(400).json({ error: "topic parameter is required." });
    }

    const result = await bridge.publishTopicMessage(topic, payload);
    if (!result.success) {
      logger.warn(
        { topic, error: result.error },
        "Roblox topic publish unsuccessful",
      );
      return res
        .status(502)
        .json({ error: result.error || "Failed to publish topic" });
    }

    logger.info({ topic }, "Roblox topic publish accepted");
    res.status(202).json({ success: true });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
