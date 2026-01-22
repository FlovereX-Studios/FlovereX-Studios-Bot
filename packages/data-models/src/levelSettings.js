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
