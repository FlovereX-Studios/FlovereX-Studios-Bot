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

if (!token) {
  console.error("❌ Missing DISCORD_TOKEN in environment. Aborting deploy.");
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

(async () => {
  try {
    console.log("🧹 Clearing GLOBAL slash commands...");
    await withTimeout(
      rest.put(Routes.applicationCommands(process.env.CLIENT_ID), {
        body: [],
      }),
      30000,
    );
    console.log("✅ Cleared old global commands.");

    console.log(`📤 Deploying ${commands.length} global slash command(s)...`);
    await withTimeout(
      rest.put(Routes.applicationCommands(process.env.CLIENT_ID), {
        body: commands,
      }),
      60000,
    );
    console.log("✅ Global slash commands registered successfully.");
    process.exit(0);
  } catch (error) {
    console.error("❌ Failed to deploy commands:", error.message);
    process.exit(1);
  }
})();
