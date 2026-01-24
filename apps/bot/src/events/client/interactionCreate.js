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
  EmbedBuilder,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  ChannelSelectMenuBuilder,
  ChannelType,
  RoleSelectMenuBuilder,
  StringSelectMenuBuilder,
  PermissionFlagsBits,
  ModalBuilder,
  TextInputBuilder,
  TextInputStyle,
} = require("discord.js");

const { logCommand } = require("../../utils/logger");
const Settings = require("../../schemas/settings");
const { DEFAULT_WELCOME_TEMPLATE } = require("../../utils/welcome");
const settingsCommand = require("../../commands/tools/settings");
const { mainPanelEmbed, mainPanelComponents } = settingsCommand._helpers;

function autoRolesEmbed(settings, guild) {
  const configured = settings.autoRoles || [];
  const list =
    configured.length > 0
      ? configured
          .map((roleId) => {
            const role = guild?.roles.cache.get(roleId);
            return role
              ? `• <@&${role.id}>`
              : `• *(missing role \`${roleId}\`)*`;
          })
          .join("\n")
      : "No roles configured yet.";

  return new EmbedBuilder()
    .setTitle("Auto-Role Configuration")
    .setDescription(
      "Select which roles new members should receive automatically. Only roles below the bot's highest role can be assigned.",
    )
    .addFields({ name: "Current Auto-Roles", value: list });
}

function autoRolesComponents(settings, guild) {
  const rows = [];
  const configured = settings.autoRoles || [];
  const roleCount = guild?.roles?.cache?.size ?? 10;
  const maxAdd = Math.max(1, Math.min(10, roleCount));

  rows.push(
    new ActionRowBuilder().addComponents(
      new RoleSelectMenuBuilder()
        .setCustomId("auto_roles_add")
        .setPlaceholder("Add role(s) to auto-assign…")
        .setMinValues(1)
        .setMaxValues(maxAdd),
    ),
  );

  if (configured.length) {
    const options = configured
      .map((roleId) => {
        const role = guild?.roles.cache.get(roleId);
        const label = role ? role.name : `Missing role (${roleId})`;
        return {
          label: label.slice(0, 100),
          value: roleId,
          description: role
            ? `Remove ${role.name.slice(0, 80)}`
            : "Role no longer exists",
        };
      })
      .slice(0, 25);

    if (options.length) {
      rows.push(
        new ActionRowBuilder().addComponents(
          new StringSelectMenuBuilder()
            .setCustomId("auto_roles_remove")
            .setPlaceholder("Remove role(s) from auto-assign…")
            .setMinValues(1)
            .setMaxValues(options.length)
            .addOptions(options),
        ),
      );
    }
  }

  const buttonRow = new ActionRowBuilder().addComponents(
    new ButtonBuilder()
      .setCustomId("auto_roles_back")
      .setLabel("Back to Settings")
      .setStyle(ButtonStyle.Secondary),
    new ButtonBuilder()
      .setCustomId("auto_roles_clear")
      .setLabel("Clear All")
      .setStyle(ButtonStyle.Danger)
      .setDisabled(!configured.length),
  );
  rows.push(buttonRow);

  return rows;
}

// Verified Roles Panel (same pattern as auto-roles)
function verifiedRolesEmbed(settings, guild) {
  const addList =
    settings.verifiedRoles?.length > 0
      ? settings.verifiedRoles.map((id) => `• <@&${id}>`).join("\n")
      : "None";

  const removeRole = settings.unverifiedRole
    ? `<@&${settings.unverifiedRole}>`
    : "None";

  return new EmbedBuilder()
    .setColor(0x00a86b)
    .setTitle("✅ Verified Role Configuration")
    .setDescription(
      "Configure which roles are added/removed after Roblox verification completes.",
    )
    .addFields(
      { name: "Roles to Add", value: addList },
      { name: "Role to Remove", value: removeRole },
    );
}

