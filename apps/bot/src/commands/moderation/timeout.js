const { SlashCommandBuilder, PermissionFlagsBits } = require("discord.js");
const { createModerationCase } = require("../../utils/moderationCases");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("timeout")
    .setDescription("Timeouts the member provided.")
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
    .addUserOption((option) =>
      option
        .setName("target")
        .setDescription("The member you would like to timeout.")
        .setRequired(true)
    )
    .addIntegerOption((option) =>
      option
        .setName("time")
        .setDescription("The amount of minutes to timeout a member for.")
        .setRequired(true)
    )
    .addStringOption((option) =>
      option
        .setName("reason")
        .setDescription("The reason for timingout the member provided")
    ),
  async execute(interaction) {
    if (
      !interaction.member.permissions.has(PermissionFlagsBits.Administrator)
    ) {
      return interaction.reply({
        content: "❌ Only administrators can timeout members.",
        ephemeral: true,
      });
    }

    const user = interaction.options.getUser("target");
    let reason = interaction.options.getString("reason");
    const minutes = interaction.options.getInteger("time");

    const member = await interaction.guild.members
      .fetch(user.id)
      .catch(() => null);

    if (!reason) reason = "No reason provided.";

    if (!member) {
      return interaction.reply({
        content: "⚠️ Unable to locate that member.",
        ephemeral: true,
      });
    }

    await member.timeout(minutes * 60 * 1000, reason).catch(() => void 0);

    await interaction.reply({
      content: `Timed out ${user.tag} successfully!`,
    });

    await createModerationCase(interaction, "TIMEOUT", {
      reason,
      targetUserId: user.id,
      targetTag: user.tag,
      metadata: { command: "timeout", durationMinutes: minutes },
    });
  },
};
