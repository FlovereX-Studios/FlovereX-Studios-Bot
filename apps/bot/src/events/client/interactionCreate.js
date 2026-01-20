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
} = require("discord.js");

const { logCommand } = require("../../utils/logger");
const Settings = require("../../schemas/settings");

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
      "Select which roles new members should receive automatically. Only roles below the bot's highest role can be assigned."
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
        .setMaxValues(maxAdd)
    )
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
            .addOptions(options)
        )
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
      .setDisabled(!configured.length)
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
          PermissionFlagsBits.Administrator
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
                `• ${role.name} is above my highest role; move my role higher and try again.`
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
                .join(",")} to auto-assign.`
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
            (roleId) => !toRemove.has(roleId)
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

        // --- your original settings controls ---
        const isSettingsControl = ["toggle_logging", "set_logChannel"].includes(
          id
        );

        if (isSettingsControl) {
          if (
            !interaction.member?.permissions.has(
              PermissionFlagsBits.Administrator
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
            if (id === "toggle_logging")
              settings.loggingEnabled = !settings.loggingEnabled;
            await settings.save();
            return updateSettingsPanel(interaction, settings);
          }

          if (interaction.isChannelSelectMenu() && id === "set_logChannel") {
            settings.logChannel = interaction.values[0];
            await settings.save();
            return updateSettingsPanel(interaction, settings);
          }
        }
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
          interaction.options?._hoistedOptions?.map((o) => o.value) || []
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
  const autoRolesList =
    settings.autoRoles?.length > 0
      ? settings.autoRoles.map((id) => `<@&${id}>`).join("\n")
      : "None";

  const embed = new EmbedBuilder()
    .setTitle("Bot Settings Panel")
    .setDescription("Toggle features and set channels below.")
    .addFields(
      {
        name: "Logging",
        value: `Enabled: **${
          settings.loggingEnabled ? "Yes" : "No"
        }**\nChannel: ${
          settings.logChannel ? `<#${settings.logChannel}>` : "❓"
        }`,
      },
      {
        name: "Auto-Roles",
        value: `Auto-assigned roles when users join:\n${autoRolesList}`,
      }
    );

  // Main settings toggles (1 row)
  const toggleRow = new ActionRowBuilder().addComponents(
    new ButtonBuilder()
      .setCustomId("toggle_logging")
      .setLabel(settings.loggingEnabled ? "✅ Logging" : "❌ Logging")
      .setStyle(ButtonStyle.Secondary)
  );

  // Logging channel selection (1 row)
  const logChannelSelect = new ActionRowBuilder().addComponents(
    new ChannelSelectMenuBuilder()
      .setCustomId("set_logChannel")
      .setPlaceholder("Select a logging channel…")
      .addChannelTypes(ChannelType.GuildText, ChannelType.GuildAnnouncement)
      .setMinValues(1)
      .setMaxValues(1)
  );

  // Action buttons (1 row)
  const actionRow = new ActionRowBuilder().addComponents(
    new ButtonBuilder()
      .setCustomId("manage_auto_roles")
      .setLabel("Manage Auto-Roles")
      .setStyle(ButtonStyle.Primary)
      .setEmoji("👥"),
    new ButtonBuilder()
      .setLabel("Documentation")
      .setURL(
        "https://freddys-frozen-custard-discord-b.gitbook.io/freddys-frozen-custard-discord-bot-docs/"
      )
      .setStyle(ButtonStyle.Link)
  );

  // Current settings display
  const settingsInfo = new ActionRowBuilder().addComponents(
    new ButtonBuilder()
      .setCustomId("settings_info")
      .setLabel("Current Settings")
      .setStyle(ButtonStyle.Secondary)
      .setEmoji("ℹ️")
      .setDisabled(true)
  );

  // Combine all rows, ensuring we never exceed 5
  const rows = [toggleRow, logChannelSelect, actionRow, settingsInfo];

  try {
    if (interaction.replied || interaction.deferred) {
      await interaction.editReply({ embeds: [embed], components: rows });
    } else {
      await interaction.update({ embeds: [embed], components: rows });
    }
  } catch {}
}
