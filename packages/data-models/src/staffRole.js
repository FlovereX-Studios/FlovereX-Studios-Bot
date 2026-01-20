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
