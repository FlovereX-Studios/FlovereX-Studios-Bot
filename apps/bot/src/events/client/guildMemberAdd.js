const { PermissionFlagsBits } = require("discord.js");
const Settings = require("../../schemas/settings");

module.exports = {
  name: "guildMemberAdd",
  async execute(member, client) {
    try {
      const guild = member.guild;
      if (!guild) return;

      const settings = await Settings.findOne({ guildId: guild.id }).lean();
      const configuredRoles = settings?.autoRoles || [];
      if (!configuredRoles.length) return;

      const me =
        guild.members.me ||
        (client
          ? await guild.members.fetch(client.user.id).catch(() => null)
          : null);
      if (!me) return;

      if (!me.permissions.has(PermissionFlagsBits.ManageRoles)) return;

      const assignableRoles = configuredRoles.filter((roleId) => {
        const role = guild.roles.cache.get(roleId);
        if (!role) return false;
        if (role.managed) return false;
        return me.roles.highest.comparePositionTo(role) > 0;
      });

      if (!assignableRoles.length) return;

      await member.roles
        .add(assignableRoles, "Auto-role assignment for new member")
        .catch((err) => {
          console.error(
            `[auto-roles] Failed to assign roles to ${member.id} in guild ${guild.id}:`,
            err
          );
        });
    } catch (err) {
      console.error(
        `[auto-roles] Unexpected error while assigning roles to ${member.id}:`,
        err
      );
    }
  },
};
