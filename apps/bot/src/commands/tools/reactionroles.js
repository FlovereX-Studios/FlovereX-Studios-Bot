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
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  ChannelSelectMenuBuilder,
  ModalBuilder,
  TextInputBuilder,
  TextInputStyle,
  ComponentType,
} = require("discord.js");
const ReactionRoleMessage = require("../../schemas/reactionRoleMessage");

const MAX_ENTRIES = 20;
const WIZARD_TIMEOUT = 5 * 60 * 1000;
const DEFAULT_COLOR_INT = 0x5865f2;

module.exports = {
  data: new SlashCommandBuilder()
    .setName("reactionroles")
    .setDescription("Create and manage reaction role panels.")
    .addSubcommand((sub) =>
      sub
        .setName("create")
        .setDescription("Create a reaction roles panel in a channel.")
        .addChannelOption((opt) =>
          opt
            .setName("channel")
            .setDescription("Channel to post the reaction role message")
            .addChannelTypes(
              ChannelType.GuildText,
              ChannelType.GuildAnnouncement,
            )
            .setRequired(true),
        )
        .addStringOption((opt) =>
          opt
            .setName("pairs")
            .setDescription(
              'Emoji/role pairs, e.g., "😀 @Members, <:rose:123> 4567890"',
            )
            .setRequired(true),
        )
        .addStringOption((opt) =>
          opt
            .setName("title")
            .setDescription("Embed title (optional)")
            .setRequired(false),
        )
        .addStringOption((opt) =>
          opt
            .setName("description")
            .setDescription("Embed description (optional)")
            .setRequired(false),
        )
        .addStringOption((opt) =>
          opt
            .setName("color")
            .setDescription("Hex color for the embed, e.g. #5865f2")
            .setRequired(false),
        ),
    )
    .addSubcommand((sub) =>
      sub
        .setName("setup")
        .setDescription("Interactive wizard to build a reaction role panel."),
    )
    .addSubcommand((sub) =>
      sub
        .setName("delete")
        .setDescription(
          "Delete an existing reaction roles panel by message ID.",
        )
        .addStringOption((opt) =>
          opt
            .setName("message_id")
            .setDescription("Message ID of the reaction role panel")
            .setRequired(true),
        ),
    )
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageRoles)
    .setDMPermission(false),

  async execute(interaction) {
    if (!interaction.inGuild()) {
      return interaction.reply({
        content: "❌ This command can only be used in a server.",
        ephemeral: true,
      });
    }

    const subcommand = interaction.options.getSubcommand();

    if (subcommand === "create") {
      return createReactionRole(interaction);
    }

    if (subcommand === "setup") {
      return startSetupWizard(interaction);
    }

    if (subcommand === "delete") {
      return deleteReactionRole(interaction);
    }

    return interaction.reply({
      content: "❌ Unknown subcommand.",
      ephemeral: true,
    });
  },
};

async function createReactionRole(interaction) {
  if (!interaction.member.permissions.has(PermissionFlagsBits.ManageRoles)) {
    return interaction.reply({
      content: "❌ You need **Manage Roles** to create reaction roles.",
      ephemeral: true,
    });
  }

  const channel = interaction.options.getChannel("channel", true);
  const title = interaction.options.getString("title") ?? null;
  const description = interaction.options.getString("description") ?? null;
  const colorInput = interaction.options.getString("color") ?? null;
  const pairs = interaction.options.getString("pairs", true);

  let colorHex = null;
  try {
    colorHex = normalizeHexColor(colorInput);
  } catch (err) {
    return interaction.reply({ content: `❌ ${err.message}`, ephemeral: true });
  }

  let parsedEntries;
  try {
    parsedEntries = parsePairs(pairs, interaction.guild);
  } catch (err) {
    return interaction.reply({ content: `❌ ${err.message}`, ephemeral: true });
  }

  try {
    const { doc } = await sendReactionRolePanel({
      interaction,
      channel,
      title,
      description,
      colorHex,
      entries: parsedEntries,
    });

    return interaction.reply({
      content: `✅ Reaction roles created in ${channel} (message ID: \`${doc.messageId}\`). Share this ID if you need to delete it later.`,
      ephemeral: true,
    });
  } catch (err) {
    return interaction.reply({ content: `❌ ${err.message}`, ephemeral: true });
  }
}

