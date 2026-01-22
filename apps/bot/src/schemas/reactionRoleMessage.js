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
