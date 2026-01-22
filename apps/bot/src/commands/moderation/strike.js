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
const { Strike } = require("@floverex/data-models");
const {
  createModerationCase,
  updateModerationCase,
} = require("../../utils/moderationCases");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("strike")
    .setDescription("Manage strikes for members.")
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
    .addSubcommand((sub) =>
      sub
        .setName("issue")
        .setDescription("Issue a strike to a member.")
        .addUserOption((opt) =>
          opt
            .setName("user")
            .setDescription("Member to strike")
            .setRequired(true),
        )
        .addStringOption((opt) =>
          opt
            .setName("reason")
            .setDescription("Reason for the strike")
            .setRequired(true),
        ),
    )
    .addSubcommand((sub) =>
      sub
        .setName("remove")
        .setDescription("Remove a specific strike from a member.")
        .addUserOption((opt) =>
          opt
            .setName("user")
            .setDescription("Member to modify")
            .setRequired(true),
        )
        .addIntegerOption((opt) =>
          opt
            .setName("index")
            .setDescription("Strike number to remove (see /warnings)")
            .setMinValue(1)
            .setRequired(true),
        ),
    )
    .addSubcommand((sub) =>
      sub
        .setName("clear")
        .setDescription("Clear all strikes from a member.")
        .addUserOption((opt) =>
          opt
            .setName("user")
            .setDescription("Member to clear strikes from")
            .setRequired(true),
        ),
    ),

  async execute(interaction) {
    if (
      !interaction.member.permissions.has(PermissionFlagsBits.Administrator)
    ) {
      return interaction.reply({
        content: "❌ Only administrators can manage strikes.",
        ephemeral: true,
      });
    }

    const subcommand = interaction.options.getSubcommand();
    const targetUser = interaction.options.getUser("user");
    const guildId = interaction.guild.id;

    if (!targetUser) {
      return interaction.reply({
        content: "⚠️ You must specify a valid member.",
        ephemeral: true,
      });
    }

    if (subcommand === "issue") {
      const reason = interaction.options.getString("reason", true).trim();

      const moderationCase = await createModerationCase(interaction, "STRIKE", {
        reason,
        targetUserId: targetUser.id,
        targetTag: targetUser.tag,
        metadata: { command: "strike.issue" },
      });

      await Strike.create({
        guildId,
        userId: targetUser.id,
        reason,
        issuedBy: interaction.user.id,
        caseId: moderationCase?._id,
        source: "manual", // Distinguish from automod strikes
        timestamp: new Date(),
      });

      const caseNumberText = moderationCase?.caseNumber
        ? ` (Case #${moderationCase.caseNumber})`
        : "";

      await interaction.reply({
        content: `⚠️ Strike issued to **${targetUser.tag}** for "${reason}"${caseNumberText}.`,
        ephemeral: true,
      });
      return;
    }

    const strikes = await Strike.find({
      guildId,
      userId: targetUser.id,
    }).sort({ timestamp: 1 });

    if (!strikes.length) {
      return interaction.reply({
        content: `ℹ️ **${targetUser.tag}** currently has no strikes.`,
        ephemeral: true,
      });
    }

    if (subcommand === "remove") {
      const index = interaction.options.getInteger("index", true);
      if (index > strikes.length) {
        return interaction.reply({
          content: `⚠️ Invalid strike number. ${targetUser.tag} only has ${strikes.length} strike(s).`,
          ephemeral: true,
        });
      }

      const strikeToRemove = strikes[index - 1];
      await Strike.deleteOne({ _id: strikeToRemove._id });

      if (strikeToRemove.caseId) {
        await updateModerationCase(interaction, strikeToRemove.caseId, {
          status: "RESOLVED",
          resolution: "REMOVED",
          resolvedAt: new Date().toISOString(),
          resolvedBy: interaction.user.id,
        });
      }

      return interaction.reply({
        content: `🗑️ Removed strike #${index} from **${targetUser.tag}** (reason: "${strikeToRemove.reason}").`,
        ephemeral: true,
      });
    }

    if (subcommand === "clear") {
      await Strike.deleteMany({ guildId, userId: targetUser.id });

      const strikeCaseIds = strikes
        .map((strike) => strike.caseId)
        .filter(Boolean);

      await Promise.all(
        strikeCaseIds.map((caseId) =>
          updateModerationCase(interaction, caseId, {
            status: "RESOLVED",
            resolution: "CLEARED",
            resolvedAt: new Date().toISOString(),
            resolvedBy: interaction.user.id,
          }),
        ),
      );

      return interaction.reply({
        content: `🧹 Cleared all strikes from **${targetUser.tag}**.`,
        ephemeral: true,
      });
    }
  },
};
