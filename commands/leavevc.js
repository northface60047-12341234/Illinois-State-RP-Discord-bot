const { SlashCommandBuilder, MessageFlags } = require('discord.js');
const { getVoiceConnection } = require('@discordjs/voice');
const { ensureAccess } = require('../utils/botControlConfig');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('leavevc')
        .setDescription('Make the bot leave a voice channel.'),

    async execute(interaction) {
        if (!(await ensureAccess(interaction))) return;

        const connection = getVoiceConnection(interaction.guild.id);
        if (!connection) {
            return interaction.reply({
                content: "I'm not in a voice channel right now.",
                flags: MessageFlags.Ephemeral,
            });
        }

        const channelId = connection.joinConfig.channelId;
        connection.destroy();

        await interaction.reply({
            content: `Left <#${channelId}>.`,
            flags: MessageFlags.Ephemeral,
        });
    },
};