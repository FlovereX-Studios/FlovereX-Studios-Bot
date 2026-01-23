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

const {
  SlashCommandBuilder,
  EmbedBuilder,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  ChannelSelectMenuBuilder,
  RoleSelectMenuBuilder,
  ChannelType,
} = require("discord.js");
const Settings = require("../../schemas/settings");
const { DEFAULT_WELCOME_TEMPLATE } = require("../../utils/welcome");

function mainPanelEmbed(settings) {
  // Format auto-roles list
  const autoRolesList =
    settings.autoRoles?.length > 0
      ? settings.autoRoles.map((id) => `<@&${id}>`).join("\n")
      : "None";

  const templateSource = settings.welcomeMessage ?? DEFAULT_WELCOME_TEMPLATE;
  const sanitizedTemplate = templateSource.replace(/`/g, "ˋ");
  const snippet =
    sanitizedTemplate.length > 180
      ? `${sanitizedTemplate.slice(0, 177)}...`
      : sanitizedTemplate;
  const templatePreview = `\n\n${
    settings.welcomeMessage ? "Custom template:" : "Default template:"
  }\n\u0060\u0060\u0060\n${snippet}\n\u0060\u0060\u0060`;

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
      },
      {
        name: "Verified Role",
        value: `Auto-assigned after Roblox verification: ${
          settings.verifiedRoleId
            ? `<@&${settings.verifiedRoleId}>`
            : "❌ Not set"
        }`,
        inline: false,
      },
      {
        name: "Welcome Messages",
        value: `Enabled: **${
          settings.welcomeEnabled ? "Yes" : "No"
        }**\nChannel: ${
          settings.welcomeChannel ? `<#${settings.welcomeChannel}>` : "❓"
        }${templatePreview}`,
        inline: false,
      },
    );
}

function mainPanelComponents(settings) {
  // Toggle buttons row (1 row)
  const toggleRow = new ActionRowBuilder().addComponents(
    new ButtonBuilder()
      .setCustomId("toggle_logging")
      .setLabel(settings.loggingEnabled ? "✅ Logging" : "❌ Logging")
      .setStyle(ButtonStyle.Secondary)
      .setEmoji("📜"),
    new ButtonBuilder()
      .setCustomId("toggle_welcome")
      .setLabel(settings.welcomeEnabled ? "✅ Welcome" : "❌ Welcome")
      .setStyle(ButtonStyle.Secondary)
      .setEmoji("👋"),
  );

  // Logging channel selection (1 row)
  const logChannelSelect = new ActionRowBuilder().addComponents(
    new ChannelSelectMenuBuilder()
      .setCustomId("set_logChannel")
      .setPlaceholder("Select a logging channel…")
      .addChannelTypes(ChannelType.GuildText, ChannelType.GuildAnnouncement)
      .setMinValues(1)
      .setMaxValues(1),
  );

  const welcomeChannelSelect = new ActionRowBuilder().addComponents(
    new ChannelSelectMenuBuilder()
      .setCustomId("set_welcomeChannel")
      .setPlaceholder("Select a welcome channel…")
      .addChannelTypes(ChannelType.GuildText, ChannelType.GuildAnnouncement)
      .setMinValues(1)
      .setMaxValues(1),
  );

  const verifiedRoleSelect = new ActionRowBuilder().addComponents(
    new RoleSelectMenuBuilder()
      .setCustomId("set_verifiedRole")
      .setPlaceholder("Select role to assign after verification")
      .setMinValues(1)
      .setMaxValues(1),
  );

  // Action buttons (1 row)
  const actionRow = new ActionRowBuilder().addComponents(
    new ButtonBuilder()
      .setCustomId("manage_auto_roles")
      .setLabel("Manage Auto-Roles")
      .setStyle(ButtonStyle.Primary)
      .setEmoji("👥"),
    new ButtonBuilder()
      .setCustomId("edit_welcome_message")
      .setLabel("Edit Welcome Message")
      .setStyle(ButtonStyle.Secondary)
      .setEmoji("📝"),
    new ButtonBuilder()
      .setLabel("Documentation")
      .setURL("https://github.com/FlovereX/floverexstudiosdiscordbot")
      .setStyle(ButtonStyle.Link),
  );

  // Current settings display
  const settingsInfo = new ActionRowBuilder().addComponents(
    new ButtonBuilder()
      .setCustomId("settings_info")
      .setLabel("Current Settings")
      .setStyle(ButtonStyle.Secondary)
      .setEmoji("ℹ️")
      .setDisabled(true),
  );

  // Combine all rows, ensuring we never exceed 5
  const rows = [toggleRow, logChannelSelect, verifiedRoleSelect];

  if (settings.welcomeEnabled) {
    rows.push(welcomeChannelSelect);
  }

  rows.push(actionRow, settingsInfo);

  // Discord only allows 5 ActionRows per message
  return rows.slice(0, 5);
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
