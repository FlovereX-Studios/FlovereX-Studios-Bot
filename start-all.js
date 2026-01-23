const { spawn } = require("child_process");
const path = require("path");

console.log("🚀 Starting FlovereX Studios Bot Platform...");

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