async function startSetupWizard(interaction) {
  if (!interaction.member.permissions.has(PermissionFlagsBits.ManageRoles)) {
    return interaction.reply({
      content: "❌ You need **Manage Roles** to create reaction roles.",
      ephemeral: true,
    });
  }

  const filter = (i) => i.user.id === interaction.user.id;

  const channelRow = new ActionRowBuilder().addComponents(
    new ChannelSelectMenuBuilder()
      .setCustomId("rr_setup_channel")
      .setPlaceholder("Choose a channel for the reaction roles panel…")
      .addChannelTypes(ChannelType.GuildText, ChannelType.GuildAnnouncement)
      .setMinValues(1)
      .setMaxValues(1),
  );

  const introMessage = await interaction.reply({
    ephemeral: true,
    content:
      "👋 Hello! Let's build a reaction role panel together. First, which channel should I post it in?",
    components: [channelRow],
    fetchReply: true,
  });

  let channelInteraction;
  try {
    channelInteraction = await introMessage.awaitMessageComponent({
      filter,
      componentType: ComponentType.ChannelSelect,
      time: WIZARD_TIMEOUT,
    });
  } catch (err) {
    await timeoutWizard(interaction, introMessage);
    return;
  }

  const channelId = channelInteraction.values[0];
  const channel = interaction.guild.channels.cache.get(channelId);

  if (!channel || !channel.isTextBased()) {
    await channelInteraction.reply({
      content:
        "❌ That channel isn't text-based. Please run the command again.",
      ephemeral: true,
    });
    await introMessage.edit({ components: [] }).catch(() => null);
    return;
  }

  const detailsModal = new ModalBuilder()
    .setCustomId("rr_setup_details_modal")
    .setTitle("Reaction Roles Message");

  const titleInput = new TextInputBuilder()
    .setCustomId("rr_setup_title")
    .setLabel("Title (optional)")
    .setStyle(TextInputStyle.Short)
    .setRequired(false)
    .setPlaceholder("Welcome to FlovereX Studios");

  const descriptionInput = new TextInputBuilder()
    .setCustomId("rr_setup_description")
    .setLabel("Description (optional)")
    .setStyle(TextInputStyle.Paragraph)
    .setRequired(false)
    .setPlaceholder("Choose the roles that fit you best!");

  const colorInput = new TextInputBuilder()
    .setCustomId("rr_setup_color")
    .setLabel("Embed color (hex or 'none')")
    .setStyle(TextInputStyle.Short)
    .setRequired(false)
    .setPlaceholder("#5865F2 or type none");

  detailsModal.addComponents(
    new ActionRowBuilder().addComponents(titleInput),
    new ActionRowBuilder().addComponents(descriptionInput),
    new ActionRowBuilder().addComponents(colorInput),
  );

  await channelInteraction.showModal(detailsModal);

  let detailsSubmit;
  try {
    detailsSubmit = await channelInteraction.awaitModalSubmit({
      filter,
      time: WIZARD_TIMEOUT,
    });
  } catch (err) {
    await timeoutWizard(interaction, introMessage);
    return;
  }

  let colorHex = null;
  const modalColorInput = detailsSubmit.fields
    .getTextInputValue("rr_setup_color")
    ?.trim();
  try {
    colorHex = normalizeHexColor(modalColorInput);
  } catch (err) {
    await detailsSubmit.reply({
      content: `❌ ${err.message}`,
      ephemeral: true,
    });
    await introMessage.edit({ components: [] }).catch(() => null);
    return;
  }

  const state = {
    channel,
    title:
      detailsSubmit.fields.getTextInputValue("rr_setup_title")?.trim() || null,
    description:
      detailsSubmit.fields.getTextInputValue("rr_setup_description")?.trim() ||
      null,
    colorHex,
    entries: [],
  };

  await detailsSubmit.deferUpdate();

  await introMessage.edit({
    content: `✅ Great! I'll post the panel in ${channel}. Let's add some roles. Use the button below to add emoji → role mappings. When you're done, hit **Publish**.`,
    embeds: [buildWizardPreviewEmbed(state, interaction.user.tag)],
    components: [rolesActionRow(false)],
  });

  while (true) {
    let buttonInteraction;
    try {
      buttonInteraction = await introMessage.awaitMessageComponent({
        filter,
        componentType: ComponentType.Button,
        time: WIZARD_TIMEOUT,
      });
    } catch (err) {
      await timeoutWizard(interaction, introMessage);
      return;
    }

    if (buttonInteraction.customId === "rr_setup_cancel") {
      await buttonInteraction.update({
        content: "⚠️ Reaction role setup cancelled. No changes were made.",
        embeds: [],
        components: [],
      });
      return;
    }

    if (buttonInteraction.customId === "rr_setup_finish") {
      if (!state.entries.length) {
        await buttonInteraction.reply({
          content:
            "⚠️ Please add at least one emoji → role pair before publishing.",
          ephemeral: true,
        });
        continue;
      }

      try {
        const { doc } = await sendReactionRolePanel({
          interaction,
          channel: state.channel,
          title: state.title,
          description: state.description,
          colorHex: state.colorHex,
          entries: state.entries,
        });

        await buttonInteraction.update({
          content: `✅ All set! Reaction roles posted in ${state.channel} (message ID: \`${doc.messageId}\`).`,
          embeds: [],
          components: [],
        });
        return;
      } catch (err) {
        await buttonInteraction.reply({
          content: `❌ ${err.message}`,
          ephemeral: true,
        });
        continue;
      }
    }

    if (buttonInteraction.customId === "rr_setup_add_role") {
      const addModal = new ModalBuilder()
        .setCustomId("rr_setup_add_role_modal")
        .setTitle("Add emoji → role");

      const emojiInput = new TextInputBuilder()
        .setCustomId("rr_setup_emoji")
        .setLabel("Emoji (custom or unicode)")
        .setStyle(TextInputStyle.Short)
        .setRequired(true)
        .setPlaceholder(":flower: or 😀");

      const roleInput = new TextInputBuilder()
        .setCustomId("rr_setup_role")
        .setLabel("Role (mention or ID)")
        .setStyle(TextInputStyle.Short)
        .setRequired(true)
        .setPlaceholder("@Members or 1234567890");

      addModal.addComponents(
        new ActionRowBuilder().addComponents(emojiInput),
        new ActionRowBuilder().addComponents(roleInput),
      );

      await buttonInteraction.showModal(addModal);

      let modalInteraction;
      try {
        modalInteraction = await buttonInteraction.awaitModalSubmit({
          filter,
          time: WIZARD_TIMEOUT,
        });
      } catch (err) {
        await timeoutWizard(interaction, introMessage);
        return;
      }

      const emojiRaw = modalInteraction.fields
        .getTextInputValue("rr_setup_emoji")
        .trim();
      const roleRaw = modalInteraction.fields
        .getTextInputValue("rr_setup_role")
        .trim();

      try {
        const entry = parseSinglePair(
          interaction.guild,
          emojiRaw,
          roleRaw,
          state.entries,
        );
        state.entries.push(entry);
        await modalInteraction.deferUpdate();
        await introMessage.edit({
          embeds: [buildWizardPreviewEmbed(state, interaction.user.tag)],
          components: [rolesActionRow(true)],
        });
      } catch (err) {
        await modalInteraction.reply({
          content: `❌ ${err.message}`,
          ephemeral: true,
        });
      }
    }
  }
}

