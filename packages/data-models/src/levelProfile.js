const mongoose = require("mongoose");

const LevelProfileSchema = new mongoose.Schema(
  {
    guildId: { type: String, required: true },
    userId: { type: String, required: true },
    level: { type: Number, default: 0 },
    xp: { type: Number, default: 0 },
    totalXp: { type: Number, default: 0 },
    messageCount: { type: Number, default: 0 },
    lastMessageAt: { type: Date, default: null },
  },
  {
    timestamps: true,
  },
);

LevelProfileSchema.index({ guildId: 1, userId: 1 }, { unique: true });

module.exports =
  mongoose.models.LevelProfile ||
  mongoose.model("LevelProfile", LevelProfileSchema);
