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

const StaffRoleSchema = new mongoose.Schema(
  {
    guildId: { type: String, required: true, index: true },
    roleId: { type: String, required: true },
    name: { type: String, required: true },
    permissions: {
      moderation: { type: Boolean, default: false },
      events: { type: Boolean, default: false },
      analytics: { type: Boolean, default: false },
      escalations: { type: Boolean, default: false },
      settings: { type: Boolean, default: false },
    },
    dutySchedule: {
      enabled: { type: Boolean, default: false },
      timezone: { type: String, default: "UTC" },
      slots: [
        {
          day: { type: String }, // e.g. MON, TUE
          start: { type: String }, // HH:mm
          end: { type: String },
        },
      ],
    },
  },
  { timestamps: true }
);

StaffRoleSchema.index({ guildId: 1, roleId: 1 }, { unique: true });

module.exports =
  mongoose.models.StaffRole || mongoose.model("StaffRole", StaffRoleSchema);
