const {
    ContainerBuilder,
    TextDisplayBuilder,
    SeparatorBuilder,
    ActionRowBuilder,
    ButtonBuilder,
    ButtonStyle,
} = require('discord.js');

// Builds the honeypot panel. Used when the panel is first posted and again
// every time the trip counter is refreshed, so both look identical.
function buildHoneypotContainer({ trips, guildName }) {
    const titleText = new TextDisplayBuilder().setContent(
        '# <:ILSRP_Warning:1559279873347031090> Honeypot\n-# Do not send messages in this channel.'
    );

    const bodyText = new TextDisplayBuilder().setContent(
        "Any message sent here trips this server's raid and bot protection. Any user sending messages here will get banned.\n\n" +
        'This channel is here for that detection and nothing else.'
    );

    const tripsButton = new ButtonBuilder()
        .setCustomId('honeypot_trips')
        .setLabel(`Trips: ${trips}`)
        .setStyle(ButtonStyle.Secondary)
        .setDisabled(true);

    const guildButton = new ButtonBuilder()
        .setCustomId('honeypot_guild')
        .setLabel(`Protecting ${guildName}`.slice(0, 80))
        .setEmoji('<:ILSRP_Pin:1559285629580214302>')
        .setStyle(ButtonStyle.Secondary)
        .setDisabled(true);

    return new ContainerBuilder()
        .addTextDisplayComponents(titleText)
        .addSeparatorComponents(new SeparatorBuilder())
        .addTextDisplayComponents(bodyText)
        .addSeparatorComponents(new SeparatorBuilder())
        .addActionRowComponents(new ActionRowBuilder().addComponents(tripsButton, guildButton));
}

module.exports = { buildHoneypotContainer };