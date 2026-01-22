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

const { SlashCommandBuilder} = require(`@discordjs/builders`)
const { EmbedBuilder, PermissionsBitField, ButtonBuilder, ActionRowBuilder, ButtonStyle, ActionRow } = require('discord.js');

module.exports = {
    data : new SlashCommandBuilder()
    .setName('purge')
    .setDescription(`This pruges channel messages.`)
    .addIntegerOption(option => option.setName('amount').setDescription(`The amount of messages to delete.`).setMinValue(1).setMaxValue(100).setRequired(true)),
    async execute (interaction) {

        if (!interaction.member.permissions.has(PermissionsBitField.Flags.ManageMessages)) return interaction.reply({ content: "You don't have permission to purge messages", ephemeral: true});
        
        let number = interaction.options.getInteger(`amount`);

        const embed = new EmbedBuilder()
        .setColor("Blue")
        .setDescription(`:white_check_mark: Deleted ${number} messages`)

        await interaction.channel.bulkDelete(number)

        const button = new ActionRowBuilder()
        .addComponents(
            new ButtonBuilder()
            .setCustomId('purge')
            .setEmoji('🗑️')
            .setStyle(ButtonStyle.Primary),
        )

        const message = await interaction.reply({ embeds: [embed], components: [button] });

        const collector = message.createMessageComponentCollector();
        
        collector.on("collect", async i => {
            if (i.customId === 'purge') {
                if (!i.member.permissions.has(PermissionsBitField.Flags.ManageMessages)) return;

                interaction.deleteReply();
            } 
        })
    }
}