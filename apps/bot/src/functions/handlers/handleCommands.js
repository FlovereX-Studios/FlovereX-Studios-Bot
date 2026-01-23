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

const fs = require("fs");
const path = require("path");

module.exports = (client) => {
  client.handleCommands = async () => {
    const commandsPath = path.join(__dirname, "../../commands");
    const commandFolders = fs.readdirSync(commandsPath);
    client.commandArray = []; // ✅ Reset before loading commands

    for (const folder of commandFolders) {
      const commandFiles = fs
        .readdirSync(path.join(commandsPath, folder))
        .filter((file) => file.endsWith(".js"));

      for (const file of commandFiles) {
        const command = require(`../../commands/${folder}/${file}`);
        if (!command.data || !command.data.name) {
          console.warn(
            `[WARN] Command file ${file} in ${folder} missing 'data.name'. Skipping.`,
          );
          continue;
        }
        client.commands.set(command.data.name, command);
        client.commandArray.push(command.data.toJSON());
        console.log(`✅ Loaded Command: ${command.data.name}`);
      }
    }
    // ⛔️ No REST or registration here!
  };
};
