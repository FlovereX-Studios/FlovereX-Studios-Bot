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

const { SlashCommandBuilder, PermissionFlagsBits } = require("discord.js");
const { createModerationCase } = require("../../utils/moderationCases");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("ban")
    .setDescription("Bans the member provided.")
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
    .addUserOption((option) =>
      option
        .setName("target")
        .setDescription("The member you would like to ban")
        .setRequired(true),
    )
    .addStringOption((option) =>
      option
        .setName("reason")
        .setDescription("The reason for banning the member provided"),
    ),
  async execute(interaction) {
    // Null/undefined guard checks
    if (!interaction?.member?.permissions || !interaction?.guild) {
      return interaction.reply({
        content: "❌ Could not process request.",
        ephemeral: true,
      });
    }

    if (
      !interaction.member.permissions.has(PermissionFlagsBits.Administrator)
    ) {
      return interaction.reply({
        content: "❌ Only administrators can ban members.",
        ephemeral: true,
      });
    }

    const user = interaction.options.getUser("target");
    if (!user) {
      return interaction.reply({
        content: "❌ User not found.",
        ephemeral: true,
      });
    }

    let reason = interaction.options.getString("reason");

    const member = await interaction.guild.members
      .fetch(user.id)
      .catch(() => null);

    // Check if bot has higher role than target member (permission hierarchy)
    const botMember = await interaction.guild.members
      .fetchMe()
      .catch(() => null);
    if (!botMember) {
      return interaction.reply({
        content: "❌ Could not verify bot permissions.",
        ephemeral: true,
      });
    }

    if (
      member &&
      botMember.roles.highest.position <= member.roles.highest.position
    ) {
      return interaction.reply({
        content:
          "❌ I cannot ban this member - they have an equal or higher role than me.",
        ephemeral: true,
      });
    }

    if (!reason) reason = "No reason provided.";

    await user
      .send({
        content: `You have been banned from: ${interaction.guild.name}\nReason: ${reason}`,
      })
      .catch(() => void 0);

    if (member) {
      await member
        .ban({
          deleteMessageDays: 1,
          reason: reason,
        })
        .catch(() => void 0);
    }

    await interaction.reply({
      content: `Banned ${user.tag} successfully!`,
    });

    await createModerationCase(interaction, "BAN", {
      reason,
      targetUserId: user.id,
      targetTag: user.tag,
      metadata: { command: "ban" },
    });
  },
};
