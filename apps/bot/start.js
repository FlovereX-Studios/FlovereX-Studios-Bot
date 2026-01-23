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

const path = require("path");

require("dotenv").config({
  path: path.resolve(__dirname, "../../.env"),
});
const { spawn } = require("child_process");

const NODE = process.execPath; // same Node used by AMP
const DEPLOY = path.join(__dirname, "deploy-commands.js");
const BOT = path.join(__dirname, "src", "bot.js");

// Env-driven flags (so you don't hardcode IDs here)
const TARGET_GUILD =
  process.env.DEPLOY_GUILD_ID ||
  process.env.SUPPORT_GUILD_ID ||
  process.env.PRIORITY_GUILDS ||
  "";
const DEPLOY_GLOBAL =
  String(process.env.DEPLOY_GLOBAL || "").toLowerCase() === "true";
const DEPLOY_CLEAR =
  String(process.env.DEPLOY_CLEAR || "").toLowerCase() === "true";
const DEPLOY_ONLY = process.env.DEPLOY_ONLY || ""; // e.g. "ping,ban"
const DEPLOY_ENABLED =
  String(process.env.DEPLOY_ON_START || "true").toLowerCase() !== "false";

function runOnce(cmd, args, name) {
  return new Promise((resolve) => {
    const child = spawn(cmd, args, { stdio: "inherit" });
    child.on("exit", (code) => {
      if (code !== 0) {
        console.error(
          `❌ ${name} exited with code ${code}. Continuing to bot start.`,
        );
      } else {
        console.log(`✅ ${name} finished.`);
      }
      resolve();
    });
  });
}

(async () => {
  // 1) Deploy (optional)
  if (DEPLOY_ENABLED) {
    const args = [DEPLOY];

    if (DEPLOY_GLOBAL || !TARGET_GUILD) args.push("--global");
    if (TARGET_GUILD && !DEPLOY_GLOBAL) args.push("--guild", TARGET_GUILD);
    if (DEPLOY_CLEAR) args.push("--clear");
    if (DEPLOY_ONLY) args.push("--only", DEPLOY_ONLY);

    console.log(
      "🚀 Running one-time deploy:",
      [process.basename || "node", "deploy-commands.js", ...args.slice(1)].join(
        " ",
      ),
    );
    await runOnce(NODE, args, "deploy-commands");
  } else {
    console.log("⏭️  Skipping deploy (DEPLOY_ON_START=false).");
  }

  // 2) Start bot
  console.log("⚙️  Starting bot…");
  require(BOT);
})();
