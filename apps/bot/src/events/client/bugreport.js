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

const { EmbedBuilder, Events, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');

module.exports = {
    name: Events.InteractionCreate,
    async execute(interaction, client) {
        if (!interaction.guild) return;

        // ✅ Handle Modal Submission (Bug Report)
        if (interaction.isModalSubmit() && interaction.customId === 'bugreport') {
            const command = interaction.fields.getTextInputValue('type');
            const description = interaction.fields.getTextInputValue('description');

            const id = interaction.user.id;
            const member = interaction.member;
            const server = interaction.guild;

            const channel = client.channels.cache.get('1269096411530788987'); // Bug report channel

            const embed = new EmbedBuilder()
                .setColor("Blurple")
                .setTitle(`📬 New Bug Report!`)
                .addFields({ name: "Reporting Member", value: `\`${member.user.username} (${id})\`` })
                .addFields({ name: "Reporting Guild", value: `\`${server.name} (${server.id})\`` })
                .addFields({ name: `Problematic Feature`, value: `> ${command}` })
                .addFields({ name: `Report Description`, value: `> ${description}` })
                .setTimestamp()
                .setFooter({ text: `Bug Report System` });

            const button = new ActionRowBuilder()
                .addComponents(
                    new ButtonBuilder()
                        .setCustomId(`bugSolved-${interaction.id}-${id}`) // Unique ID per report
                        .setStyle(ButtonStyle.Danger)
                        .setLabel(`🛠️ Mark as solved`)
                );

            const reportMessage = await channel.send({ embeds: [embed], components: [button] }).catch(err => {});

            await interaction.reply({
                content: `🌎 Your report has been recorded. Our developers will look into this issue and reach out with any further questions.`,
                ephemeral: true
            });
        }

        // ✅ Handle "Mark as Solved" Button Click
        if (interaction.isButton() && interaction.customId.startsWith("bugSolved-")) {
            const parts = interaction.customId.split("-");
            const reportId = parts[1]; // Unique interaction ID
            const reporterId = parts[2]; // Bug reporter's Discord ID

            try {
                // Delete the bug report message
                await interaction.message.delete();

                // Notify the reporter via DM
                const reporter = await client.users.fetch(reporterId);
                await reporter.send(`🌎 The bug you reported has been marked as solved! ✅`).catch(() => {});

                // Confirm action in ephemeral reply
                await interaction.reply({
                    content: `✅ The bug report has been removed and the reporter has been notified.`,
                    ephemeral: true
                });
            } catch (error) {
                console.error("Error deleting bug report:", error);
                await interaction.reply({
                    content: `⚠️ Failed to delete the bug report. Please check permissions.`,
                    ephemeral: true
                }).catch(() => {});
            }
        }
    }
};
