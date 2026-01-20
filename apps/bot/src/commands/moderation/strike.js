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
            .setRequired(true)
        )
        .addStringOption((opt) =>
          opt
            .setName("reason")
            .setDescription("Reason for the strike")
            .setRequired(true)
        )
    )
    .addSubcommand((sub) =>
      sub
        .setName("remove")
        .setDescription("Remove a specific strike from a member.")
        .addUserOption((opt) =>
          opt
            .setName("user")
            .setDescription("Member to modify")
            .setRequired(true)
        )
        .addIntegerOption((opt) =>
          opt
            .setName("index")
            .setDescription("Strike number to remove (see /warnings)")
            .setMinValue(1)
            .setRequired(true)
        )
    )
    .addSubcommand((sub) =>
      sub
        .setName("clear")
        .setDescription("Clear all strikes from a member.")
        .addUserOption((opt) =>
          opt
            .setName("user")
            .setDescription("Member to clear strikes from")
            .setRequired(true)
        )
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
          })
        )
      );

      return interaction.reply({
        content: `🧹 Cleared all strikes from **${targetUser.tag}**.`,
        ephemeral: true,
      });
    }
  },
};
