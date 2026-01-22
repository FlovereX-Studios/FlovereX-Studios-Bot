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

const ModerationCaseSchema = new mongoose.Schema(
  {
    guildId: { type: String, required: true, index: true },
    caseNumber: { type: Number, required: true },
    targetUserId: { type: String, required: true, index: true },
    targetTag: { type: String },
    moderatorId: { type: String, required: true },
    action: {
      type: String,
      required: true,
      enum: ["WARN", "MUTE", "KICK", "BAN", "TIMEOUT", "STRIKE", "NOTE"],
    },
    reason: { type: String, default: "No reason provided." },
    evidence: [
      {
        type: {
          url: String,
          label: String,
        },
        _id: false,
      },
    ],
    status: {
      type: String,
      enum: ["OPEN", "REVIEW", "RESOLVED", "APPEALED"],
      default: "OPEN",
    },
    escalated: {
      type: Boolean,
      default: false,
    },
    escalationNotes: { type: String },
    appeal: {
      submitted: { type: Boolean, default: false },
      notes: { type: String },
      resolvedBy: { type: String },
      resolvedAt: { type: Date },
    },
  },
  {
    timestamps: true,
  }
);

ModerationCaseSchema.index({ guildId: 1, caseNumber: 1 }, { unique: true });

module.exports =
  mongoose.models.ModerationCase ||
  mongoose.model("ModerationCase", ModerationCaseSchema);
