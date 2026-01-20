// File: deploy-commands.js
require('dotenv').config();
const { REST, Routes } = require('discord.js');
const fs = require('fs');
const path = require('path');

// Recursively get all command files in /src/commands/ subfolders
const commands = [];
const commandsPath = path.join(__dirname, 'src', 'commands');
for (const type of fs.readdirSync(commandsPath)) {
  const typePath = path.join(commandsPath, type);
  if (fs.statSync(typePath).isDirectory()) {
    for (const file of fs.readdirSync(typePath)) {
      if (file.endsWith('.js')) {
        const command = require(`./src/commands/${type}/${file}`);
        if (command.data) commands.push(command.data.toJSON());
      }
    }
  }
}

const rest = new REST({ version: '10' }).setToken(process.env.token);

(async () => {
  try {
    console.log('🧹 Clearing GLOBAL slash commands...');
    await rest.put(
      Routes.applicationCommands(process.env.CLIENT_ID),
      { body: [] }
    );
    console.log('✅ Cleared old global commands.');

    console.log(`📤 Deploying ${commands.length} global slash command(s)...`);
    await rest.put(
      Routes.applicationCommands(process.env.CLIENT_ID),
      { body: commands }
    );
    console.log('✅ Global slash commands registered successfully.');
  } catch (error) {
    console.error('❌ Failed to deploy commands:', error);
  }
})();
