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

const { PermissionFlagsBits, EmbedBuilder } = require("discord.js");
const Settings = require("../../schemas/settings");
const {
  DEFAULT_WELCOME_TEMPLATE,
  formatWelcomeMessage,
} = require("../../utils/welcome");

module.exports = {
  name: "guildMemberAdd",
  async execute(member, client) {
    try {
      const guild = member.guild;
      if (!guild) return;

      const settings = await Settings.findOne({ guildId: guild.id }).lean();
      const configuredRoles = settings?.autoRoles || [];
      const welcomeEnabled = Boolean(settings?.welcomeEnabled);
      const welcomeChannelId = settings?.welcomeChannel;
      const shouldAssignRoles = configuredRoles.length > 0;
      const shouldSendWelcome = welcomeEnabled && welcomeChannelId;

      if (!shouldAssignRoles && !shouldSendWelcome) return;

      const me =
        guild.members.me ||
        (client
          ? await guild.members.fetch(client.user.id).catch(() => null)
          : null);
      if (!me) return;

      if (shouldAssignRoles) {
        if (!me.permissions.has(PermissionFlagsBits.ManageRoles)) {
          console.warn(
            `[auto-roles] Missing Manage Roles permission in guild ${guild.id}; skipping auto-role assignment.`,
          );
        } else {
          const assignableRoles = configuredRoles.filter((roleId) => {
            const role = guild.roles.cache.get(roleId);
            if (!role) return false;
            if (role.managed) return false;
            return me.roles.highest.comparePositionTo(role) > 0;
          });

          if (assignableRoles.length) {
            await member.roles
              .add(assignableRoles, "Auto-role assignment for new member")
              .catch((err) => {
                console.error(
                  `[auto-roles] Failed to assign roles to ${member.id} in guild ${guild.id}:`,
                  err,
                );
              });
          }
        }
      }

      if (shouldSendWelcome) {
        const channel =
          guild.channels.cache.get(welcomeChannelId) ||
          (await guild.channels.fetch(welcomeChannelId).catch(() => null));

        if (!channel || !channel.isTextBased()) {
          console.warn(
            `[welcome] Configured channel ${welcomeChannelId} missing or not text-based in guild ${guild.id}`,
          );
          return;
        }

        const channelPermissions = channel.permissionsFor(me);
        if (
          !channelPermissions?.has(PermissionFlagsBits.ViewChannel) ||
          !channelPermissions.has(PermissionFlagsBits.SendMessages) ||
          !channelPermissions.has(PermissionFlagsBits.EmbedLinks)
        ) {
          console.warn(
            `[welcome] Missing permissions to send embeds in channel ${channel.id} for guild ${guild.id}`,
          );
          return;
        }

        const template = settings?.welcomeMessage || DEFAULT_WELCOME_TEMPLATE;
        const description = formatWelcomeMessage(template, member, guild);

        const embed = new EmbedBuilder()
          .setTitle(`Welcome to ${guild.name}!`)
          .setDescription(description)
          .setColor(0x5865f2)
          .setThumbnail(member.user.displayAvatarURL({ size: 256 }))
          .addFields(
            {
              name: "Joined",
              value: `<t:${Math.floor(Date.now() / 1000)}:R>`,
              inline: true,
            },
            {
              name: "Member #",
              value: guild.memberCount.toLocaleString(),
              inline: true,
            },
          )
          .setFooter({ text: `ID: ${member.id}` })
          .setTimestamp();

        await channel
          .send({
            content: `<@${member.id}>`,
            embeds: [embed],
            allowedMentions: { users: [member.id] },
          })
          .catch((err) => {
            console.error(
              `[welcome] Failed to send welcome message for ${member.id} in guild ${guild.id}:`,
              err,
            );
          });
      }
    } catch (err) {
      console.error(
        `[auto-roles] Unexpected error while assigning roles to ${member.id}:`,
        err,
      );
    }
  },
};
