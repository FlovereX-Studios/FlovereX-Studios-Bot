const { SlashCommandBuilder, PermissionFlagsBits } = require("discord.js");
const { createModerationCase } = require("../../utils/moderationCases");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("kick")
    .setDescription("Kicks the member provided.")
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
    .addUserOption((option) =>
      option
        .setName("target")
        .setDescription("The member you would like to kick.")
        .setRequired(true)
    )
    .addStringOption((option) =>
      option
        .setName("reason")
        .setDescription("The reason for kicking the member provided")
    ),
  async execute(interaction) {
    if (
      !interaction.member.permissions.has(PermissionFlagsBits.Administrator)
    ) {
      return interaction.reply({
        content: "❌ Only administrators can kick members.",
        ephemeral: true,
      });
    }

    const user = interaction.options.getUser("target");
    let reason = interaction.options.getString("reason");

    const member = await interaction.guild.members
      .fetch(user.id)
      .catch(() => null);

    if (!reason) reason = "No reason provided.";

    await user
      .send({
        content: `You have been kicked from: ${interaction.guild.name}\nReason: ${reason}`,
      })
      .catch(() => void 0);

    if (member) {
      await member.kick(reason).catch(() => void 0);
    }

    await interaction.reply({
      content: `Kicked ${user.tag} successfully!`,
    });

    await createModerationCase(interaction, "KICK", {
      reason,
      targetUserId: user.id,
      targetTag: user.tag,
      metadata: { command: "kick" },
    });
  },
};
