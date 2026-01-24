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
  PermissionFlagsBits,
} = require("discord.js");
const { VerificationToken } = require("@floverex/data-models");
const { createLogger } = require("@floverex/shared-logger");
const crypto = require("crypto");

const logger = createLogger("Verification");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("verify")
    .setDescription("Roblox verification")
    .addSubcommand((sub) =>
      sub
        .setName("start")
        .setDescription("Link your Roblox account to access the server"),
    )
    .addSubcommand((sub) =>
      sub
        .setName("status")
        .setDescription("Check a user's Roblox verification status")
        .addUserOption((option) =>
          option
            .setName("user")
            .setDescription("User to check (defaults to you)")
            .setRequired(false),
        ),
    ),

  async execute(interaction) {
    try {
      const { user, guild, member } = interaction;
      const subcommand = interaction.options.getSubcommand();

      await interaction.deferReply({ ephemeral: true });

      // ===== Verification status lookup =====
      if (subcommand === "status") {
        const target = interaction.options.getUser("user") || user;

        // Only allow checking others if the caller manages the guild
        if (
          target.id !== user.id &&
          !member.permissions.has(PermissionFlagsBits.ManageGuild)
        ) {
          return interaction.editReply({
            content:
              "❌ You need the Manage Server permission to check other users.",
          });
        }

        const record = await VerificationToken.findOne({
          guildId: guild.id,
          discordUserId: target.id,
          verified: true,
        })
          .sort({ verifiedAt: -1, updatedAt: -1, createdAt: -1 })
          .lean();

        if (!record) {
          return interaction.editReply({
            content:
              target.id === user.id
                ? "ℹ️ You are not verified yet. Run /verify start."
                : "ℹ️ That user is not verified yet.",
          });
        }

        const verifiedAt =
          record.verifiedAt || record.updatedAt || record.createdAt;
        const verifiedAtUnix = verifiedAt
          ? Math.floor(new Date(verifiedAt).getTime() / 1000)
          : null;

        const embed = new EmbedBuilder()
          .setColor(0x00a86b)
          .setTitle("Roblox verification status")
          .addFields(
            {
              name: "Discord user",
              value: `${target.tag} (${target.id})`,
            },
            {
              name: "Roblox account",
              value: record.robloxUsername
                ? `${record.robloxUsername} (${record.robloxUserId || "unknown"})`
                : "Unknown (not stored)",
            },
            {
              name: "Verified",
              value: verifiedAtUnix
                ? `<t:${verifiedAtUnix}:R>`
                : "Time not recorded",
            },
            {
              name: "Roles assigned",
              value: record.rolesAssigned ? "Yes" : "Pending",
            },
          );

        return interaction.editReply({ embeds: [embed] });
      }

      // ===== Verification start (default) =====
      const startUser = user;

      // Check if user is already verified (has a verified token in this guild)
      // This prevents duplicate verification attempts and shows user their current status
      const existing = await VerificationToken.findOne({
        guildId: guild.id,
        discordUserId: startUser.id,
        verified: true,
      });

      if (existing) {
        return interaction.editReply({
          content: `✅ You're already verified as **${existing.robloxUsername}**!`,
        });
      }

      // Generate cryptographically secure state token for OAuth flow
      // This prevents CSRF attacks by ensuring the callback matches the original request
      const state = crypto.randomBytes(16).toString("hex");

      // Create verification token document with 15-minute expiry
      // Tokens auto-delete via MongoDB TTL index if not verified within window
      const token = await VerificationToken.create({
        guildId: guild.id,
        discordUserId: startUser.id,
        discordUsername: startUser.username,
        state,
      });

      logger.info(
        { userId: startUser.id, guildId: guild.id, state },
        "Verification token created",
      );

      // Build OAuth URL
      const clientId = process.env.ROBLOX_OAUTH_CLIENT_ID;
      const redirectUri = `${process.env.API_BASE_URL}/auth/roblox/callback`;
      const oauthUrl = new URL("https://apis.roblox.com/oauth/v1/authorize");
      oauthUrl.searchParams.append("client_id", clientId);
      oauthUrl.searchParams.append("response_type", "code");
      oauthUrl.searchParams.append("scope", "openid profile");
      oauthUrl.searchParams.append("redirect_uri", redirectUri);
      oauthUrl.searchParams.append("state", state);

      const groupId = process.env.ROBLOX_GROUP_ID || "15224068";
      const groupLink = `https://www.roblox.com/share/g/${groupId}`;

      const embed = new EmbedBuilder()
        .setColor(0x00a86b)
        .setTitle("🎮 Roblox Verification")
        .setDescription(
          "Click the button below to verify your Roblox account and gain access to the server.",
        )
        .addFields(
          {
            name: "Group required",
            value: `Join the Roblox group before verifying: [Open group](${groupLink}) (ID: ${groupId})`,
          },
          {
            name: "What happens?",
            value:
              "1. You'll be redirected to Roblox to authorize\n2. We check if you're in the group\n3. You get access to the server",
          },
          {
            name: "This is safe",
            value:
              "We only access your Roblox username and group membership. Your password stays safe.",
          },
        )
        .setFooter({ text: "Verification expires in 15 minutes" });

      const button = new ButtonBuilder()
        .setURL(oauthUrl.toString())
        .setLabel("Verify with Roblox")
        .setStyle(ButtonStyle.Link);

      const row = new ActionRowBuilder().addComponents(button);

      return interaction.editReply({
        embeds: [embed],
        components: [row],
      });
    } catch (error) {
      logger.error(
        { error, userId: interaction.user.id },
        "Verification error",
      );
      return interaction.editReply({
        content: `❌ Error: ${error.message}`,
      });
    }
  },
};
