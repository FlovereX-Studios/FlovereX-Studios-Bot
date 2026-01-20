const { SlashCommandBuilder } = require("discord.js");

module.exports = {
  data: new SlashCommandBuilder().setName('ping').setDescription('Check latency.'),
  async execute(interaction) {
    await interaction.deferReply(); // ✅ respond fast to avoid expiry

    const msg = await interaction.fetchReply();
    const ping = msg.createdTimestamp - interaction.createdTimestamp;

    await interaction.editReply(`🏓 Pong! Latency is ${ping}ms.`);
  }
};

