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

// File: deploy-commands.js
const path = require("path");
require("dotenv").config({
  path: path.resolve(__dirname, "../../.env"),
});
const { REST, Routes } = require("discord.js");
const fs = require("fs");

// Recursively get all command files in /src/commands/ subfolders
const commands = [];
const commandsPath = path.join(__dirname, "src", "commands");
for (const type of fs.readdirSync(commandsPath)) {
  const typePath = path.join(commandsPath, type);
  if (fs.statSync(typePath).isDirectory()) {
    for (const file of fs.readdirSync(typePath)) {
      if (file.endsWith(".js")) {
        const command = require(`./src/commands/${type}/${file}`);
        if (command.data) commands.push(command.data.toJSON());
      }
    }
  }
}

const token = process.env.DISCORD_TOKEN;
const clientId = process.env.CLIENT_ID;

if (!token || !clientId) {
  console.error(
    "❌ Missing DISCORD_TOKEN or CLIENT_ID in environment. Aborting deploy.",
  );
  process.exit(1);
}

const rest = new REST({ version: "10" }).setToken(token);

// Helper function to add timeout to promises
const withTimeout = (promise, ms) => {
  return Promise.race([
    promise,
    new Promise((_, reject) =>
      setTimeout(() => reject(new Error(`Request timeout after ${ms}ms`)), ms),
    ),
  ]);
};

// Parse command-line arguments
const args = process.argv.slice(2);
const isGlobal = args.includes("--global");
const shouldClear = args.includes("--clear");
const guildIndex = args.indexOf("--guild");
const guildId = guildIndex !== -1 ? args[guildIndex + 1] : null;

// Fallback to env vars for guild deployment
const supportGuildId =
  process.env.SUPPORT_GUILD_ID || process.env.PRIORITY_GUILDS;
const targetGuildId = guildId || supportGuildId;

(async () => {
  try {
    // Deploy to guild if ID is provided and not forcing global
    if (targetGuildId && !isGlobal) {
      if (shouldClear) {
        console.log(`🧹 Clearing GUILD slash commands for ${targetGuildId}...`);
        await withTimeout(
          rest.put(Routes.applicationGuildCommands(clientId, targetGuildId), {
            body: [],
          }),
          15000,
        );
        console.log("✅ Cleared old guild commands.");
      }

      console.log(
        `📤 Deploying ${commands.length} guild slash command(s) to ${targetGuildId}...`,
      );
      await withTimeout(
        rest.put(Routes.applicationGuildCommands(clientId, targetGuildId), {
          body: commands,
        }),
        30000,
      );
      console.log("✅ Guild slash commands registered successfully.");
    } else {
      // Deploy globally
      if (shouldClear) {
        console.log("🧹 Clearing GLOBAL slash commands...");
        await withTimeout(
          rest.put(Routes.applicationCommands(clientId), {
            body: [],
          }),
          30000,
        );
        console.log("✅ Cleared old global commands.");
      }

      console.log(`📤 Deploying ${commands.length} global slash command(s)...`);
      await withTimeout(
        rest.put(Routes.applicationCommands(clientId), {
          body: commands,
        }),
        60000,
      );
      console.log("✅ Global slash commands registered successfully.");
    }
    process.exit(0);
  } catch (error) {
    console.error("❌ Failed to deploy commands:", error.message);
    process.exit(1);
  }
})();
