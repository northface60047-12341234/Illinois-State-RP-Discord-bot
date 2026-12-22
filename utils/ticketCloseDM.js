const {
  ContainerBuilder,
  MediaGalleryBuilder,
  SeparatorBuilder,
  SeparatorSpacingSize,
  TextDisplayBuilder,
  FileBuilder,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
} = require('discord.js');

// Same top/bottom banners used across the rest of the bot's Components V2
// messages (see messages/ticket.js) - keep these in sync if you change one.
const BANNER_URL = 'https://cdn.discordapp.com/attachments/1477738551633514708/1533442792682946590/image.png?ex=6a8a36a3&is=6a88e523&hm=d7ae6ff874b6dea4bca2752809bd95ac4ab1347c0245bce65dd0ce367f9dbbb0';
const BOTTOM_BAR_URL = 'https://cdn.discordapp.com/attachments/1477738551633514708/1530684211076399175/Screenshot_2026-07-24_081657.png?ex=6a8ab982&is=6a896802&hm=d799b84f115df85260eb99f38668fb2d793483323c9be79c46ff9c868ba2935c';

const STAR_EMOJI = { id: '1508196035791556708', name: 'ILSRP_star' };

function transcriptFileName(ticket) {
  return `${ticket.username}-${ticket.ticketId}.txt`;
}

/**
 * Builds the "Ticket Closed" Components V2 container sent to the ticket
 * opener's DMs. Reused when the rating buttons are pressed so the message
 * can be re-rendered with the buttons disabled/highlighted.
 *
 * @param {object} opts
 * @param {import('../models/ticketSchema')} opts.ticket - the ticket document
 * @param {string} opts.closerId - user id of whoever closed the ticket
 * @param {string} opts.guildName - name of the server the ticket was from
 * @param {Date} opts.closedAt
 * @param {number|null} [opts.rating] - if set, buttons render as disabled/selected
 */
function buildTicketClosedContainer({ ticket, closerId, guildName, closedAt, rating = null }) {
  const closedTimestamp = Math.floor(new Date(closedAt).getTime() / 1000);

  const titleText = new TextDisplayBuilder().setContent('# Ticket Closed');

  const introText = new TextDisplayBuilder().setContent(
    `Your ticket at **${guildName}** has been successfully closed.`
  );

  const infoText = new TextDisplayBuilder().setContent(
    `**Ticket Information**\n` +
    `**Ticket ID:** ${ticket.ticketId}\n` +
    `**Closed By:** <@${closerId}>\n` +
    `**Closed At:** <t:${closedTimestamp}:F>`
  );

  const reasonText = new TextDisplayBuilder().setContent(
    `**Close Reason:**\n\`\`\`\n${ticket.closeReason || 'Not Provided'}\n\`\`\``
  );

  const transcriptText = new TextDisplayBuilder().setContent(
    `**Transcript**\nYou can view the full ticket transcript in the file below.`
  );

  const transcriptFile = new FileBuilder().setURL(`attachment://${transcriptFileName(ticket)}`);

  const starTag = `<:${STAR_EMOJI.name}:${STAR_EMOJI.id}>`;

  const ratingIntro = rating
    ? new TextDisplayBuilder().setContent(
        `**Thanks for rating your ticket experience!**\nYou rated this ticket ${starTag.repeat(rating)} (${rating}/5).`
      )
    : new TextDisplayBuilder().setContent(
        `**Please rate your ticket experience**\n${starTag} **1** = very bad     ${starTag} **5** = exceptional`
      );

  const ratingRow = new ActionRowBuilder().addComponents(
    [1, 2, 3, 4, 5].map((n) =>
      new ButtonBuilder()
        .setCustomId(`rateTicket_${n}_${ticket.ticketId}`)
        .setLabel(`${n}`)
        .setEmoji(STAR_EMOJI)
        .setStyle(rating === n ? ButtonStyle.Success : ButtonStyle.Secondary)
        .setDisabled(Boolean(rating))
    )
  );

  const container = new ContainerBuilder()
    .addMediaGalleryComponents(
      new MediaGalleryBuilder().addItems({ media: { url: BANNER_URL } })
    )
    .addSeparatorComponents(new SeparatorBuilder().setSpacing(SeparatorSpacingSize.Small))
    .addTextDisplayComponents(titleText)
    .addTextDisplayComponents(introText)
    .addSeparatorComponents(new SeparatorBuilder().setSpacing(SeparatorSpacingSize.Small))
    .addTextDisplayComponents(infoText)
    .addTextDisplayComponents(reasonText)
    .addSeparatorComponents(new SeparatorBuilder().setSpacing(SeparatorSpacingSize.Small))
    .addTextDisplayComponents(transcriptText)
    .addFileComponents(transcriptFile)
    .addSeparatorComponents(new SeparatorBuilder().setSpacing(SeparatorSpacingSize.Small))
    .addTextDisplayComponents(ratingIntro)
    .addActionRowComponents(ratingRow)
    .addSeparatorComponents(new SeparatorBuilder().setSpacing(SeparatorSpacingSize.Small))
    .addMediaGalleryComponents(
      new MediaGalleryBuilder().addItems({ media: { url: BOTTOM_BAR_URL } })
    );

  return container;
}

module.exports = {
  BANNER_URL,
  BOTTOM_BAR_URL,
  STAR_EMOJI,
  transcriptFileName,
  buildTicketClosedContainer,
};