const { SlashCommandBuilder, PermissionFlagsBits } = require("discord.js");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("say")
    .setDescription("Say something to a channel")
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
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
    // Check if user has administrator permissions
    if (!interaction.member.permissions.has(PermissionFlagsBits.Administrator)) {
      return await interaction.reply({
        content:
          "❌ You need Administrator permissions to use this command.",
        ephemeral: true,
      });
    }

    const channel = interaction.options.getChannel("channel");
    const msg = interaction.options.getString("input");

    // Validate message length (Discord limit is 2000 chars)
    if (!msg || msg.length === 0 || msg.length > 2000) {
      return await interaction.reply({
        content: "❌ Message must be between 1 and 2000 characters.",
        ephemeral: true,
      });
    }

    // Validate channel is accessible
    if (!channel || !channel.isTextBased()) {
      return await interaction.reply({
        content: "❌ Invalid text channel selected.",
        ephemeral: true,
      });
    }

    try {
      await channel.send(msg);
      await interaction.reply({ content: "✅ Message sent.", ephemeral: true });
    } catch (error) {
      const logger = interaction.client?.logger || console;
      logger.error({ err: error }, "Failed to send message via say command");
      await interaction.reply({
        content: "❌ Failed to send message. Check channel permissions.",
        ephemeral: true,
      });
    }
  },
};
