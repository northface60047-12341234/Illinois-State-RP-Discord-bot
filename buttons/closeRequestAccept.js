const { AttachmentBuilder, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle, MessageFlags } = require('discord.js');
const Ticket = require('../models/ticketSchema');
const { fetchAllMessages, formatTranscript } = require('../utils/transcriptUtils');
const { buildTicketClosedContainer, transcriptFileName } = require('../utils/ticketCloseDM');

module.exports = {
    customID: 'closeRequestAccept',

    async execute(interaction, client, args) {
        const transcriptChannelId = '1507811694464995512'; // channel id
        const requiredRoleId = '1476763202875428985'; // role id, only staff can accept/deny
        const requesterId = args[0];

        if (!interaction.member.roles.cache.has(requiredRoleId)) {
            return interaction.reply({
                content: 'You do not have permission to accept close requests.',
                flags: 64,
            });
        }

        // Pull the original reason back out of the close-request embed
        // ("**Reason:** <reason>") so we can reuse it as the close reason.
        const existingEmbed = interaction.message.embeds[0];
        const reasonMatch = existingEmbed?.description?.match(/\*\*Reason:\*\*\s*([\s\S]*?)\n\nDo you want/);
        const closeReason = reasonMatch ? reasonMatch[1].trim() : 'No reason provided.';

        const disabledRow = new ActionRowBuilder().addComponents(
            new ButtonBuilder().setCustomId(`closeRequestAccept_${requesterId}`).setLabel('Accept').setStyle(ButtonStyle.Success).setDisabled(true),
            new ButtonBuilder().setCustomId(`closeRequestDeny_${requesterId}`).setLabel('Deny').setStyle(ButtonStyle.Danger).setDisabled(true)
        );

        await interaction.update({ components: [disabledRow] });

        await interaction.followUp({
            content: `${interaction.user} accepted the close request. Closing this ticket...`,
        });

        const channel = interaction.channel;

        try {
            const closedAt = new Date();

            const ticket = await Ticket.findOneAndUpdate(
                { channelId: channel.id },
                {
                    status: 'closed',
                    closedBy: interaction.user.id,
                    closeReason,
                    closedAt,
                    guildName: interaction.guild?.name || 'the server',
                },
                { new: true }
            );

            if (!ticket) {
                return interaction.followUp({
                    content: 'Ticket not found in the database - could not auto-close.',
                    flags: 64,
                });
            }

            const messages = await fetchAllMessages(channel);
            const transcriptText = formatTranscript(messages);

            const transcriptFile = new AttachmentBuilder(
                Buffer.from(transcriptText, 'utf-8'),
                { name: transcriptFileName(ticket) }
            );

            const logEmbed = new EmbedBuilder()
                .setTitle('Ticket Closed')
                .setColor('#242429')
                .addFields(
                    { name: 'Closed By', value: `<@${interaction.user.id}>`, inline: true },
                    { name: 'Reason', value: closeReason, inline: true },
                )
                .setFooter({
                    text: `User ID: ${ticket.userId} | Ticket ID: ${ticket.ticketId}`,
                })
                .setTimestamp();

            const logChannel = await interaction.client.channels.fetch(transcriptChannelId).catch(() => null);
            if (logChannel) {
                await logChannel.send({
                    embeds: [logEmbed],
                    files: [transcriptFile],
                });
            }

            const user = await interaction.client.users.fetch(ticket.userId).catch(() => null);
            if (user) {
                const dmContainer = buildTicketClosedContainer({
                    ticket,
                    closerId: interaction.user.id,
                    guildName: ticket.guildName,
                    closedAt,
                    rating: null,
                });

                // Attachments are scoped per-message, so the transcript sent to the
                // staff log channel above can't be reused here - make a fresh copy.
                const dmTranscriptFile = new AttachmentBuilder(
                    Buffer.from(transcriptText, 'utf-8'),
                    { name: transcriptFileName(ticket) }
                );

                await user.send({
                    flags: MessageFlags.IsComponentsV2,
                    components: [dmContainer],
                    files: [dmTranscriptFile],
                }).catch(() => {});
            }

            setTimeout(() => channel.delete().catch(() => {}), 3000);
        } catch (err) {
            console.error('Error closing ticket via close request:', err);
            await interaction.followUp({
                content: 'Failed to close the ticket.',
                flags: 64,
            });
        }
    }
};
