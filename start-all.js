const { spawn } = require("child_process");
const path = require("path");
const mongoose = require("mongoose");

console.log("🚀 Starting FlovereX Studios Bot Platform...");

// Run migration to fix verified tokens before starting services
async function runMigrations() {
  try {
    console.log("🔧 Running database migrations...");

    // Load environment variables
    require("dotenv").config();

    // Connect to MongoDB
    await mongoose.connect(process.env.DATABASE_URI);
    console.log("✅ Connected to MongoDB for migrations");

    // Import VerificationToken model
    const { VerificationToken } = require("@floverex/data-models");

    // Fix verified tokens that still have expiry dates
    const tokensToFix = await VerificationToken.countDocuments({
      verified: true,
      expiresAt: { $ne: null },
    });

    if (tokensToFix > 0) {
      console.log(
        `🔧 Fixing ${tokensToFix} verified tokens with expiry dates...`,
      );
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
        `✅ Fixed ${result.modifiedCount} verified tokens to persist indefinitely`,
      );
    } else {
      console.log("✅ All verified tokens are already configured correctly");
    }

    await mongoose.disconnect();
    console.log("✅ Migrations complete, starting services...\n");
  } catch (error) {
    console.error("❌ Migration failed:", error);
    console.log(
      "⚠️  Starting services anyway, but verified tokens may be lost!",
    );
  }
}

// Run migrations then start services
runMigrations().then(() => {
  // Start the API server
  const api = spawn("node", [path.join(__dirname, "apps/api/src/index.js")], {
    stdio: "inherit",
    env: process.env,
  });

  // Start the Discord bot
  const bot = spawn("node", [path.join(__dirname, "apps/bot/start.js")], {
    stdio: "inherit",
    env: process.env,
  });

  // Handle API process
  api.on("error", (err) => {
    console.error("❌ API process error:", err);
  });

  api.on("exit", (code) => {
    console.error(`❌ API exited with code ${code}`);
    process.exit(code);
  });

  // Handle Bot process
  bot.on("error", (err) => {
    console.error("❌ Bot process error:", err);
  });

  bot.on("exit", (code) => {
    console.error(`❌ Bot exited with code ${code}`);
    process.exit(code);
  });

  // Handle termination signals
  process.on("SIGINT", () => {
    console.log("\n🛑 Shutting down all services...");
    api.kill("SIGINT");
    bot.kill("SIGINT");
    process.exit(0);
  });

  process.on("SIGTERM", () => {
    console.log("\n🛑 Shutting down all services...");
    api.kill("SIGTERM");
    bot.kill("SIGTERM");
    process.exit(0);
  });

  console.log("✅ Both services started successfully!");
});
