const fs = require("fs");

module.exports = (client) => {
  client.handleCommands = async () => {
    const commandFolders = fs.readdirSync("./src/commands");
    client.commandArray = []; // ✅ Reset before loading commands

    for (const folder of commandFolders) {
      const commandFiles = fs
        .readdirSync(`./src/commands/${folder}`)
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
