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

const { SlashCommandBuilder, PermissionFlagsBits } = require("discord.js");
const Strike = require("../../schemas/StrikeSchema");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("warnings")
    .setDescription("View all warnings/strikes for a user.")
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
    .addUserOption((opt) =>
      opt.setName("user").setDescription("Target user").setRequired(true)
    ),

  async execute(interaction) {
    if (
      !interaction.member.permissions.has(PermissionFlagsBits.Administrator)
    ) {
      return interaction.reply({
        content: "❌ Only administrators can view strikes.",
        ephemeral: true,
      });
    }

    const user = interaction.options.getUser("user");
    const strikes = await Strike.find({
      guildId: interaction.guild.id,
      userId: user.id,
    }).sort({ timestamp: 1 });

    if (strikes.length === 0) {
      return interaction.reply({
        content: `${user.username} has no strikes in this server.`,
        ephemeral: true,
      });
    }

    const formatted = strikes
      .map(
        (s, i) =>
          `#${i + 1} • **${s.reason}** — <t:${Math.floor(
            s.timestamp.getTime() / 1000
          )}:R> (by <@${s.issuedBy}>)`
      )
      .join("\n");

    await interaction.reply({
      content: `Strikes for **${user.username}**:\n\n${formatted}`,
      ephemeral: true,
    });
  },
};
