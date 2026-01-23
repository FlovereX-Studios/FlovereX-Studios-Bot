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
  ChannelType,
  PermissionFlagsBits,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
} = require("discord.js");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("sync-category")
    .setDescription(
      "Sync all channels in a category to match category permissions",
    )
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageChannels)
    .addChannelOption((option) =>
      option
        .setName("category")
        .setDescription(
          "The category to sync (leave empty to sync ALL categories)",
        )
        .addChannelTypes(ChannelType.GuildCategory)
        .setRequired(false),
    ),

  async execute(interaction) {
    // Check permissions
    if (
      !interaction.member.permissions.has(PermissionFlagsBits.ManageChannels)
    ) {
      return interaction.reply({
        content: "❌ You need Manage Channels permission to use this command.",
        ephemeral: true,
      });
    }

    const category = interaction.options.getChannel("category");

    // If no category selected, sync ALL categories with confirmation
    if (!category) {
      const categories = interaction.guild.channels.cache.filter(
        (ch) => ch.type === ChannelType.GuildCategory,
      );

      if (categories.size === 0) {
        return interaction.reply({
          content: "⚠️ No categories found in this server.",
          ephemeral: true,
        });
      }

      const confirmRow = new ActionRowBuilder().addComponents(
        new ButtonBuilder()
          .setCustomId("sync_all_confirm")
          .setLabel(`Sync ${categories.size} Categories`)
          .setStyle(ButtonStyle.Danger)
          .setEmoji("⚠️"),
        new ButtonBuilder()
          .setCustomId("sync_all_cancel")
          .setLabel("Cancel")
          .setStyle(ButtonStyle.Secondary),
      );

      return interaction.reply({
        content: `⚠️ **You're about to sync ALL ${categories.size} categories in this server!**\n\nThis will overwrite permissions for ALL channels. Are you sure?`,
        components: [confirmRow],
        ephemeral: true,
      });
    }

    // Single category sync
    await interaction.deferReply({ ephemeral: true });

    if (category.type !== ChannelType.GuildCategory) {
      return interaction.editReply({
        content: "❌ The selected channel is not a category.",
      });
    }

    const result = await syncCategory(category, interaction.guild);
    return interaction.editReply({ content: result });
  },
};

async function syncCategory(category, guild) {
  const channels = guild.channels.cache.filter(
    (ch) => ch.parentId === category.id,
  );

  if (channels.size === 0) {
    return `⚠️ No channels found in **${category.name}**.`;
  }

  let synced = 0;
  let failed = 0;
  const errors = [];

  for (const [, channel] of channels) {
    try {
      await channel.lockPermissions();
      synced++;
    } catch (error) {
      failed++;
      errors.push(`• ${channel.name}: ${error.message}`);
    }
  }

  let response = `✅ **Synced ${synced}/${channels.size} channels** in **${category.name}**`;

  if (failed > 0) {
    response += `\n\n❌ **Failed ${failed}:**\n${errors.slice(0, 3).join("\n")}`;
  }

  return response;
}
