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

(async () => {
  try {
    console.log("🧹 Clearing GLOBAL slash commands...");
    await rest.put(Routes.applicationCommands(process.env.CLIENT_ID), {
      body: [],
    });
    console.log("✅ Cleared old global commands.");

    console.log(`📤 Deploying ${commands.length} global slash command(s)...`);
    await rest.put(Routes.applicationCommands(process.env.CLIENT_ID), {
      body: commands,
    });
    console.log("✅ Global slash commands registered successfully.");
  } catch (error) {
    console.error("❌ Failed to deploy commands:", error);
  }
})();
