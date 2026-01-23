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
const { connection } = require("mongoose");

module.exports = (client) => {
  client.handleEvents = async () => {
    const eventsPath = path.join(__dirname, "../../events");
    const eventFolders = fs.readdirSync(eventsPath);
    for (const folder of eventFolders) {
      const eventFiles = fs
        .readdirSync(path.join(eventsPath, folder))
        .filter((file) => file.endsWith(".js"));
      switch (folder) {
        case "client":
          for (const file of eventFiles) {
            const event = require(`../../events/${folder}/${file}`);
            if (event.once)
              client.once(event.name, (...args) =>
                event.execute(...args, client),
              );
            else
              client.on(event.name, (...args) =>
                event.execute(...args, client),
              );
            console.log(`✅ Loaded client event: ${event.name} from ${file}`);
          }
          break;

        case "mongo":
          for (const file of eventFiles) {
            const event = require(`../../events/${folder}/${file}`);
            if (event.once)
              connection.once(event.name, (...args) =>
                event.execute(...args, client),
              );
            else
              connection.on(event.name, (...args) =>
                event.execute(...args, client),
              );
            console.log(`✅ Loaded client event: ${event.name} from ${file}`);
          }
          break;

        default:
          break;
      }
    }
  };
};
