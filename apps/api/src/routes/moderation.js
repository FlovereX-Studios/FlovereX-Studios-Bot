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
const { ModerationCase } = require("@floverex/data-models");
const { createLogger } = require("@floverex/shared-logger");

const router = express.Router();
const logger = createLogger("FlovereX API - Moderation");

router.get("/cases", async (req, res, next) => {
  try {
    const { guildId, targetUserId, limit = 25, status, action, startDate, endDate } = req.query;

    const query = {};
    if (guildId) query.guildId = guildId;
    if (targetUserId) query.targetUserId = targetUserId;
    if (status) query.status = status;
    
    // Filter by action type (ban, kick, timeout, warn, strike)
    if (action) query.action = action;

    // Filter by date range if provided
    if (startDate || endDate) {
      query.createdAt = {};
      if (startDate) {
        const start = new Date(startDate);
        if (!isNaN(start.getTime())) {
          query.createdAt.$gte = start;
        }
      }
      if (endDate) {
        const end = new Date(endDate);
        if (!isNaN(end.getTime())) {
          query.createdAt.$lte = end;
        }
      }
    }

    const cases = await ModerationCase.find(query)
      .sort({ createdAt: -1 })
      .limit(Number(limit))
      .lean();

    res.json({ data: cases });
  } catch (error) {
    next(error);
  }
});

router.post("/cases", async (req, res, next) => {
  try {
    const payload = req.body;

    // Validate required fields are present and are strings
    if (
      !payload.guildId ||
      !payload.targetUserId ||
      !payload.moderatorId ||
      typeof payload.guildId !== "string" ||
      typeof payload.targetUserId !== "string" ||
      typeof payload.moderatorId !== "string"
    ) {
      return res.status(400).json({
        error:
          "guildId, targetUserId, and moderatorId are required strings to create a case.",
      });
    }

    // Sanitize string fields to prevent injection attacks
    const sanitizeString = (str) => String(str).trim().slice(0, 1000);
    const sanitizedPayload = {
      ...payload,
      guildId: sanitizeString(payload.guildId),
      targetUserId: sanitizeString(payload.targetUserId),
      moderatorId: sanitizeString(payload.moderatorId),
      reason: payload.reason ? sanitizeString(payload.reason) : undefined,
      targetTag: payload.targetTag
        ? sanitizeString(payload.targetTag)
        : undefined,
      moderatorTag: payload.moderatorTag
        ? sanitizeString(payload.moderatorTag)
        : undefined,
    };

    const latestCase = await ModerationCase.findOne({
      guildId: sanitizedPayload.guildId,
    })
      .sort({ caseNumber: -1 })
      .lean();

    const nextCaseNumber = latestCase ? latestCase.caseNumber + 1 : 1;

    const moderationCase = await ModerationCase.create({
      ...sanitizedPayload,
      caseNumber: nextCaseNumber,
    });

    logger.info(
      {
        caseNumber: moderationCase.caseNumber,
        guildId: moderationCase.guildId,
      },
      "Created moderation case",
    );

    res.status(201).json({ data: moderationCase });
  } catch (error) {
    next(error);
  }
});

router.patch("/cases/:id", async (req, res, next) => {
  try {
    const { id } = req.params;
    const updates = req.body;

    // Validate ObjectId format
    if (!id || !id.match(/^[0-9a-fA-F]{24}$/)) {
      return res.status(400).json({ error: "Invalid case ID format" });
    }

    // Prevent updating sensitive fields from API
    const allowedUpdates = [
      "status",
      "resolvedAt",
      "resolvedBy",
      "resolutionNote",
    ];
    const sanitizedUpdates = Object.keys(updates).reduce((acc, key) => {
      if (allowedUpdates.includes(key)) {
        acc[key] = updates[key];
      }
      return acc;
    }, {});

    const moderationCase = await ModerationCase.findByIdAndUpdate(
      id,
      sanitizedUpdates,
      {
        new: true,
      },
    );

    if (!moderationCase) {
      return res.status(404).json({ error: "Case not found" });
    }

    res.json({ data: moderationCase });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
