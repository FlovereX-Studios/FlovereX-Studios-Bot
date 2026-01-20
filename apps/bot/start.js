// Copyright 2025 _kazuzu
//
// Licensed under the Apache License, Version 2.0 (the "License");
// you may not use this file except in compliance with the License.
// You may obtain a copy of the License at
//
//     https://www.apache.org/licenses/LICENSE-2.0
//
// Unless required by applicable law or agreed to in writing, software
// distributed under the License is distributed on an "AS IS" BASIS,
// WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
// See the License for the specific language governing permissions and
// limitations under the License.
const path = require("path");

require("dotenv").config({
  path: path.resolve(__dirname, "../../.env"),
});
const { spawn } = require("child_process");

const NODE = process.execPath; // same Node used by AMP
const DEPLOY = path.join(__dirname, "deploy-commands.js");
const BOT = path.join(__dirname, "src", "bot.js");

// Env-driven flags (so you don't hardcode IDs here)
const TARGET_GUILD = process.env.DEPLOY_GUILD_ID || ""; // e.g. "123456789012345678"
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
          `❌ ${name} exited with code ${code}. Continuing to bot start.`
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
        " "
      )
    );
    await runOnce(NODE, args, "deploy-commands");
  } else {
    console.log("⏭️  Skipping deploy (DEPLOY_ON_START=false).");
  }

  // 2) Start bot
  console.log("⚙️  Starting bot…");
  require(BOT);
})();
