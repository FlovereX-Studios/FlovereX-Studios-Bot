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

/**
 * Migration script to fix verified tokens that still have an expiry date
 *
 * BUG: Verified tokens were being auto-deleted after 15 minutes due to expiresAt not being cleared
 * FIX: Set expiresAt to null for all verified tokens so they persist indefinitely
 *
 * Run with: node scripts/fix-verified-tokens-expiry.js
 */

require("dotenv").config();
const mongoose = require("mongoose");
const { VerificationToken } = require("@floverex/data-models");

async function fixVerifiedTokens() {
  try {
    console.log("Connecting to MongoDB...");
    await mongoose.connect(process.env.DATABASE_URI);
    console.log("✅ Connected to MongoDB");

    // Find all verified tokens that still have an expiry date
    const tokensToFix = await VerificationToken.find({
      verified: true,
      expiresAt: { $ne: null },
    });

    console.log(
      `Found ${tokensToFix.length} verified tokens with expiry dates`,
    );

    if (tokensToFix.length === 0) {
      console.log(
        "✅ No tokens need fixing. All verified tokens are already set to persist.",
      );
      await mongoose.disconnect();
      return;
    }

    // Update all verified tokens to clear expiry
    const result = await VerificationToken.updateMany(
      {
        verified: true,
        expiresAt: { $ne: null },
      },
      {
        $set: { expiresAt: null },
      },
    );

    console.log(
      `✅ Updated ${result.modifiedCount} verified tokens to persist indefinitely`,
    );
    console.log(
      "   These tokens will no longer be auto-deleted by the TTL index",
    );

    // Verify the fix
    const remaining = await VerificationToken.countDocuments({
      verified: true,
      expiresAt: { $ne: null },
    });

    if (remaining === 0) {
      console.log(
        "✅ Migration successful! All verified tokens now persist indefinitely.",
      );
    } else {
      console.warn(
        `⚠️ Warning: ${remaining} verified tokens still have expiry dates`,
      );
    }

    await mongoose.disconnect();
    console.log("Disconnected from MongoDB");
  } catch (error) {
    console.error("❌ Migration failed:", error);
    process.exit(1);
  }
}

fixVerifiedTokens();
