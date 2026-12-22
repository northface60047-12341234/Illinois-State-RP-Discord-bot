const { EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');

function pickWinners(entrants, count) {
    const pool = [...entrants];
    const winners = [];
    const winnerCount = Math.min(count, pool.length);

    for (let i = 0; i < winnerCount; i++) {
        const index = Math.floor(Math.random() * pool.length);
        winners.push(pool.splice(index, 1)[0]);
    }

    return winners;
}

function buildEndedEmbed(giveaway) {
    return new EmbedBuilder()
        .setColor('#242429')
        .setTitle(`🎉 ${giveaway.prize}`)
        .setDescription(
            `Giveaway ID: ${giveaway.giveawayId}\n` +
            `**Status:** Ended\n\n` +
            `**Ended:** <t:${Math.floor(Date.now() / 1000)}:f>\n` +
            `**Entries:** ${giveaway.entrants.length}\n` +
            `**Winners:** ${giveaway.winners.length ? giveaway.winners.map(id => `<@${id}>`).join(', ') : 'No valid entries'}\n` +
            `**Hosted by:** <@${giveaway.hostedBy}>`
        );
}

async function endGiveaway(client, giveaway) {
    giveaway.winners = pickWinners(giveaway.entrants, giveaway.winnerCount);
    giveaway.ended = true;
    await giveaway.save();

    const channel = await client.channels.fetch(giveaway.channelId).catch(() => null);
    if (!channel) return giveaway;

    const message = await channel.messages.fetch(giveaway.messageId).catch(() => null);
    if (message) {
        const disabledJoinButton = new ButtonBuilder()
            .setCustomId(`giveawayJoin_${giveaway.giveawayId}`)
            .setLabel('Giveaway Ended')
            .setStyle(ButtonStyle.Secondary)
            .setDisabled(true);

        const entriesButton = new ButtonBuilder()
            .setCustomId(`giveawayEntries_${giveaway.giveawayId}`)
            .setLabel(`${giveaway.entrants.length}`)
            .setStyle(ButtonStyle.Secondary)
            .setDisabled(true);

        const row = new ActionRowBuilder().addComponents(disabledJoinButton, entriesButton);

        await message.edit({
            embeds: [buildEndedEmbed(giveaway)],
            components: [row],
        }).catch(() => {});
    }

    if (giveaway.winners.length > 0) {
        const winnerMentions = giveaway.winners.map(id => `<@${id}>`).join(', ');
        await channel.send({
            content: `Congratulations ${winnerMentions}! You won **${giveaway.prize}**!`,
        }).catch(() => {});
    } else {
        await channel.send({
            content: `The giveaway for **${giveaway.prize}** ended, but nobody entered - no winner could be picked.`,
        }).catch(() => {});
    }

    return giveaway;
}

module.exports = { pickWinners, buildEndedEmbed, endGiveaway };