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
const { EventSchedule } = require("@floverex/data-models");
const { createLogger } = require("@floverex/shared-logger");

const router = express.Router();
const logger = createLogger("FlovereX API - Events");

router.get("/schedules", async (req, res, next) => {
  try {
    const { guildId, status } = req.query;

    const query = {};
    if (guildId) query.guildId = guildId;
    if (status) query.status = status;

    const schedules = await EventSchedule.find(query)
      .sort({ startAt: 1 })
      .lean();

    res.json({ data: schedules });
  } catch (error) {
    next(error);
  }
});

router.post("/schedules", async (req, res, next) => {
  try {
    const payload = req.body;

    // Validate required fields
    if (!payload.guildId || !payload.name) {
      return res.status(400).json({
        error: "guildId and name are required to create an event schedule.",
      });
    }

    // Validate field types and lengths
    if (
      typeof payload.guildId !== "string" ||
      typeof payload.name !== "string"
    ) {
      return res.status(400).json({
        error: "guildId and name must be strings.",
      });
    }

    if (
      payload.guildId.length === 0 ||
      payload.guildId.length > 50 ||
      payload.name.length === 0 ||
      payload.name.length > 200
    ) {
      return res.status(400).json({
        error: "guildId must be 1-50 chars, name must be 1-200 chars.",
      });
    }

    // Sanitize string fields
    const sanitizedPayload = {
      ...payload,
      guildId: payload.guildId.trim(),
      name: payload.name.trim(),
    };

    const schedule = await EventSchedule.create(sanitizedPayload);

    logger.info(
      {
        guildId: schedule.guildId,
        name: schedule.name,
        startAt: schedule.startAt,
      },
      "Created event schedule",
    );

    res.status(201).json({ data: schedule });
  } catch (error) {
    next(error);
  }
});

router.patch("/schedules/:id", async (req, res, next) => {
  try {
    const { id } = req.params;
    const updates = req.body;

    // Validate ObjectId format
    if (!id || !id.match(/^[0-9a-fA-F]{24}$/)) {
      return res.status(400).json({ error: "Invalid schedule ID format" });
    }

    const schedule = await EventSchedule.findByIdAndUpdate(id, updates, {
      new: true,
    });

    if (!schedule) {
      return res.status(404).json({ error: "Schedule not found" });
    }

    res.json({ data: schedule });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
