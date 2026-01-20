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
            `[WARN] Command file ${file} in ${folder} missing 'data.name'. Skipping.`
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
