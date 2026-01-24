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

const VerificationTokenSchema = new mongoose.Schema(
  {
    guildId: { type: String, required: true },
    discordUserId: { type: String, required: true },
    discordUsername: { type: String },
    state: { type: String, required: true, unique: true, index: true },
    robloxUserId: { type: Number },
    robloxUsername: { type: String },
    verified: { type: Boolean, default: false },
    verifiedAt: { type: Date },
    rolesAssigned: { type: Boolean, default: false }, // Track if verified roles were assigned
    expiresAt: {
      type: Date,
      default: () => new Date(Date.now() + 15 * 60 * 1000),
      set: (value) => {
        // If verified, don't set expiry (keep indefinitely for audit trail and alt detection)
        // If unverified, keep the 15-minute expiry for security
        return this.verified ? null : value;
      },
    }, // 15 min expiry for unverified tokens only
    createdAt: { type: Date, default: Date.now },
  },
  {
    timestamps: true,
  },
);

// Auto-delete unverified tokens after 15 minutes (for security/cleanup)
// Verified tokens persist indefinitely for audit trail and alt-account detection
VerificationTokenSchema.index(
  { expiresAt: 1 },
  { expireAfterSeconds: 0, partialFilterExpression: { verified: false } },
);

module.exports =
  mongoose.models.VerificationToken ||
  mongoose.model("VerificationToken", VerificationTokenSchema);
