const mongoose = require("mongoose");

const AutomodActionSchema = new mongoose.Schema(
  {
    guildId: { type: String, required: true, index: true },
    userId: { type: String, required: true },
    username: { type: String },
    rule: {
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
    action: {
      type: String,
      enum: ["WARN", "MUTE", "KICK", "BAN"],
      required: true,
    },
    severity: {
      type: String,
      enum: ["LOW", "MEDIUM", "HIGH"],
      default: "LOW",
    },
    messageContent: { type: String }, // Snippet of message that triggered it
    channelId: { type: String },
    executedAt: { type: Date, default: Date.now, index: true },
    resolved: { type: Boolean, default: false },
    resolvedBy: { type: String }, // Moderator who resolved
    resolvedReason: { type: String },
    escalatedToStrike: { type: Boolean, default: false },
  },
  {
    timestamps: true,
  }
);

AutomodActionSchema.index({ guildId: 1, userId: 1, executedAt: -1 });
AutomodActionSchema.index({ guildId: 1, rule: 1 });
AutomodActionSchema.index({ executedAt: 1 }, { expireAfterSeconds: 7776000 }); // Auto-delete after 90 days

module.exports =
  mongoose.models.AutomodAction ||
  mongoose.model("AutomodAction", AutomodActionSchema);
