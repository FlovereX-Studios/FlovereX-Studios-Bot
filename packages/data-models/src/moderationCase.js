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
