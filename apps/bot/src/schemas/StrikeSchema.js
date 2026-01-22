const { Schema, model } = require("mongoose");

const StrikeSchema = new Schema({
  guildId: { type: String, required: true },
  userId: { type: String, required: true },
  reason: { type: String, required: true },
  issuedBy: { type: String, required: true },
  caseId: { type: String },
  timestamp: { type: Date, default: Date.now },
});

StrikeSchema.index({ guildId: 1, userId: 1, timestamp: -1 });

module.exports = model("Strike", StrikeSchema);
