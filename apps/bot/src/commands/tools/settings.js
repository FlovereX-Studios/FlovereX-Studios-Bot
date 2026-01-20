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
const {
  SlashCommandBuilder,
  EmbedBuilder,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  ChannelSelectMenuBuilder,
  ChannelType,
} = require("discord.js");
const Settings = require("../../schemas/settings");

function mainPanelEmbed(settings) {
  // Format auto-roles list
  const autoRolesList =
    settings.autoRoles?.length > 0
      ? settings.autoRoles.map((id) => `<@&${id}>`).join("\n")
      : "None";

  return new EmbedBuilder()
    .setTitle("Bot Settings Panel")
    .setDescription("Toggle features and set channels below.")
    .addFields(
      {
        name: "Logging",
        value: `Enabled: **${
          settings.loggingEnabled ? "Yes" : "No"
        }**\nChannel: ${
          settings.logChannel ? `<#${settings.logChannel}>` : "❓"
        }`,
      },
      {
        name: "Auto-Roles",
        value: `Auto-assigned roles when users join:\n${autoRolesList}`,
        inline: false,
      }
    );
}

function mainPanelComponents(settings) {
  // Toggle buttons row (1 row)
  const toggleRow = new ActionRowBuilder().addComponents(
    new ButtonBuilder()
      .setCustomId("toggle_logging")
      .setLabel(settings.loggingEnabled ? "✅ Logging" : "❌ Logging")
      .setStyle(ButtonStyle.Secondary)
  );

  // Logging channel selection (1 row)
  const logChannelSelect = new ActionRowBuilder().addComponents(
    new ChannelSelectMenuBuilder()
      .setCustomId("set_logChannel")
      .setPlaceholder("Select a logging channel…")
      .addChannelTypes(ChannelType.GuildText, ChannelType.GuildAnnouncement)
      .setMinValues(1)
      .setMaxValues(1)
  );

  // Action buttons (1 row)
  const actionRow = new ActionRowBuilder().addComponents(
    new ButtonBuilder()
      .setCustomId("manage_auto_roles")
      .setLabel("Manage Auto-Roles")
      .setStyle(ButtonStyle.Primary)
      .setEmoji("👥"),
    new ButtonBuilder()
      .setLabel("Documentation")
      .setURL(
        "https://freddys-frozen-custard-discord-b.gitbook.io/freddys-frozen-custard-discord-bot-docs/"
      )
      .setStyle(ButtonStyle.Link)
  );

  // Current settings display
  const settingsInfo = new ActionRowBuilder().addComponents(
    new ButtonBuilder()
      .setCustomId("settings_info")
      .setLabel("Current Settings")
      .setStyle(ButtonStyle.Secondary)
      .setEmoji("ℹ️")
      .setDisabled(true)
  );

  // Combine all rows, ensuring we never exceed 5
  const rows = [toggleRow, logChannelSelect, actionRow, settingsInfo];

  return rows;
}

module.exports = {
  data: new SlashCommandBuilder()
    .setName("settings")
    .setDescription("Open the bot settings panel (admin/owner only)"),
  async execute(interaction) {
    if (!interaction.member.permissions.has("Administrator")) {
      return interaction.reply({
        content: "❌ Only admins can use settings.",
        ephemeral: true,
      });
    }

    let settings = await Settings.findOne({ guildId: interaction.guild.id });
    if (!settings)
      settings = await Settings.create({ guildId: interaction.guild.id });

    return interaction.reply({
      embeds: [mainPanelEmbed(settings)],
      components: mainPanelComponents(settings),
      ephemeral: true,
    });
  },

  // exported for interactionCreate
  _helpers: {
    mainPanelEmbed,
    mainPanelComponents,
  },
};
