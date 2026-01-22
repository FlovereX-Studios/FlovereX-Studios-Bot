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

const mongoose = require("mongoose");

const RewardSchema = new mongoose.Schema(
  {
    type: {
      type: String,
      enum: ["ROLE", "ITEM", "ROBLOX_BADGE", "XP", "POINTS", "CUSTOM"],
      required: true,
    },
    payload: { type: mongoose.Schema.Types.Mixed, required: true },
  },
  { _id: false }
);

const EventScheduleSchema = new mongoose.Schema(
  {
    guildId: { type: String, required: true, index: true },
    name: { type: String, required: true },
    category: {
      type: String,
      enum: ["EVENT", "GIVEAWAY", "QUEST"],
      default: "EVENT",
    },
    description: { type: String },
    channelId: { type: String },
    hostUserId: { type: String },
    startAt: { type: Date },
    endAt: { type: Date },
    repeat: {
      cron: { type: String },
      timezone: { type: String, default: "UTC" },
      active: { type: Boolean, default: false },
    },
    status: {
      type: String,
      enum: ["SCHEDULED", "LIVE", "COMPLETED", "CANCELLED"],
      default: "SCHEDULED",
    },
    rewards: [RewardSchema],
    config: {
      participationRoleIds: [String],
      maxWinners: { type: Number, default: 1 },
      autoPublish: { type: Boolean, default: false },
      xpMultiplier: { type: Number, default: 1 },
      robloxExperienceId: { type: String },
    },
    telemetry: {
      totalParticipants: { type: Number, default: 0 },
      completedRuns: { type: Number, default: 0 },
      lastRunAt: { type: Date },
    },
  },
  {
    timestamps: true,
  }
);

EventScheduleSchema.index({ guildId: 1, name: 1 }, { unique: true });

module.exports =
  mongoose.models.EventSchedule ||
  mongoose.model("EventSchedule", EventScheduleSchema);
