const { PermissionFlagsBits } = require("discord.js");
const ReactionRoleMessage = require("../../schemas/reactionRoleMessage");

module.exports = {
  name: "messageReactionAdd",
  async execute(reaction, user) {
    if (user.bot) return;

    try {
      if (reaction.partial) {
        await reaction.fetch();
      }
    } catch (err) {
      console.warn("[reaction-roles] Failed to fetch partial reaction:", err);
      return;
    }

    const message = reaction.message;
    const guild = message.guild;
    if (!guild) return;

    const doc = await ReactionRoleMessage.findOne({
      guildId: guild.id,
      messageId: message.id,
    }).lean();

    if (!doc) return;

    const emojiId = reaction.emoji.id;
    const emojiName = reaction.emoji.name;

    const entry = doc.entries.find((item) =>
      item.emojiId ? item.emojiId === emojiId : item.emojiName === emojiName,
    );

    if (!entry) return;

    const member = await guild.members.fetch(user.id).catch(() => null);
    if (!member) return;

    const role = guild.roles.cache.get(entry.roleId);
    if (!role) {
      console.warn(
        `[reaction-roles] Role ${entry.roleId} missing for message ${doc.messageId} in guild ${guild.id}.`,
      );
      return;
    }

    const me = guild.members.me ?? (await guild.members.fetchMe());
    if (!me) return;

    if (!me.permissions.has(PermissionFlagsBits.ManageRoles)) {
      console.warn(
        `[reaction-roles] Missing Manage Roles permission in guild ${guild.id}; cannot assign ${role.id}.`,
      );
      return;
    }

    if (role.managed) return;
    if (me.roles.highest.comparePositionTo(role) <= 0) {
      console.warn(
        `[reaction-roles] Role ${role.id} is above bot's highest role in guild ${guild.id}; skipping assignment.`,
      );
      return;
    }

    if (member.roles.cache.has(role.id)) return;

    await member.roles
      .add(role, `Reaction roles panel ${doc.messageId}`)
      .catch((err) => {
        console.error(
          `[reaction-roles] Failed to add role ${role.id} for ${member.id}:`,
          err,
        );
      });
  },
};
