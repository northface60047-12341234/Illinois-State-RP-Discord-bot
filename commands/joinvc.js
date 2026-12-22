const { SlashCommandBuilder, ChannelType, PermissionFlagsBits, MessageFlags } = require('discord.js');
const { joinVoiceChannel, entersState, VoiceConnectionStatus } = require('@discordjs/voice');
const { ensureAccess } = require('../utils/botControlConfig');

const watched = new WeakSet();

// If Discord drops the connection, give it a few seconds to reconnect on its
// own (e.g. the bot got moved). If it doesn't, clean up so the bot isn't stuck.
function watchConnection(connection) {
    if (watched.has(connection)) return;
    watched.add(connection);

    connection.on(VoiceConnectionStatus.Disconnected, async () => {
        try {
            await Promise.race([
                entersState(connection, VoiceConnectionStatus.Signalling, 5_000),
                entersState(connection, VoiceConnectionStatus.Connecting, 5_000),
            ]);
        } catch {
            if (connection.state.status !== VoiceConnectionStatus.Destroyed) connection.destroy();
        }
    });
}

module.exports = {
    data: new SlashCommandBuilder()
        .setName('joinvc')
        .setDescription('Make the bot join a voice channel.')
        .addChannelOption(option =>
            option
                .setName('channel')
                .setDescription('The voice channel to join')
                .addChannelTypes(ChannelType.GuildVoice, ChannelType.GuildStageVoice)
                .setRequired(true)
        ),

    async execute(interaction) {
        if (!(await ensureAccess(interaction))) return;

        const channel = interaction.options.getChannel('channel');
        const permissions = channel.permissionsFor(interaction.guild.members.me);

        if (!permissions?.has([PermissionFlagsBits.ViewChannel, PermissionFlagsBits.Connect])) {
            return interaction.reply({
                content: `I don't have permission to view and connect to ${channel}.`,
                flags: MessageFlags.Ephemeral,
            });
        }

        await interaction.deferReply({ flags: MessageFlags.Ephemeral });

        const connection = joinVoiceChannel({
            channelId: channel.id,
            guildId: interaction.guild.id,
            adapterCreator: interaction.guild.voiceAdapterCreator,
            selfDeaf: true,
        });

        try {
            await entersState(connection, VoiceConnectionStatus.Ready, 20_000);
        } catch (err) {
            connection.destroy();
            console.error('Failed to join voice channel:', err);
            return interaction.editReply({
                content: `I couldn't connect to ${channel}. Check the console for details.`,
            });
        }

        watchConnection(connection);
        await interaction.editReply({ content: `Joined ${channel}.` });
    },
};