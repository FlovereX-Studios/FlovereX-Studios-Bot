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

const StrikeSchema = new mongoose.Schema(
  {
    guildId: {
      type: String,
      required: true,
    },
    userId: {
      type: String,
      required: true,
    },
    reason: {
      type: String,
      required: true,
    },
    issuedBy: {
      type: String,
      required: true,
    },
    caseId: {
      type: String,
      default: null,
    },
    source: {
      type: String,
      enum: ["automod", "manual"],
      default: "manual",
    },
    escalationContext: {
      rule: String,
      warnCount: Number,
      violationCount: Number,
    },
    timestamp: {
      type: Date,
      default: () => new Date(),
    },
  },
  {
    collection: "strikes",
  }
);

// Index for fast lookups
StrikeSchema.index({ guildId: 1, userId: 1, timestamp: -1 });

module.exports = mongoose.model("Strike", StrikeSchema);
