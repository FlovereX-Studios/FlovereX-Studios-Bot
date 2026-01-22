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
  PermissionsBitField,
  AutoModerationActionType,
  AutoModerationRuleEventType,
  AutoModerationRuleTriggerType,
} = require("discord.js");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("automod")
    .setDescription("Set up Mini goCVS AutoMod rules")
    .addSubcommand((command) =>
      command
        .setName("flagged-words")
        .setDescription("Block profanity, sexual content, and slurs")
    )
    .addSubcommand((command) =>
      command
        .setName("spam-messages")
        .setDescription("Block messages suspected of spam")
    )
    .addSubcommand((command) =>
      command
        .setName("mention-spam")
        .setDescription("Block messages containing too many mentions")
        .addIntegerOption((option) =>
          option
            .setName("number")
            .setDescription(
              "Number of mentions that will trigger the block (2–50)"
            )
            .setRequired(true)
        )
    )
    .addSubcommand((command) =>
      command
        .setName("keyword")
        .setDescription("Block a specific keyword in the server")
        .addStringOption((option) =>
          option
            .setName("word")
            .setDescription("The word you want to block")
            .setRequired(true)
        )
    ),

  async execute(interaction) {
    const { guild, options, client } = interaction;
    const sub = options.getSubcommand();

    if (
      !interaction.member.permissions.has(
        PermissionsBitField.Flags.Administrator
      )
    ) {
      return interaction.reply({
        content: "You do not have permission to set up AutoMod in this server.",
        ephemeral: true,
      });
    }

    // Acknowledge early to avoid 10062 on slow API calls
    await interaction.reply({
      content: "↻ Creating your AutoMod rule...",
      ephemeral: true,
    });

    // Helper to build actions safely for a given trigger
    const me = await guild.members.fetchMe();
    const canTimeout = me.permissions.has(
      PermissionsBitField.Flags.ModerateMembers
    );
    const TIMEOUT_SECONDS = 600; // 10 minutes, must be >= 60

    /** @param {number} triggerType */
    function actionsFor(triggerType, { allowTimeout }) {
      const actions = [
        {
          type: AutoModerationActionType.BlockMessage,
          metadata: {
            customMessage: "This message was prevented by Mini goCVS AutoMod.",
          },
        },
      ];
      if (allowTimeout && canTimeout) {
        actions.push({
          type: AutoModerationActionType.Timeout,
          metadata: { durationSeconds: TIMEOUT_SECONDS },
        });
      }
      return actions;
    }

    try {
      if (sub === "flagged-words") {
        // KEYWORD_PRESET — allow timeout
        const rule = await guild.autoModerationRules.create({
          name: "Block profanity, sexual content, and slurs — Mini goCVS",
          creatorId: client.user.id,
          enabled: true,
          eventType: AutoModerationRuleEventType.MessageSend,
          triggerType: AutoModerationRuleTriggerType.KeywordPreset,
          triggerMetadata: { presets: [1, 2, 3] }, // Profanity, Sexual content, Slurs
          actions: actionsFor(AutoModerationRuleTriggerType.KeywordPreset, {
            allowTimeout: true,
          }),
        });

        const embed = new EmbedBuilder()
          .setColor(0x3b82f6)
          .setTitle("Mini goCVS AutoMod")
          .setDescription(
            "✅ Rule created: **Flagged Words**\nAll profanity, sexual content, and slurs will be blocked."
          )
          .setFooter({ text: `Rule ID: ${rule.id}` });

        return interaction.editReply({ content: "", embeds: [embed] });
      }

      if (sub === "keyword") {
        const wordRaw = options.getString("word", true);
        const word = wordRaw.trim();
        if (!word) {
          return interaction.editReply({
            content: "⚠️ Keyword cannot be empty.",
          });
        }

        // KEYWORD — allow timeout
        const rule = await guild.autoModerationRules.create({
          name: `Block keyword "${word}" — Mini goCVS`,
          creatorId: client.user.id,
          enabled: true,
          eventType: AutoModerationRuleEventType.MessageSend,
          triggerType: AutoModerationRuleTriggerType.Keyword,
          triggerMetadata: { keywordFilter: [word] },
          actions: actionsFor(AutoModerationRuleTriggerType.Keyword, {
            allowTimeout: true,
          }),
        });

        const embed = new EmbedBuilder()
          .setColor(0x3b82f6)
          .setTitle("Mini goCVS AutoMod")
          .setDescription(
            `✅ Rule created: **Keyword Block**\nMessages containing **${word}** will be blocked.`
          )
          .setFooter({ text: `Rule ID: ${rule.id}` });

        return interaction.editReply({ content: "", embeds: [embed] });
      }

      if (sub === "spam-messages") {
        // SPAM — be conservative: NO timeout (Discord may disallow it here)
        const rule = await guild.autoModerationRules.create({
          name: "Prevent spam messages — Mini goCVS",
          creatorId: client.user.id,
          enabled: true,
          eventType: AutoModerationRuleEventType.MessageSend,
          triggerType: AutoModerationRuleTriggerType.Spam,
          actions: actionsFor(AutoModerationRuleTriggerType.Spam, {
            allowTimeout: false,
          }),
        });

        const embed = new EmbedBuilder()
          .setColor(0x3b82f6)
          .setTitle("Mini goCVS AutoMod")
          .setDescription(
            "✅ Rule created: **Spam Messages**\nMessages detected as spam will be blocked."
          )
          .setFooter({ text: `Rule ID: ${rule.id}` });

        return interaction.editReply({ content: "", embeds: [embed] });
      }

      if (sub === "mention-spam") {
        const limit = options.getInteger("number", true);
        const mentionLimit = Math.max(2, Math.min(limit, 50)); // 2..50

        // MENTION_SPAM — allow timeout
        const rule = await guild.autoModerationRules.create({
          name: "Prevent mention spam — Mini goCVS",
          creatorId: client.user.id,
          enabled: true,
          eventType: AutoModerationRuleEventType.MessageSend,
          triggerType: AutoModerationRuleTriggerType.MentionSpam,
          triggerMetadata: { mentionTotalLimit: mentionLimit },
          actions: actionsFor(AutoModerationRuleTriggerType.MentionSpam, {
            allowTimeout: true,
          }),
        });

        const embed = new EmbedBuilder()
          .setColor(0x3b82f6)
          .setTitle("Mini goCVS AutoMod")
          .setDescription(
            `✅ Rule created: **Mention Spam**\nMessages with **${mentionLimit}+** mentions will be blocked.`
          )
          .setFooter({ text: `Rule ID: ${rule.id}` });

        return interaction.editReply({ content: "", embeds: [embed] });
      }
    } catch (err) {
      console.error(err);
      return interaction.editReply({
        content:
          "❗ There was an error creating the AutoMod rule.\n```" +
          String(err) +
          "```",
      });
    }
  },
};
