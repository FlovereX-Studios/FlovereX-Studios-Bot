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

const { SlashCommandBuilder, ActivityType } = require('discord.js');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('shutdown')
        .setDescription('Shutdown the bot (developers only)')
        .addStringOption(option => option.setName('message').setDescription('The message to send to the server owners').setRequired(true)),
    async execute(interaction, client) {
        
        const { options } = interaction;
        const message = options.getString('message');
        
        const userId = '579682915231727616'; // Replace with your actual user ID
        const guilds = await client.guilds.fetch();

        if (interaction.user.id !== userId) {
            return interaction.reply({ content: 'You do not have permission to use this command.', ephemeral: true });
        }

        var owners = [];
        for (const guild of guilds.values()) {
            var guildInfo = await client.guilds.fetch(guild.id);
            owners.push(guildInfo.ownerId);
        }

        owners = [...new Set(owners)];

        for (const owner of owners) {
            var user = await client.users.fetch(owner);
            await user.send(`⚠️${message}⚠️`).catch(err => {});
        }

        await interaction.reply({ content: `SHUTTING DOWN...`, ephemeral: true });

        let countdown = 30;

        const countdownInterval = setInterval(async () => {
            if (countdown > 2) {
                console.log(`Setting status to: Shutting down in ${countdown}...`);
                await client.user.setPresence({
                    activities: [{ name: `Shutting down in ${countdown}...`, type: ActivityType.Custom }],
                    status: 'online'
                });
                countdown--;
            } else if (countdown > 0 && countdown <= 2) {
                console.log('Setting status to: Offline');
                await client.user.setPresence({
                    activities: [{ name: 'Offline', type: ActivityType.Custom }],
                    status: 'invisible'
                });
                countdown--;
            } else {
                clearInterval(countdownInterval);
                // Gracefully shutdown the bot
                console.log('Shutting down now.');
                client.destroy();
                process.exit(0);
            }
        }, 1000);
    }
};
