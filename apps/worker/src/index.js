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

"use strict";

const path = require("path");

require("dotenv").config({
  path: path.resolve(__dirname, "../../../.env"),
});

const { loadConfig } = require("@floverex/shared-config");
const { createLogger } = require("@floverex/shared-logger");
const { connectToDatabase } = require("@floverex/shared-mongo");
const cron = require("node-cron");
const cronParser = require("cron-parser");
const { EventSchedule } = require("@floverex/data-models");
const { createRobloxBridge } = require("@floverex/roblox-bridge");

const config = loadConfig();
const logger = createLogger("FlovereX Worker");
const robloxBridge = createRobloxBridge();

async function bootstrap() {
  if (!config.databaseUri) {
    logger.error("DATABASE_URI missing, worker cannot start.");
    process.exit(1);
  }

  await connectToDatabase(config.databaseUri);
  logger.info("Worker connected to MongoDB");

  scheduleEventPolling();
}

function shouldRunImmediately(schedule) {
  if (!schedule.repeat?.active || !schedule.repeat?.cron) {
    return false;
  }

  try {
    const interval = cronParser.parseExpression(schedule.repeat.cron, {
      currentDate: new Date(),
      tz: schedule.repeat.timezone || "UTC",
    });

    const nextDate = interval.next().toDate();
    const diffMs = nextDate - Date.now();
    return diffMs <= 15 * 60 * 1000;
  } catch (error) {
    logger.warn({ error, scheduleId: schedule._id }, "Invalid cron expression");
    return false;
  }
}

async function handleSchedule(schedule) {
  logger.info(
    { scheduleId: schedule._id, name: schedule.name },
    "Processing schedule",
  );

  if (shouldRunImmediately(schedule)) {
    logger.info(
      { scheduleId: schedule._id },
      "Schedule is due soon; you can trigger immediate Discord notification here.",
    );

    if (schedule.config?.robloxExperienceId && schedule.rewards?.length) {
      const result = await robloxBridge.publishTopicMessage("fx-live-event", {
        scheduleId: schedule._id,
        name: schedule.name,
        action: "EVENT_SOON",
        startAt: schedule.startAt,
        rewards: schedule.rewards,
      });

      if (!result.success) {
        logger.warn(
          { scheduleId: schedule._id, error: result.error },
          "Failed to notify Roblox experience",
        );
      }
    }
  }

  // Future: Integrate with Discord / Roblox automation.
  await EventSchedule.updateOne(
    { _id: schedule._id },
    {
      $inc: { "telemetry.completedRuns": 1 },
      $set: { "telemetry.lastRunAt": new Date() },
    },
  );
}

function scheduleEventPolling() {
  // Poll every minute for schedules starting in the next 30 minutes.
  cron.schedule("* * * * *", async () => {
    try {
      const now = new Date();
      const upcomingWindow = new Date(now.getTime() + 30 * 60 * 1000);

      const schedules = await EventSchedule.find({
        status: { $in: ["SCHEDULED", "LIVE"] },
        startAt: { $lte: upcomingWindow },
      })
        .limit(50)
        .lean();

      if (schedules.length) {
        logger.info({ count: schedules.length }, "Found schedules to process");
      }

      await Promise.all(schedules.map(handleSchedule));
    } catch (error) {
      logger.error({ error }, "Failed to poll event schedules");
    }
  });

  logger.info("Scheduled event polling job (every minute)");
}

bootstrap().catch((error) => {
  logger.error({ error }, "Worker failed to start");
  process.exit(1);
});
