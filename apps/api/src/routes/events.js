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

    if (!payload.guildId || !payload.name) {
      return res.status(400).json({
        error: "guildId and name are required to create an event schedule.",
      });
    }

    const schedule = await EventSchedule.create(payload);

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
