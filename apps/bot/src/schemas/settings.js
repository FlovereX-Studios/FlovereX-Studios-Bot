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

const { Schema, model } = require("mongoose");

const settingsSchema = new Schema({
  guildId: { type: String, required: true, unique: true },

  loggingEnabled: { type: Boolean, default: true },
  logChannel: { type: String, default: null },

  trelloEnabled: { type: Boolean, default: true },
  trelloChannel: { type: String, default: null },

  // auto-assign roles when a user joins
  autoRoles: { type: [String], default: [] },

  // verified roles: assigned to users after successful Roblox verification
  verifiedRoles: { type: [String], default: [] },

  // unverified role: removed from users after successful Roblox verification
  unverifiedRole: { type: String, default: null },

  // welcome message configuration
  welcomeEnabled: { type: Boolean, default: true },
  welcomeChannel: { type: String, default: null },
  welcomeMessage: {
    type: String,
    default: null,
    maxlength: 2000,
  },
});

settingsSchema.index({ guildId: 1 });

module.exports = model("Settings", settingsSchema);