async function deleteReactionRole(interaction) {
  if (!interaction.member.permissions.has(PermissionFlagsBits.ManageRoles)) {
    return interaction.reply({
      content: "❌ You need **Manage Roles** to delete reaction roles.",
      ephemeral: true,
    });
  }

  const messageId = interaction.options.getString("message_id", true);

  const doc = await ReactionRoleMessage.findOneAndDelete({
    guildId: interaction.guildId,
    messageId,
  });

  if (!doc) {
    return interaction.reply({
      content: "⚠️ Reaction role panel not found for that message ID.",
      ephemeral: true,
    });
  }

  const channel = await interaction.guild.channels
    .fetch(doc.channelId)
    .catch(() => null);

  if (channel?.isTextBased()) {
    const targetMessage = await channel.messages
      .fetch(doc.messageId)
      .catch(() => null);
    if (targetMessage) {
      await targetMessage.edit({
        content: "⚠️ Reaction roles panel has been disabled by staff.",
        embeds: [],
        components: [],
      });
    }
  }

  return interaction.reply({
    content: "✅ Reaction roles panel removed.",
    ephemeral: true,
  });
}

function parsePairs(rawPairs, guild) {
  const segments = rawPairs
    .split(/\n|,/)
    .map((segment) => segment.trim())
    .filter(Boolean);

  if (!segments.length) {
    throw new Error(
      "No emoji/role pairs detected. Use lines like `😀 @Members` or `<:flower:12345> @Flower Team`.",
    );
  }

  if (segments.length > MAX_ENTRIES) {
    throw new Error(`Too many pairs. Maximum supported pairs: ${MAX_ENTRIES}.`);
  }

  const seenEmoji = new Set();
  const seenRoles = new Set();

  const parsed = [];

  for (const segment of segments) {
    const [emojiToken, roleToken] = segment.split(/\s+/);

    if (!emojiToken || !roleToken) {
      throw new Error(
        `Invalid pair \`${segment}\`. Expected an emoji followed by a role mention or ID.`,
      );
    }

    const customEmojiMatch = emojiToken.match(
      /^<(?<animated>a?):(?<name>\w+):(?<id>\d+)>$/,
    );
    const emojiId = customEmojiMatch?.groups?.id ?? null;
    const emojiName = customEmojiMatch?.groups?.name ?? emojiToken;
    const animated = Boolean(customEmojiMatch?.groups?.animated);
    const emojiKey = emojiId ? `custom:${emojiId}` : `unicode:${emojiName}`;

    if (seenEmoji.has(emojiKey)) {
      throw new Error(
        `Duplicate emoji found for \`${emojiToken}\`. Each emoji may only appear once per panel.`,
      );
    }

    const cleanedRoleId = roleToken.replace(/[^0-9]/g, "");
    const role = guild.roles.cache.get(cleanedRoleId);

    if (!role) {
      throw new Error(
        `Role \`${roleToken}\` not found. Mention the role or provide its numeric ID.`,
      );
    }

    if (role.managed) {
      throw new Error(
        `Cannot use managed role \`${role.name}\` for reaction roles.`,
      );
    }

    if (seenRoles.has(role.id)) {
      throw new Error(
        `Role \`${role.name}\` is already assigned. Each role may only be used once per panel.`,
      );
    }

    seenEmoji.add(emojiKey);
    seenRoles.add(role.id);

    parsed.push({
      emojiId,
      emojiName,
      animated,
      roleId: role.id,
      displayEmoji: emojiId
        ? `<${animated ? "a" : ""}:${emojiName}:${emojiId}>`
        : emojiName,
      reactEmoji: emojiId ? `${emojiName}:${emojiId}` : emojiName,
    });
  }

  return parsed;
}

