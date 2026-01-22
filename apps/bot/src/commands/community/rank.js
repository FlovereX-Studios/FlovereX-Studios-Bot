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

const { SlashCommandBuilder, EmbedBuilder } = require("discord.js");
const { LevelProfile } = require("@floverex/data-models");
const { getLevelSettings, getRequiredXp } = require("../../utils/levels");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("rank")
    .setDescription("View your level rank and progress")
    .addUserOption((opt) =>
      opt.setName("user").setDescription("User to check (defaults to you)"),
    ),

  async execute(interaction) {
    await interaction.deferReply();

    try {
      const targetUser =
        interaction.options.getUser("user") || interaction.user;
      const guildId = interaction.guildId;

      // Check if leveling is enabled
      const settings = await getLevelSettings(guildId);
      if (!settings || !settings.enabled) {
        return interaction.editReply({
          content: "❌ The leveling system is not enabled in this guild.",
          ephemeral: true,
        });
      }

      // Get user profile
      const profile = await LevelProfile.findOne({
        guildId,
        userId: targetUser.id,
      });

      if (!profile) {
        return interaction.editReply({
          content: `${targetUser.username} doesn't have any level data yet. They need to send some messages!`,
          ephemeral: true,
        });
      }

      // Get member for avatar
      const member = await interaction.guild.members
        .fetch(targetUser.id)
        .catch(() => null);

      // Calculate rank in guild
      const higherRanks = await LevelProfile.countDocuments({
        guildId,
        $or: [
          { level: { $gt: profile.level } },
          {
            level: profile.level,
            totalXp: { $gt: profile.totalXp },
          },
        ],
      });

      const rank = higherRanks + 1;

      // Calculate progress to next level
      const currentLevelXp = getRequiredXp(profile.level);
      const nextLevelXp = getRequiredXp(profile.level + 1);
      const xpInCurrentLevel = profile.xp;
      const xpNeededForNext = currentLevelXp - profile.xp;

      // Create progress bar
      const progressPercent = (xpInCurrentLevel / currentLevelXp) * 100;
      const barLength = 20;
      const filledBars = Math.round((progressPercent / 100) * barLength);
      const progressBar =
        "█".repeat(filledBars) + "░".repeat(barLength - filledBars);

      const embed = new EmbedBuilder()
        .setTitle(`${targetUser.username}'s Rank`)
        .setThumbnail(targetUser.displayAvatarURL({ size: 128 }))
        .setColor(0x5865f2)
        .addFields(
          {
            name: "🏆 Rank",
            value: `#${rank}`,
            inline: true,
          },
          {
            name: "📊 Level",
            value: String(profile.level),
            inline: true,
          },
          {
            name: "💬 Messages",
            value: String(profile.messageCount),
            inline: true,
          },
          {
            name: "Progress to Next Level",
            value: `${progressBar}\n${xpInCurrentLevel}/${currentLevelXp} XP`,
            inline: false,
          },
          {
            name: "Total XP",
            value: String(profile.totalXp),
            inline: true,
          },
          {
            name: "XP Needed for Next Level",
            value: String(xpNeededForNext),
            inline: true,
          },
        )
        .setTimestamp();

      if (member) {
        embed.setAuthor({
          name: member.displayName,
          iconURL: member.displayAvatarURL({ size: 64 }),
        });
      }

      return interaction.editReply({ embeds: [embed] });
    } catch (error) {
      console.error("Error in rank command:", error);
      return interaction.editReply({
        content: "❌ An error occurred while fetching rank data.",
      });
    }
  },
};
