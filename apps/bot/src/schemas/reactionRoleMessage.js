const { Schema, model } = require("mongoose");

const reactionRoleEntrySchema = new Schema(
  {
    emojiId: { type: String, default: null },
    emojiName: { type: String, required: true },
    roleId: { type: String, required: true },
  },
  { _id: false },
);

const reactionRoleMessageSchema = new Schema(
  {
    guildId: { type: String, required: true, index: true },
    channelId: { type: String, required: true },
    messageId: { type: String, required: true, unique: true },
    title: { type: String, default: null },
    description: { type: String, default: null },
    color: { type: String, default: null },
    entries: { type: [reactionRoleEntrySchema], default: [] },
    createdBy: { type: String, default: null },
  },
  { timestamps: true },
);

reactionRoleMessageSchema.index({ guildId: 1, messageId: 1 });

module.exports = model("ReactionRoleMessage", reactionRoleMessageSchema);
