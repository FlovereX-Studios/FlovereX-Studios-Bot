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
} = require("discord.js");
const { LevelProfile } = require("@floverex/data-models");
const { getLevelSettings } = require("../../utils/levels");

const USERS_PER_PAGE = 10;

module.exports = {
  data: new SlashCommandBuilder()
    .setName("leaderboard")
    .setDescription("View the level leaderboard for this guild")
    .addStringOption((opt) =>
      opt
        .setName("sort")
        .setDescription("Sort by level or total XP")
        .addChoices(
          { name: "Level", value: "level" },
          { name: "Total XP", value: "totalxp" },
        ),
    ),

  async execute(interaction) {
    await interaction.deferReply();

    try {
      const guildId = interaction.guildId;
      const sortBy = interaction.options.getString("sort") || "level";

      // Check if leveling is enabled
      const settings = await getLevelSettings(guildId);
      if (!settings || !settings.enabled) {
        return interaction.editReply({
          content: "❌ The leveling system is not enabled in this guild.",
          ephemeral: true,
        });
      }

      // Build sort query
      const sortQuery =
        sortBy === "totalxp"
          ? { totalXp: -1, level: -1 }
          : { level: -1, totalXp: -1 };

      // Fetch leaderboard
      const profiles = await LevelProfile.find({ guildId })
        .sort(sortQuery)
        .lean();

      if (profiles.length === 0) {
        return interaction.editReply({
          content:
            "📊 No level data available yet. Users need to send messages to start leveling!",
          ephemeral: true,
        });
      }

      // Paginate results
      const totalPages = Math.ceil(profiles.length / USERS_PER_PAGE);
      let currentPage = 0;

      const buildEmbed = async (page) => {
        const start = page * USERS_PER_PAGE;
        const end = start + USERS_PER_PAGE;
        const pageProfiles = profiles.slice(start, end);

        let leaderboardText = "";
        for (let i = 0; i < pageProfiles.length; i++) {
          const profile = pageProfiles[i];
          const globalRank = start + i + 1;
          const user = await interaction.client.users
            .fetch(profile.userId)
            .catch(() => null);
          const username = user ? user.username : `Unknown (${profile.userId})`;

          const medal =
            globalRank === 1
              ? "🥇"
              : globalRank === 2
                ? "🥈"
                : globalRank === 3
                  ? "🥉"
                  : `${globalRank}.`;

          leaderboardText += `${medal} **${username}** - Level ${profile.level} | ${profile.totalXp} XP\n`;
        }

        const embed = new EmbedBuilder()
          .setTitle(`📊 Level Leaderboard (${interaction.guild.name})`)
          .setDescription(leaderboardText || "No data")
          .setColor(0x5865f2)
          .setFooter({
            text: `Page ${page + 1}/${totalPages} • Sorted by ${sortBy === "totalxp" ? "Total XP" : "Level"}`,
          })
          .setTimestamp();

        return embed;
      };

      const buildButtons = (page) => {
        const buttons = new ActionRowBuilder().addComponents(
          new ButtonBuilder()
            .setCustomId("lb_prev")
            .setLabel("◀ Previous")
            .setStyle(ButtonStyle.Primary)
            .setDisabled(page === 0),
          new ButtonBuilder()
            .setCustomId("lb_next")
            .setLabel("Next ▶")
            .setStyle(ButtonStyle.Primary)
            .setDisabled(page === totalPages - 1),
        );
        return buttons;
      };

      const embed = await buildEmbed(currentPage);
      const buttons = buildButtons(currentPage);

      const message = await interaction.editReply({
        embeds: [embed],
        components: [buttons],
      });

      // Handle pagination
      const filter = (i) => i.user.id === interaction.user.id;
      const collector = message.createMessageComponentCollector({
        filter,
        time: 5 * 60 * 1000,
      });

      collector.on("collect", async (i) => {
        if (i.customId === "lb_prev") {
          currentPage = Math.max(0, currentPage - 1);
        } else if (i.customId === "lb_next") {
          currentPage = Math.min(totalPages - 1, currentPage + 1);
        }

        const newEmbed = await buildEmbed(currentPage);
        const newButtons = buildButtons(currentPage);

        await i.update({
          embeds: [newEmbed],
          components: [newButtons],
        });
      });

      collector.on("end", () => {
        const disabledButtons = new ActionRowBuilder().addComponents(
          new ButtonBuilder()
            .setCustomId("lb_prev")
            .setLabel("◀ Previous")
            .setStyle(ButtonStyle.Primary)
            .setDisabled(true),
          new ButtonBuilder()
            .setCustomId("lb_next")
            .setLabel("Next ▶")
            .setStyle(ButtonStyle.Primary)
            .setDisabled(true),
        );

        message
          .edit({
            components: [disabledButtons],
          })
          .catch(() => null);
      });
    } catch (error) {
      console.error("Error in leaderboard command:", error);
      return interaction.editReply({
        content: "❌ An error occurred while fetching the leaderboard.",
      });
    }
  },
};