function verifiedRolesComponents(settings, guild) {
  const rows = [];
  const configured = settings.verifiedRoles || [];
  const roleCount = guild?.roles?.cache?.size ?? 10;
  const maxAdd = Math.max(1, Math.min(10, roleCount));

  // Add verified roles selector
  rows.push(
    new ActionRowBuilder().addComponents(
      new RoleSelectMenuBuilder()
        .setCustomId("verified_roles_add")
        .setPlaceholder("Add role(s) for verified users…")
        .setMinValues(1)
        .setMaxValues(maxAdd),
    ),
  );

  // Set unverified role to remove selector
  rows.push(
    new ActionRowBuilder().addComponents(
      new RoleSelectMenuBuilder()
        .setCustomId("unverified_role_set")
        .setPlaceholder("Set role to remove on verification…")
        .setMinValues(0)
        .setMaxValues(1),
    ),
  );

  // Remove verified roles from list
  if (configured.length) {
    const options = configured
      .map((roleId) => {
        const role = guild?.roles.cache.get(roleId);
        const label = role ? role.name : `Missing role (${roleId})`;
        return {
          label: label.slice(0, 100),
          value: roleId,
        };
      })
      .slice(0, 25);

    rows.push(
      new ActionRowBuilder().addComponents(
        new StringSelectMenuBuilder()
          .setCustomId("verified_roles_remove")
          .setPlaceholder("Remove role(s) from verified list…")
          .setMinValues(1)
          .setMaxValues(options.length)
          .addOptions(options),
      ),
    );
  }

  const buttonRow = new ActionRowBuilder().addComponents(
    new ButtonBuilder()
      .setCustomId("verified_roles_back")
      .setLabel("Back to Settings")
      .setStyle(ButtonStyle.Secondary),
    new ButtonBuilder()
      .setCustomId("verified_roles_clear")
      .setLabel("Clear All")
      .setStyle(ButtonStyle.Danger)
      .setDisabled(!configured.length && !settings.unverifiedRole),
  );
  rows.push(buttonRow);

  return rows;
}

