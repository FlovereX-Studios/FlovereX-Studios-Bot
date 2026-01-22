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
  EmbedBuilder,
} = require("discord.js");
const { AutomodConfig } = require("@floverex/data-models");
const { createLogger } = require("@floverex/shared-logger");

const logger = createLogger("AutoMod Config");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("automod-config")
    .setDescription("Configure custom automod rules")
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
    .addSubcommand((sub) =>
      sub
        .setName("rule")
        .setDescription("Enable/disable or configure a rule")
        .addStringOption((opt) =>
          opt
            .setName("rule")
            .setDescription("Rule type")
            .setRequired(true)
            .addChoices(
              { name: "Rapid Messages", value: "RAPID_MESSAGES" },
              { name: "Mention Flood", value: "MENTION_FLOOD" },
              { name: "Link Flood", value: "LINK_FLOOD" },
              { name: "Invite Links", value: "INVITE_LINK" },
              { name: "Repeating Chars", value: "REPEATING_CHARS" },
              { name: "Caps Spam", value: "CAPS_SPAM" }
            )
        )
        .addBooleanOption((opt) =>
          opt.setName("enabled").setDescription("Enable this rule")
        )
        .addIntegerOption((opt) =>
          opt.setName("threshold").setDescription("Violation count to trigger")
        )
        .addIntegerOption((opt) =>
          opt
            .setName("timewindow")
            .setDescription("Time window in seconds (for rate-based rules)")
        )
        .addStringOption((opt) =>
          opt
            .setName("action")
            .setDescription("Action to take")
            .addChoices(
              { name: "Warn", value: "WARN" },
              { name: "Mute 5m", value: "MUTE" },
              { name: "Kick", value: "KICK" },
              { name: "Ban", value: "BAN" }
            )
        )
    )
    .addSubcommand((sub) =>
      sub
        .setName("bypass-role")
        .setDescription("Add/remove a role that bypasses automod")
        .addStringOption((opt) =>
          opt
            .setName("action")
            .setDescription("Add or remove")
            .setRequired(true)
            .addChoices(
              { name: "Add", value: "add" },
              { name: "Remove", value: "remove" }
            )
        )
        .addRoleOption((opt) =>
          opt.setName("role").setDescription("Role to bypass").setRequired(true)
        )
    )
    .addSubcommand((sub) =>
      sub
        .setName("log-channel")
        .setDescription("Set the automod log channel")
        .addChannelOption((opt) =>
          opt.setName("channel").setDescription("Channel for logs")
        )
    )
    .addSubcommand((sub) =>
      sub.setName("status").setDescription("View current automod configuration")
    ),

  async execute(interaction) {
    const { guild, options } = interaction;
    const subcommand = options.getSubcommand();

    if (!interaction.member.permissions.has(PermissionFlagsBits.Administrator)) {
      return interaction.reply({
        content: "❌ You need Administrator permission",
        ephemeral: true,
      });
    }

    await interaction.deferReply({ ephemeral: true });

    try {
      let config = await AutomodConfig.findOne({ guildId: guild.id });
      if (!config) {
        config = new AutomodConfig({
          guildId: guild.id,
          rules: [
            {
              type: "RAPID_MESSAGES",
              enabled: true,
              threshold: 5,
              timewindow: 10,
              action: "WARN",
            },
            {
              type: "MENTION_FLOOD",
              enabled: true,
              threshold: 5,
              timewindow: 10,
              action: "WARN",
            },
            {
              type: "LINK_FLOOD",
              enabled: true,
              threshold: 3,
              timewindow: 10,
              action: "WARN",
            },
            {
              type: "INVITE_LINK",
              enabled: true,
              threshold: 1,
              action: "WARN",
            },
            {
              type: "REPEATING_CHARS",
              enabled: true,
              threshold: 1,
              action: "WARN",
            },
          ],
        });
      }

      if (subcommand === "rule") {
        const ruleType = options.getString("rule");
        const enabled = options.getBoolean("enabled");
        const threshold = options.getInteger("threshold");
        const timewindow = options.getInteger("timewindow");
        const action = options.getString("action");

        let rule = config.rules.find((r) => r.type === ruleType);
        if (!rule) {
          rule = { type: ruleType, enabled: true, threshold: 5, action: "WARN" };
          config.rules.push(rule);
        }

        if (enabled !== null) rule.enabled = enabled;
        if (threshold !== null) rule.threshold = threshold;
        if (timewindow !== null) rule.timewindow = timewindow;
        if (action !== null) rule.action = action;

        await config.save();

        const embed = new EmbedBuilder()
          .setColor(0x5865f2)
          .setTitle("✅ Rule Updated")
          .addFields(
            { name: "Rule", value: ruleType },
            { name: "Enabled", value: rule.enabled ? "✓" : "✗" },
            { name: "Threshold", value: `${rule.threshold}` },
            rule.timewindow
              ? { name: "Timewindow", value: `${rule.timewindow}s` }
              : { name: "Action", value: rule.action }
          );

        return interaction.editReply({ embeds: [embed] });
      }

      if (subcommand === "bypass-role") {
        const action = options.getString("action");
        const role = options.getRole("role");

        if (action === "add") {
          if (!config.bypassRoles.includes(role.id)) {
            config.bypassRoles.push(role.id);
            await config.save();
            return interaction.editReply(
              `✅ Added ${role} to automod bypass list`
            );
          }
          return interaction.editReply(`ℹ️ ${role} already bypasses automod`);
        } else {
          config.bypassRoles = config.bypassRoles.filter((id) => id !== role.id);
          await config.save();
          return interaction.editReply(`✅ Removed ${role} from bypass list`);
        }
      }

      if (subcommand === "log-channel") {
        const channel = options.getChannel("channel");
        config.logChannelId = channel?.id || null;
        await config.save();

        if (channel) {
          return interaction.editReply(
            `✅ AutoMod logs will be sent to ${channel}`
          );
        } else {
          return interaction.editReply(`✅ AutoMod logging disabled`);
        }
      }

      if (subcommand === "status") {
        const rulesEmbed = new EmbedBuilder()
          .setColor(0x5865f2)
          .setTitle("🤖 AutoMod Configuration")
          .setDescription(`Guild: ${guild.name}`);

        for (const rule of config.rules) {
          const status = rule.enabled ? "✓" : "✗";
          const details = rule.timewindow
            ? `${rule.threshold}/${rule.timewindow}s`
            : `${rule.threshold}`;
          rulesEmbed.addFields({
            name: `${status} ${rule.type}`,
            value: `Action: **${rule.action}** | Threshold: **${details}**`,
            inline: true,
          });
        }

        rulesEmbed.addFields(
          {
            name: "Bypass Roles",
            value:
              config.bypassRoles.length > 0
                ? config.bypassRoles.map((id) => `<@&${id}>`).join(", ")
                : "None",
          },
          {
            name: "Log Channel",
            value: config.logChannelId ? `<#${config.logChannelId}>` : "None",
          },
          {
            name: "Stats",
            value: `Scanned: **${config.stats?.messagesScanned || 0}** | Triggered: **${config.stats?.actionsTriggered || 0}**`,
          }
        );

        return interaction.editReply({ embeds: [rulesEmbed] });
      }
    } catch (error) {
      logger.error({ error, guildId: guild.id }, "AutoMod config error");
      return interaction.editReply(
        `❌ Error: ${error.message || "Unknown error"}`
      );
    }
  },
};