function parseSinglePair(guild, emojiInput, roleInput, existingEntries) {
  const entry = parsePairs(`${emojiInput} ${roleInput}`, guild)[0];

  const duplicateEmoji = existingEntries.some((current) =>
    isSameEmoji(current, entry),
  );
  if (duplicateEmoji) {
    throw new Error(
      "That emoji is already mapped. Use a unique emoji for each role.",
    );
  }

  const duplicateRole = existingEntries.some(
    (current) => current.roleId === entry.roleId,
  );
  if (duplicateRole) {
    throw new Error(
      "That role is already part of this panel. Each role may only appear once.",
    );
  }

  return entry;
}

function isSameEmoji(a, b) {
  if (a.emojiId || b.emojiId) {
    return a.emojiId === b.emojiId;
  }
  return a.emojiName === b.emojiName;
}

function normalizeHexColor(input) {
  if (!input) return null;
  const trimmed = input.trim();
  if (!trimmed) return null;
  if (trimmed.toLowerCase() === "none") return null;

  const hex = trimmed.startsWith("#") ? trimmed.slice(1) : trimmed;
  if (!/^[0-9a-fA-F]{6}$/.test(hex)) {
    throw new Error(
      "Invalid color. Please provide a 6-digit hex value like #5865F2 or type 'none'.",
    );
  }

  return `#${hex.toUpperCase()}`;
}

