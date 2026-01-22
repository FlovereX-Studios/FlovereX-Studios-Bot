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

const RoleRewardSchema = new mongoose.Schema(
  {
    level: { type: Number, required: true },
    roleId: { type: String, required: true },
  },
  { _id: false },
);

const LevelSettingsSchema = new mongoose.Schema(
  {
    guildId: { type: String, required: true, unique: true },
    enabled: { type: Boolean, default: true },
    cooldownMs: { type: Number, default: 60_000 },
    xpMin: { type: Number, default: 5 },
    xpMax: { type: Number, default: 15 },
    announceChannelId: { type: String, default: null },
    levelUpMessage: {
      type: String,
      default: "🎉 {user} reached level {level}! ({xp}/{next_xp} XP)",
      maxlength: 500,
    },
    roleRewards: { type: [RoleRewardSchema], default: [] },
  },
  { timestamps: true },
);

module.exports =
  mongoose.models.LevelSettings ||
  mongoose.model("LevelSettings", LevelSettingsSchema);
