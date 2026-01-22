const { SlashCommandBuilder, PermissionFlagsBits } = require("discord.js");
const Strike = require("../../schemas/StrikeSchema");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("warnings")
    .setDescription("View all warnings/strikes for a user.")
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
    .addUserOption((opt) =>
      opt.setName("user").setDescription("Target user").setRequired(true),
    ),

  async execute(interaction) {
    if (
      !interaction.member.permissions.has(PermissionFlagsBits.Administrator)
    ) {
      return interaction.reply({
        content: "❌ Only administrators can view strikes.",
        ephemeral: true,
      });
    }

    const user = interaction.options.getUser("user");
    const strikes = await Strike.find({
      guildId: interaction.guild.id,
      userId: user.id,
    }).sort({ timestamp: 1 });

    if (strikes.length === 0) {
      return interaction.reply({
        content: `${user.username} has no strikes in this server.`,
        ephemeral: true,
      });
    }

    const formatted = strikes
      .map(
        (s, i) =>
          `#${i + 1} • **${s.reason}** — <t:${Math.floor(
            s.timestamp.getTime() / 1000,
          )}:R> (by <@${s.issuedBy}>)`,
      )
      .join("\n");

    await interaction.reply({
      content: `Strikes for **${user.username}**:\n\n${formatted}`,
      ephemeral: true,
    });
  },
};
