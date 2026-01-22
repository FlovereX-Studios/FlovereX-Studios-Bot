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

const AutomodRuleSchema = new mongoose.Schema(
  {
    type: {
      type: String,
      enum: [
        "RAPID_MESSAGES",
        "MENTION_FLOOD",
        "LINK_FLOOD",
        "CAPS_SPAM",
        "INVITE_LINK",
        "PROFANITY",
        "REPEATING_CHARS",
      ],
      required: true,
    },
    enabled: { type: Boolean, default: true },
    threshold: { type: Number, default: 5 }, // messages/mentions/links count
    timewindow: { type: Number, default: 10 }, // seconds
    action: {
      type: String,
      enum: ["WARN", "MUTE", "KICK", "BAN"],
      default: "WARN",
    },
    actionDuration: { type: Number }, // For MUTE: milliseconds; for others: undefined
    customMessage: { type: String }, // Custom response when triggered
  },
  { _id: false }
);

const AutomodConfigSchema = new mongoose.Schema(
  {
    guildId: { type: String, required: true, unique: true, index: true },
    
    // Rules (one per type)
    rules: [AutomodRuleSchema],
    
    // Whitelist
    bypassRoles: [String], // Roles that bypass automod
    bypassUsers: [String], // Users that bypass automod
    bypassChannels: [String], // Channels where automod doesn't apply
    
    // Escalation
    escalationEnabled: { type: Boolean, default: true },
    strikeThreshold: { type: Number, default: 3 }, // 3 warns = strike
    
    // Logging
    logChannelId: { type: String }, // Where to log automod actions
    notifyMods: { type: Boolean, default: true },
    
    // Stats
    stats: {
      messagesScanned: { type: Number, default: 0 },
      actionsTriggered: { type: Number, default: 0 },
      lastTriggeredAt: { type: Date },
    },
  },
  {
    timestamps: true,
  }
);

AutomodConfigSchema.index({ guildId: 1 });

module.exports =
  mongoose.models.AutomodConfig ||
  mongoose.model("AutomodConfig", AutomodConfigSchema);