function rolesActionRow(hasEntries) {
  return new ActionRowBuilder().addComponents(
    new ButtonBuilder()
      .setCustomId("rr_setup_add_role")
      .setLabel("Add emoji → role")
      .setStyle(ButtonStyle.Primary),
    new ButtonBuilder()
      .setCustomId("rr_setup_finish")
      .setLabel("Publish")
      .setStyle(ButtonStyle.Success)
      .setDisabled(!hasEntries),
    new ButtonBuilder()
      .setCustomId("rr_setup_cancel")
      .setLabel("Cancel")
      .setStyle(ButtonStyle.Secondary),
  );
}

function buildWizardPreviewEmbed(state, userTag) {
  const embed = buildPanelEmbed({
    title: state.title,
    description: state.description,
    colorHex: state.colorHex,
    entries: state.entries,
    userTag,
  });

  const rolesList = state.entries.length
    ? state.entries
        .map(
          (entry, index) =>
            `${index + 1}. ${entry.displayEmoji} → <@&${entry.roleId}>`,
        )
        .join("\n")
    : "No emoji → role pairs yet. Use **Add emoji → role** to create one.";

  embed.addFields({ name: "Current pairs", value: rolesList });

  return embed;
}

function buildPanelEmbed({ title, description, colorHex, entries, userTag }) {
  const embed = new EmbedBuilder()
    .setTitle(title || "Choose your roles")
    .setDescription(
      description ??
        (entries.length
          ? entries
              .map((entry) => `${entry.displayEmoji} → <@&${entry.roleId}>`)
              .join("\n")
          : "React below to pick the roles that fit you!"),
    )
    .setFooter({ text: `Configured by ${userTag}` })
    .setTimestamp();

  embed.setColor(
    colorHex ? parseInt(colorHex.slice(1), 16) : DEFAULT_COLOR_INT,
  );

  return embed;
}

async function sendReactionRolePanel({
  interaction,
  channel,
  title,
  description,
  colorHex,
  entries,
}) {
  const me = interaction.guild.members.me;
  const requiredPerms = [
    PermissionFlagsBits.ViewChannel,
    PermissionFlagsBits.SendMessages,
    PermissionFlagsBits.EmbedLinks,
    PermissionFlagsBits.AddReactions,
    PermissionFlagsBits.ManageRoles,
  ];

  const missingPerms = requiredPerms.filter(
    (perm) => !channel.permissionsFor(me)?.has(perm),
  );

  if (!channel.viewable || missingPerms.length) {
    throw new Error(
      "I need **View Channel**, **Send Messages**, **Embed Links**, **Add Reactions**, and **Manage Roles** in that channel.",
    );
  }

  const embed = buildPanelEmbed({
    title,
    description,
    colorHex,
    entries,
    userTag: interaction.user.tag,
  });

  const message = await channel.send({ embeds: [embed] });

  try {
    for (const entry of entries) {
      await message.react(entry.reactEmoji);
    }
  } catch (err) {
    await message.delete().catch(() => null);
    throw new Error(
      "Failed to react with one of the emojis. Make sure I can use each emoji you provided.",
    );
  }

  const doc = await ReactionRoleMessage.create({
    guildId: interaction.guildId,
    channelId: channel.id,
    messageId: message.id,
    title,
    description,
    color: colorHex,
    createdBy: interaction.user.id,
    entries: entries.map(({ emojiId, emojiName, roleId }) => ({
      emojiId,
      emojiName,
      roleId,
    })),
  });

  return { doc };
}

async function timeoutWizard(interaction, message) {
  await message.edit({
    content:
      "⌛ The setup timed out. Run `/reactionroles setup` again when you're ready.",
    embeds: [],
    components: [],
  });
  await interaction
    .followUp({
      content: "⌛ Setup timed out before completion.",
      ephemeral: true,
    })
    .catch(() => null);
}
