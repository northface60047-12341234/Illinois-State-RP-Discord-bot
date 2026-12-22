const {
  ContainerBuilder,
  TextDisplayBuilder,
  MessageFlags,
} = require('discord.js');
const Ticket = require('../models/ticketSchema');
const { buildTicketClosedContainer, STAR_EMOJI } = require('../utils/ticketCloseDM');

// Channel where rating submissions get logged - change this to your own.
const RATING_LOG_CHANNEL_ID = '1540526043331436604';

module.exports = {
  customID: 'rateTicket',

  // args come from the customId `rateTicket_<rating>_<ticketId>`
  // (see index.js's InteractionHandler - it splits on "_" and passes
  // everything after the base name as `args`).
  async execute(interaction, client, args) {
    const [ratingRaw, ticketId] = args;
    const rating = parseInt(ratingRaw, 10);

    if (!ticketId || !Number.isInteger(rating) || rating < 1 || rating > 5) {
      return interaction.reply({
        content: 'This rating button is invalid.',
        ephemeral: true,
      });
    }

    const ticket = await Ticket.findOne({ ticketId });
    if (!ticket) {
      return interaction.reply({
        content: 'This ticket could not be found - it may have been removed.',
        ephemeral: true,
      });
    }

    if (ticket.rating) {
      return interaction.reply({
        content: `You already rated this ticket ${STAR_EMOJI ? `<:${STAR_EMOJI.name}:${STAR_EMOJI.id}>` : ''}${ticket.rating}/5 - thanks again!`,
        ephemeral: true,
      });
    }

    const ratedAt = new Date();
    await Ticket.findOneAndUpdate({ ticketId }, { rating, ratedAt });

    // Re-render the DM with the buttons disabled and the picked one highlighted.
    const updatedContainer = buildTicketClosedContainer({
      ticket,
      closerId: ticket.closedBy,
      guildName: ticket.guildName || 'the server',
      closedAt: ticket.closedAt || ticket.createdAt,
      rating,
    });

    await interaction.update({
      flags: MessageFlags.IsComponentsV2,
      components: [updatedContainer],
    }).catch(() => {});

    // Log the rating for staff.
    try {
      const logChannel = await client.channels.fetch(RATING_LOG_CHANNEL_ID).catch(() => null);
      if (!logChannel) return;

      const starTag = `<:${STAR_EMOJI.name}:${STAR_EMOJI.id}>`;

      const logText = new TextDisplayBuilder().setContent(
        `**New Ticket Rating**\n` +
        `**Ticket ID:** ${ticket.ticketId}\n` +
        `**Rated By:** <@${interaction.user.id}>\n` +
        `**Closed By:** <@${ticket.closedBy}>\n` +
        `**Rating:** ${starTag.repeat(rating)} (${rating}/5)`
      );

      const logContainer = new ContainerBuilder()
        .addTextDisplayComponents(logText);

      await logChannel.send({
        flags: MessageFlags.IsComponentsV2,
        components: [logContainer],
      });
    } catch (err) {
      console.error('Failed to log ticket rating:', err);
    }
  },
};