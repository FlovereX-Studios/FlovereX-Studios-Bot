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

const { SlashCommandBuilder } = require("discord.js");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("reload")
    .setDescription("♻️ Reload all bot handlers (admin only)"),

  async execute(interaction, client) {
    const ownerId = process.env.BOT_OWNER_ID; // 👈 Add this to your .env

    if (interaction.user.id !== ownerId) {
      return interaction.reply({
        content: "❌ You don't have permission to use this command.",
        ephemeral: true,
      });
    }

    try {
      await client.handleEvents();
      await client.handleCommands();
      await client.handleComponents();
      await client.handleModals?.(); // if you have modal handler
      return interaction.reply("✅ All handlers reloaded successfully!");
    } catch (err) {
      console.error("Handler reload failed:", err);
      return interaction.reply({
        content: "❌ Failed to reload handlers.",
        ephemeral: true,
      });
    }
  },
};
