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
const { SlashCommandBuilder } = require("discord.js");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("reload")
    .setDescription("♻️ Reload all bot handlers (admin only)"),

  async execute(interaction, client) {
    const ownerId = process.env.BOT_OWNER_ID; // 👈 Add this to your .env

    if (interaction.user.id !== ownerId) {
      return interaction.reply({
        content: "❌ You don't have permission to use this command.",
        ephemeral: true,
      });
    }

    try {
      await client.handleEvents();
      await client.handleCommands();
      await client.handleComponents();
      await client.handleModals?.(); // if you have modal handler
      return interaction.reply("✅ All handlers reloaded successfully!");
    } catch (err) {
      console.error("Handler reload failed:", err);
      return interaction.reply({
        content: "❌ Failed to reload handlers.",
        ephemeral: true,
      });
    }
  },
};