module.exports = {
  name: "interactionCreate",
  async execute(interaction, client) {
    try {
      if (
        interaction.isButton() ||
        interaction.isChannelSelectMenu?.() ||
        interaction.isStringSelectMenu?.() ||
        interaction.isRoleSelectMenu?.()
      ) {
        const id = interaction.customId;
        const isAdmin = interaction.member?.permissions.has(
          PermissionFlagsBits.Administrator,
        );

        if (id === "manage_auto_roles") {
          if (!isAdmin) {
            return interaction.reply({
              content: "❌ Only admins can use settings.",
              ephemeral: true,
            });
          }

          let settings = await Settings.findOne({
            guildId: interaction.guild.id,
          });
          if (!settings)
            settings = await Settings.create({ guildId: interaction.guild.id });

          const embed = autoRolesEmbed(settings, interaction.guild);
          const components = autoRolesComponents(settings, interaction.guild);
          return interaction.update({
            embeds: [embed],
            components,
            content: null,
          });
        }

        if (id === "auto_roles_back") {
          if (!isAdmin) {
            return interaction.reply({
              content: "❌ Only admins can use settings.",
              ephemeral: true,
            });
          }

          let settings = await Settings.findOne({
            guildId: interaction.guild.id,
          });
          if (!settings)
            settings = await Settings.create({ guildId: interaction.guild.id });
          return updateSettingsPanel(interaction, settings);
        }

        if (id === "auto_roles_clear") {
          if (!isAdmin) {
            return interaction.reply({
              content: "❌ Only admins can use settings.",
              ephemeral: true,
            });
          }

          let settings = await Settings.findOne({
            guildId: interaction.guild.id,
          });
          if (!settings)
            settings = await Settings.create({ guildId: interaction.guild.id });

          const hadRoles = settings.autoRoles?.length;
          settings.autoRoles = [];
          await settings.save();

          const embed = autoRolesEmbed(settings, interaction.guild);
          const components = autoRolesComponents(settings, interaction.guild);
          return interaction.update({
            embeds: [embed],
            components,
            content: hadRoles
              ? "🧹 Cleared all auto-assigned roles."
              : "No auto-roles were configured.",
          });
        }

        // Verified Roles Handlers (same pattern)
        if (id === "manage_verified_roles") {
          if (!isAdmin) {
            return interaction.reply({
              content: "❌ Only admins can use settings.",
              ephemeral: true,
            });
          }

          let settings = await Settings.findOne({
            guildId: interaction.guild.id,
          });
          if (!settings)
            settings = await Settings.create({ guildId: interaction.guild.id });

          const embed = verifiedRolesEmbed(settings, interaction.guild);
          const components = verifiedRolesComponents(
            settings,
            interaction.guild,
          );
          return interaction.update({
            embeds: [embed],
            components,
            content: null,
          });
        }

        if (id === "verified_roles_back") {
          if (!isAdmin) {
            return interaction.reply({
              content: "❌ Only admins can use settings.",
              ephemeral: true,
            });
          }

          let settings = await Settings.findOne({
            guildId: interaction.guild.id,
          });
          if (!settings)
            settings = await Settings.create({ guildId: interaction.guild.id });
          return updateSettingsPanel(interaction, settings);
        }

        if (id === "verified_roles_clear") {
          if (!isAdmin) {
            return interaction.reply({
              content: "❌ Only admins can use settings.",
              ephemeral: true,
            });
          }

          let settings = await Settings.findOne({
            guildId: interaction.guild.id,
          });
          if (!settings)
            settings = await Settings.create({ guildId: interaction.guild.id });

          const hadRoles = settings.verifiedRoles?.length;
          const hadUnverified = settings.unverifiedRole;
          settings.verifiedRoles = [];
          settings.unverifiedRole = null;
          await settings.save();

          const embed = verifiedRolesEmbed(settings, interaction.guild);
          const components = verifiedRolesComponents(
            settings,
            interaction.guild,
          );
          return interaction.update({
            embeds: [embed],
            components,
            content:
              hadRoles || hadUnverified
                ? "🧹 Cleared all verified role configuration."
                : "No verified roles were configured.",
          });
        }

        // Sync Category Confirmation Buttons
        if (id === "sync_all_confirm") {
          if (
            !interaction.member?.permissions.has(
              PermissionFlagsBits.ManageChannels,
            )
          ) {
            return interaction.reply({
              content: "❌ You need Manage Channels permission.",
              ephemeral: true,
            });
          }

          await interaction.deferUpdate();

          const categories = interaction.guild.channels.cache.filter(
            (ch) => ch.type === ChannelType.GuildCategory,
          );

          let totalSynced = 0;
          let totalFailed = 0;
          const results = [];

          for (const [, category] of categories) {
            const channels = interaction.guild.channels.cache.filter(
              (ch) => ch.parentId === category.id,
            );

            if (channels.size === 0) continue;

            let synced = 0;
            let failed = 0;

            for (const [, channel] of channels) {
              try {
                await channel.lockPermissions();
                synced++;
              } catch {
                failed++;
              }
            }

            totalSynced += synced;
            totalFailed += failed;
            results.push(`${category.name}: ${synced}/${channels.size}`);
          }

          return interaction.editReply({
            content: `✅ **Synced ${totalSynced} channels across ${categories.size} categories**\n\n${results.slice(0, 10).join("\n")}${results.length > 10 ? `\n*...and ${results.length - 10} more*` : ""}${totalFailed > 0 ? `\n\n❌ ${totalFailed} channels failed` : ""}`,
            components: [],
          });
        }

        if (id === "sync_all_cancel") {
          return interaction.update({
            content: "❌ Cancelled. No channels were modified.",
            components: [],
          });
        }

        if (interaction.isRoleSelectMenu?.() && id === "auto_roles_add") {
          if (!isAdmin) {
            return interaction.reply({
              content: "❌ Only admins can manage auto-roles.",
              ephemeral: true,
            });
          }

          let settings = await Settings.findOne({
            guildId: interaction.guild.id,
          });
          if (!settings)
            settings = await Settings.create({ guildId: interaction.guild.id });

          const guild = interaction.guild;
          const me =
            guild.members.me ||
            (await guild.members.fetch(client.user.id).catch(() => null));
          if (!me) {
            return interaction.reply({
              content:
                "⚠️ I couldn't verify my permissions. Try again shortly.",
              ephemeral: true,
            });
          }

          if (!me.permissions.has(PermissionFlagsBits.ManageRoles)) {
            return interaction.reply({
              content:
                "❌ I need the **Manage Roles** permission to assign roles.",
              ephemeral: true,
            });
          }

          settings.autoRoles ||= [];
          const existing = new Set(settings.autoRoles.map(String));
          const added = [];
          const skipped = [];

          for (const roleId of interaction.values || []) {
            if (existing.has(roleId)) {
              skipped.push(`• Role already configured (<@&${roleId}>)`);
              continue;
            }
            const role = guild.roles.cache.get(roleId);
            if (!role) {
              skipped.push(`• Role missing or deleted (ID: ${roleId})`);
              continue;
            }
            if (role.managed) {
              skipped.push(`• Cannot assign managed role (${role.name})`);
              continue;
            }
            if (me.roles.highest.comparePositionTo(role) <= 0) {
              skipped.push(
                `• ${role.name} is above my highest role; move my role higher and try again.`,
              );
              continue;
            }

            existing.add(roleId);
            added.push(roleId);
          }

          settings.autoRoles = [...existing];
          if (added.length) {
            await settings.save();
          }

          const embed = autoRolesEmbed(settings, guild);
          const components = autoRolesComponents(settings, guild);
          const summary = [];
          if (added.length) {
            summary.push(
              `✅ Added ${added
                .map((id) => `<@&${id}>`)
                .join(",")} to auto-assign.`,
            );
          }
          if (skipped.length) {
            summary.push(skipped.join("\n"));
          }

          return interaction.update({
            embeds: [embed],
            components,
            content: summary.join("\n") || null,
          });
        }

        if (interaction.isStringSelectMenu?.() && id === "auto_roles_remove") {
          if (!isAdmin) {
            return interaction.reply({
              content: "❌ Only admins can manage auto-roles.",
              ephemeral: true,
            });
          }

          let settings = await Settings.findOne({
            guildId: interaction.guild.id,
          });
          if (!settings)
            settings = await Settings.create({ guildId: interaction.guild.id });

          const before = settings.autoRoles?.length || 0;
          const toRemove = new Set(interaction.values || []);
          settings.autoRoles = (settings.autoRoles || []).filter(
            (roleId) => !toRemove.has(roleId),
          );

          await settings.save();

          const removed = before - (settings.autoRoles?.length || 0);
          const embed = autoRolesEmbed(settings, interaction.guild);
          const components = autoRolesComponents(settings, interaction.guild);
          return interaction.update({
            embeds: [embed],
            components,
            content: removed
              ? `🗑️ Removed ${removed} role(s) from auto-assign.`
              : "⚠️ Those roles were not configured.",
          });
        }

        // Verified Roles Add/Remove (same pattern)
        if (interaction.isRoleSelectMenu?.() && id === "verified_roles_add") {
          if (!isAdmin) {
            return interaction.reply({
              content: "❌ Only admins can manage verified roles.",
              ephemeral: true,
            });
          }

          let settings = await Settings.findOne({
            guildId: interaction.guild.id,
          });
          if (!settings)
            settings = await Settings.create({ guildId: interaction.guild.id });

          const guild = interaction.guild;
          const me = await guild.members.fetchMe();
          const existing = new Set(settings.verifiedRoles || []);
          const added = [];
          const skipped = [];

          for (const roleId of interaction.values || []) {
            if (existing.has(roleId)) {
              skipped.push(`• Role already configured (<@&${roleId}>)`);
              continue;
            }
            const role = guild.roles.cache.get(roleId);
            if (!role) {
              skipped.push(`• Role missing or deleted (ID: ${roleId})`);
              continue;
            }
            if (role.managed) {
              skipped.push(`• Cannot assign managed role (${role.name})`);
              continue;
            }
            if (me.roles.highest.comparePositionTo(role) <= 0) {
              skipped.push(
                `• ${role.name} is above my highest role; move my role higher and try again.`,
              );
              continue;
            }

            existing.add(roleId);
            added.push(roleId);
          }

          settings.verifiedRoles = [...existing];
          if (added.length) {
            await settings.save();
          }

          const embed = verifiedRolesEmbed(settings, guild);
          const components = verifiedRolesComponents(settings, guild);
          const summary = [];
          if (added.length) {
            summary.push(
              `✅ Added ${added
                .map((id) => `<@&${id}>`)
                .join(",")} to verified roles.`,
            );
          }
          if (skipped.length) {
            summary.push(`⚠️ Skipped:\n${skipped.join("\n")}`);
          }

          return interaction.update({
            embeds: [embed],
            components,
            content: summary.join("\n\n") || "No changes.",
          });
        }

        if (
          interaction.isStringSelectMenu?.() &&
          id === "verified_roles_remove"
        ) {
          if (!isAdmin) {
            return interaction.reply({
              content: "❌ Only admins can manage verified roles.",
              ephemeral: true,
            });
          }

          let settings = await Settings.findOne({
            guildId: interaction.guild.id,
          });
          if (!settings)
            settings = await Settings.create({ guildId: interaction.guild.id });

          const before = settings.verifiedRoles?.length || 0;
          const toRemove = new Set(interaction.values || []);
          settings.verifiedRoles = (settings.verifiedRoles || []).filter(
            (roleId) => !toRemove.has(roleId),
          );

          await settings.save();

          const removed = before - (settings.verifiedRoles?.length || 0);
          const embed = verifiedRolesEmbed(settings, interaction.guild);
          const components = verifiedRolesComponents(
            settings,
            interaction.guild,
          );
          return interaction.update({
            embeds: [embed],
            components,
            content: removed
              ? `🗑️ Removed ${removed} role(s) from verified roles.`
              : "⚠️ Those roles were not configured.",
          });
        }

        // Set unverified role handler
        if (interaction.isRoleSelectMenu?.() && id === "unverified_role_set") {
          if (!isAdmin) {
            return interaction.reply({
              content: "❌ Only admins can manage verified roles.",
              ephemeral: true,
            });
          }

          let settings = await Settings.findOne({
            guildId: interaction.guild.id,
          });
          if (!settings)
            settings = await Settings.create({ guildId: interaction.guild.id });

          const selectedRole = interaction.values?.[0] || null;
          settings.unverifiedRole = selectedRole;
          await settings.save();

          const embed = verifiedRolesEmbed(settings, interaction.guild);
          const components = verifiedRolesComponents(
            settings,
            interaction.guild,
          );
          return interaction.update({
            embeds: [embed],
            components,
            content: selectedRole
              ? `✅ Set <@&${selectedRole}> to be removed on verification.`
              : "🗑️ Cleared unverified role.",
          });
        }

        // --- your original settings controls ---
        const settingsControlIds = [
          "toggle_logging",
          "toggle_welcome",
          "set_logChannel",
          "set_welcomeChannel",
          "edit_welcome_message",
        ];

        if (settingsControlIds.includes(id)) {
          if (
            !interaction.member?.permissions.has(
              PermissionFlagsBits.Administrator,
            )
          ) {
            return interaction.reply({
              content: "❌ Only admins can use settings.",
              ephemeral: true,
            });
          }
          let settings = await Settings.findOne({
            guildId: interaction.guild.id,
          });
          if (!settings)
            settings = await Settings.create({ guildId: interaction.guild.id });

          if (interaction.isButton()) {
            if (id === "toggle_logging") {
              settings.loggingEnabled = !settings.loggingEnabled;
              await settings.save();
              return updateSettingsPanel(interaction, settings);
            }

            if (id === "toggle_welcome") {
              settings.welcomeEnabled = !settings.welcomeEnabled;
              await settings.save();
              return updateSettingsPanel(interaction, settings);
            }

            if (id === "edit_welcome_message") {
              const templateSource =
                settings.welcomeMessage ?? DEFAULT_WELCOME_TEMPLATE;

              const modal = new ModalBuilder()
                .setCustomId("welcome_message_modal")
                .setTitle("Edit Welcome Message");

              const input = new TextInputBuilder()
                .setCustomId("welcome_message_input")
                .setLabel("Template")
                .setStyle(TextInputStyle.Paragraph)
                .setRequired(false)
                .setPlaceholder(
                  "Use {member}, {server}, {membercount} placeholders.",
                )
                .setMaxLength(2000)
                .setValue(templateSource.slice(0, 2000));

              modal.addComponents(new ActionRowBuilder().addComponents(input));

              return interaction.showModal(modal);
            }
          }

          if (interaction.isChannelSelectMenu()) {
            if (id === "set_logChannel") {
              settings.logChannel = interaction.values[0];
              await settings.save();
              return updateSettingsPanel(interaction, settings);
            }

            if (id === "set_welcomeChannel") {
              settings.welcomeChannel = interaction.values[0];
              await settings.save();
              return updateSettingsPanel(interaction, settings);
            }
          }
        }
      }

      if (
        interaction.isModalSubmit() &&
        interaction.customId === "welcome_message_modal"
      ) {
        if (
          !interaction.member?.permissions.has(
            PermissionFlagsBits.Administrator,
          )
        ) {
          return interaction.reply({
            content: "❌ Only admins can update the welcome template.",
            ephemeral: true,
          });
        }

        let settings = await Settings.findOne({
          guildId: interaction.guild.id,
        });
        if (!settings)
          settings = await Settings.create({ guildId: interaction.guild.id });

        const rawTemplate = interaction.fields
          .getTextInputValue("welcome_message_input")
          ?.trim();

        settings.welcomeMessage = rawTemplate ? rawTemplate : null;
        await settings.save();

        const freshSettings = await Settings.findOne({
          guildId: interaction.guild.id,
        }).lean();

        const embed = mainPanelEmbed(freshSettings);
        const components = mainPanelComponents(freshSettings);

        return interaction.reply({
          content: rawTemplate
            ? "✅ Updated custom welcome template."
            : "✅ Cleared custom template; using the default message.",
          embeds: [embed],
          components,
          ephemeral: true,
        });
      }
      // =========================
      // SLASH COMMANDS (existing)
      // =========================
      if (interaction.isChatInputCommand()) {
        const command = client.commands.get(interaction.commandName);
        if (!command) return;
        logCommand(
          interaction.user,
          interaction.commandName,
          interaction.options?._hoistedOptions?.map((o) => o.value) || [],
        );
        return await command.execute(interaction, client);
      }
    } catch (err) {
      console.error("❌ Interaction Error:", err);
      try {
        if (interaction.replied || interaction.deferred) {
          await interaction.followUp({
            content: "⚠️ An error occurred.",
            ephemeral: true,
          });
        } else {
          await interaction.reply({
            content: "⚠️ An error occurred.",
            ephemeral: true,
          });
        }
      } catch {}
    }
  },
};
// Settings Panel UI refresher
// ------------------------------
async function updateSettingsPanel(interaction, settings) {
  const embed = mainPanelEmbed(settings);
  const components = mainPanelComponents(settings);

  try {
    if (interaction.replied || interaction.deferred) {
      await interaction.editReply({ embeds: [embed], components });
    } else {
      await interaction.update({ embeds: [embed], components });
    }
  } catch {}
}
