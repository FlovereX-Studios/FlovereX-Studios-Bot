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
  PermissionFlagsBits,
  ChannelType,
  EmbedBuilder,
  StringSelectMenuBuilder,
  ActionRowBuilder,
} = require("discord.js");
const {
  getLevelSettings,
  updateLevelSettings,
  clearLevelSettingsCache,
  getRequiredXp,
  DEFAULT_LEVEL_MESSAGE,
} = require("../../utils/levels");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("levels")
    .setDescription("Configure the leveling system for this guild")
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
    .addSubcommand((sub) =>
      sub
        .setName("toggle")
        .setDescription("Enable or disable the leveling system")
        .addBooleanOption((opt) =>
          opt
            .setName("enabled")
            .setDescription("Enable leveling")
            .setRequired(true),
        ),
    )
    .addSubcommand((sub) =>
      sub
        .setName("xprange")
        .setDescription("Set the XP range per message")
        .addIntegerOption((opt) =>
          opt
            .setName("min")
            .setDescription("Minimum XP")
            .setRequired(true)
            .setMinValue(1),
        )
        .addIntegerOption((opt) =>
          opt
            .setName("max")
            .setDescription("Maximum XP")
            .setRequired(true)
            .setMinValue(1),
        ),
    )
    .addSubcommand((sub) =>
      sub
        .setName("cooldown")
        .setDescription("Set the cooldown between XP gains (in seconds)")
        .addIntegerOption((opt) =>
          opt
            .setName("seconds")
            .setDescription("Cooldown in seconds")
            .setRequired(true)
            .setMinValue(1),
        ),
    )
    .addSubcommand((sub) =>
      sub
        .setName("announcechannel")
        .setDescription("Set the channel for level-up announcements")
        .addChannelOption((opt) =>
          opt
            .setName("channel")
            .setDescription(
              "Channel for announcements (leave empty to disable)",
            )
            .addChannelTypes(ChannelType.GuildText),
        ),
    )
    .addSubcommand((sub) =>
      sub
        .setName("message")
        .setDescription("Set the level-up message template")
        .addStringOption((opt) =>
          opt
            .setName("template")
            .setDescription(
              "Template: {user}, {level}, {xp}, {next_xp}, {total_xp}",
            )
            .setRequired(true)
            .setMaxLength(500),
        ),
    )
    .addSubcommand((sub) =>
      sub
        .setName("resetmessage")
        .setDescription("Reset level-up message to default"),
    )
    .addSubcommand((sub) =>
      sub
        .setName("rolereward")
        .setDescription("Add or remove a role reward for a level")
        .addStringOption((opt) =>
          opt
            .setName("action")
            .setDescription("Add or remove")
            .setRequired(true)
            .addChoices(
              { name: "Add", value: "add" },
              { name: "Remove", value: "remove" },
            ),
        )
        .addIntegerOption((opt) =>
          opt
            .setName("level")
            .setDescription("Level to reward")
            .setRequired(true)
            .setMinValue(1),
        )
        .addRoleOption((opt) =>
          opt.setName("role").setDescription("Role to reward (for add)"),
        ),
    )
    .addSubcommand((sub) =>
      sub.setName("view").setDescription("View current level settings"),
    ),

  async execute(interaction) {
    // Permission check
    if (
      !interaction.member.permissions.has(PermissionFlagsBits.Administrator)
    ) {
      return interaction.reply({
        content: "❌ Only administrators can configure the leveling system.",
        ephemeral: true,
      });
    }

    const subcommand = interaction.options.getSubcommand();
    const guildId = interaction.guildId;

    try {
      if (subcommand === "toggle") {
        const enabled = interaction.options.getBoolean("enabled");
        await updateLevelSettings(guildId, { enabled });

        return interaction.reply({
          embeds: [
            new EmbedBuilder()
              .setColor(enabled ? 0x57f287 : 0xed4245)
              .setTitle("✅ Leveling System Updated")
              .setDescription(
                `Leveling system is now **${enabled ? "enabled" : "disabled"}**.`,
              )
              .setTimestamp(),
          ],
          ephemeral: true,
        });
      }

      if (subcommand === "xprange") {
        const min = interaction.options.getInteger("min");
        const max = interaction.options.getInteger("max");

        if (min > max) {
          return interaction.reply({
            content: "❌ Minimum XP cannot be greater than maximum XP.",
            ephemeral: true,
          });
        }

        await updateLevelSettings(guildId, { xpMin: min, xpMax: max });

        return interaction.reply({
          embeds: [
            new EmbedBuilder()
              .setColor(0x5865f2)
              .setTitle("✅ XP Range Updated")
              .setDescription(`XP per message: **${min}-${max}**`)
              .setTimestamp(),
          ],
          ephemeral: true,
        });
      }

      if (subcommand === "cooldown") {
        const seconds = interaction.options.getInteger("seconds");
        const ms = seconds * 1000;
        await updateLevelSettings(guildId, { cooldownMs: ms });

        return interaction.reply({
          embeds: [
            new EmbedBuilder()
              .setColor(0x5865f2)
              .setTitle("✅ Cooldown Updated")
              .setDescription(`Cooldown between XP gains: **${seconds}s**`)
              .setTimestamp(),
          ],
          ephemeral: true,
        });
      }

      if (subcommand === "announcechannel") {
        const channel = interaction.options.getChannel("channel");

        if (!channel) {
          await updateLevelSettings(guildId, { announceChannelId: null });
          return interaction.reply({
            embeds: [
              new EmbedBuilder()
                .setColor(0x5865f2)
                .setTitle("✅ Announcement Channel Cleared")
                .setDescription("Level-up announcements are now disabled.")
                .setTimestamp(),
            ],
            ephemeral: true,
          });
        }

        // Check if bot can send messages in channel
        const permissions = channel.permissionsFor(interaction.client.user);
        if (!permissions.has("SendMessages")) {
          return interaction.reply({
            content: `❌ I don't have permission to send messages in ${channel}.`,
            ephemeral: true,
          });
        }

        await updateLevelSettings(guildId, { announceChannelId: channel.id });

        return interaction.reply({
          embeds: [
            new EmbedBuilder()
              .setColor(0x5865f2)
              .setTitle("✅ Announcement Channel Updated")
              .setDescription(
                `Level-up announcements will be sent to ${channel}.`,
              )
              .setTimestamp(),
          ],
          ephemeral: true,
        });
      }

      if (subcommand === "message") {
        const template = interaction.options.getString("template");

        // Validate template has at least one placeholder
        if (!/{.*?}/.test(template)) {
          return interaction.reply({
            content:
              "❌ Message template must contain at least one placeholder like {user}, {level}, etc.",
            ephemeral: true,
          });
        }

        await updateLevelSettings(guildId, { levelUpMessage: template });

        return interaction.reply({
          embeds: [
            new EmbedBuilder()
              .setColor(0x5865f2)
              .setTitle("✅ Level-Up Message Updated")
              .setDescription(`**Template:**\n\`\`\`${template}\`\`\``)
              .addFields({
                name: "Available Variables",
                value: "`{user}` `{level}` `{xp}` `{next_xp}` `{total_xp}`",
              })
              .setTimestamp(),
          ],
          ephemeral: true,
        });
      }

      if (subcommand === "resetmessage") {
        await updateLevelSettings(guildId, {
          levelUpMessage: DEFAULT_LEVEL_MESSAGE,
        });

        return interaction.reply({
          embeds: [
            new EmbedBuilder()
              .setColor(0x5865f2)
              .setTitle("✅ Message Reset")
              .setDescription(
                `**Template:**\n\`\`\`${DEFAULT_LEVEL_MESSAGE}\`\`\``,
              )
              .setTimestamp(),
          ],
          ephemeral: true,
        });
      }

      if (subcommand === "rolereward") {
        const action = interaction.options.getString("action");
        const level = interaction.options.getInteger("level");
        const role = interaction.options.getRole("role");

        const settings = await getLevelSettings(guildId);

        if (action === "add") {
          if (!role) {
            return interaction.reply({
              content: "❌ Role is required when adding a reward.",
              ephemeral: true,
            });
          }

          // Check if reward already exists
          const existing = settings.roleRewards.some(
            (r) => r.level === level && r.roleId === role.id,
          );
          if (existing) {
            return interaction.reply({
              content: `❌ Role reward for level ${level} already exists.`,
              ephemeral: true,
            });
          }

          settings.roleRewards.push({ level, roleId: role.id });
          settings.roleRewards.sort((a, b) => a.level - b.level);

          await updateLevelSettings(guildId, {
            roleRewards: settings.roleRewards,
          });

          return interaction.reply({
            embeds: [
              new EmbedBuilder()
                .setColor(0x57f287)
                .setTitle("✅ Role Reward Added")
                .setDescription(`${role} will be awarded at level **${level}**`)
                .setTimestamp(),
            ],
            ephemeral: true,
          });
        }

        if (action === "remove") {
          const initialLength = settings.roleRewards.length;
          settings.roleRewards = settings.roleRewards.filter(
            (r) => !(r.level === level),
          );

          if (settings.roleRewards.length === initialLength) {
            return interaction.reply({
              content: `❌ No role reward found for level ${level}.`,
              ephemeral: true,
            });
          }

          await updateLevelSettings(guildId, {
            roleRewards: settings.roleRewards,
          });

          return interaction.reply({
            embeds: [
              new EmbedBuilder()
                .setColor(0x57f287)
                .setTitle("✅ Role Reward Removed")
                .setDescription(
                  `Role reward for level **${level}** has been removed.`,
                )
                .setTimestamp(),
            ],
            ephemeral: true,
          });
        }
      }

      if (subcommand === "view") {
        const settings = await getLevelSettings(guildId);

        const roleRewardsText =
          settings.roleRewards.length > 0
            ? settings.roleRewards
                .map((r) => `• Level **${r.level}**: <@&${r.roleId}>`)
                .join("\n")
            : "None configured";

        const announceChannel = settings.announceChannelId
          ? `<#${settings.announceChannelId}>`
          : "Not set (will announce in message channel)";

        return interaction.reply({
          embeds: [
            new EmbedBuilder()
              .setColor(0x5865f2)
              .setTitle("⚙️ Leveling System Settings")
              .setDescription(`Guild: ${interaction.guild.name}`)
              .addFields(
                {
                  name: "Status",
                  value: settings.enabled ? "✅ Enabled" : "❌ Disabled",
                  inline: true,
                },
                {
                  name: "XP per Message",
                  value: `${settings.xpMin}-${settings.xpMax}`,
                  inline: true,
                },
                {
                  name: "Cooldown",
                  value: `${settings.cooldownMs / 1000}s`,
                  inline: true,
                },
                {
                  name: "Announcement Channel",
                  value: announceChannel,
                  inline: false,
                },
                {
                  name: "Level-Up Message",
                  value: `\`\`\`${settings.levelUpMessage}\`\`\``,
                  inline: false,
                },
                {
                  name: "Role Rewards",
                  value: roleRewardsText,
                  inline: false,
                },
              )
              .setTimestamp(),
          ],
          ephemeral: true,
        });
      }
    } catch (error) {
      console.error("Error in levels command:", error);
      return interaction.reply({
        content: "❌ An error occurred while processing your request.",
        ephemeral: true,
      });
    }
  },
};
