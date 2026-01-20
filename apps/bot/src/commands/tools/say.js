const { SlashCommandBuilder } = require("@discordjs/builders");
const { PermissionsBitField } = require("discord.js");
const requiredRoleId = `1287083373671485573`;

module.exports = {
  data: new SlashCommandBuilder()
    .setName("say")
    .setDescription("Say something to a channel")
    .addStringOption((option) =>
      option
        .setName("input")
        .setDescription("Message to send")
        .setRequired(true)
    )
    .addChannelOption((option) =>
      option
        .setName("channel")
        .setDescription("Channel to send")
        .setRequired(true)
    ),

  async execute(interaction) {
    const requiredRole = interaction.guild.roles.cache.get(requiredRoleId);
    if (!requiredRole) {
      return await interaction.reply({
        content: "The required role does not exist in this server.",
        ephemeral: true,
      });
    }

    const memberHighestRole = interaction.member.roles.highest;

    if (memberHighestRole.position < requiredRole.position) {
      return await interaction.reply({
        content:
          "You do not have permission to use this command within this server.",
        ephemeral: true,
      });
    }

    const channel = interaction.options.getChannel("channel");
    const msg = interaction.options.getString("input");
    await channel.send(`${msg}`);
    await interaction.reply({ content: "Message sent.", ephemeral: true });
  },
};
