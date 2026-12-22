const { AttachmentBuilder, EmbedBuilder, MessageFlags } = require('discord.js');
const Ticket = require('../models/ticketSchema');
const { fetchAllMessages, formatTranscript } = require('../utils/transcriptUtils');
const { buildTicketClosedContainer, transcriptFileName } = require('../utils/ticketCloseDM');

module.exports = {
  customID: 'closeTicketModal',

  async execute(interaction) {
    const transcriptChannelId = '1507811694464995512'; // staff transcript log channel id
    const requiredRoleId = '1476763126077849812'; // role id

    if (!interaction.member.roles.cache.has(requiredRoleId)) {
      return interaction.reply({
        content: 'You do not have permission to close tickets.',
        ephemeral: true,
      });
    }

    const channel = interaction.channel;
    const closer = interaction.user;

    const closeReason =
      interaction.fields.getTextInputValue('closeReason') ||
      'No reason provided.';

    await interaction.reply({
      content: 'Closing this ticket...',
      ephemeral: false,
    });

    try {
      const closedAt = new Date();

      const ticket = await Ticket.findOneAndUpdate(
        { channelId: channel.id },
        {
          status: 'closed',
          closedBy: closer.id,
          closeReason,
          closedAt,
          guildName: interaction.guild?.name || 'the server',
        },
        { new: true }
      );

      if (!ticket) {
        return interaction.editReply({
          content: 'Ticket not found in the database.',
        });
      }

      const messages = await fetchAllMessages(channel);
      const transcriptText = formatTranscript(messages);

      const transcriptFile = new AttachmentBuilder(
        Buffer.from(transcriptText, 'utf-8'),
        { name: transcriptFileName(ticket) }
      );

      // Staff-facing log embed (unrelated to the DM below).
      const logEmbed = new EmbedBuilder()
        .setTitle('Ticket Closed')
        .setColor('#242429')
        .addFields(
          { name: 'Closed By', value: `<@${closer.id}>`, inline: true },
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
          closerId: closer.id,
          guildName: ticket.guildName,
          closedAt,
          rating: null,
        });

        // Re-attach the transcript to the DM itself (Discord attachments are
        // scoped per-message, so the copy sent to the staff log channel above
        // can't be reused here) - the FileBuilder in the container references
        // it via `attachment://<filename>`.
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
      console.error('Error closing ticket:', err);
      await interaction.followUp({
        content: 'Failed to close the ticket.',
        ephemeral: true,
      });
    }
  },
};