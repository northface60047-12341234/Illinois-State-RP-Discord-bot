const { MessageFlags } = require('discord.js');
const Honeypot = require('../models/Honeypot');
const { buildHoneypotContainer } = require('../utils/honeypotCard');
const { HONEYPOT_CHANNEL_ID, STAFF_ROLE_ID } = require('../utils/honeypotConfig');

function replyThenDelete(message, content) {
    return message.channel
        .send({ content })
        .then((m) => setTimeout(() => m.delete().catch(() => {}), 8000))
        .catch(() => {});
}

module.exports = {
    name: 'honeypot',
    cooldown: 5,
    async execute(message) {
        await message.delete().catch(() => {});

        // Fail loudly if the config was never filled in, instead of silently doing nothing.
        if (!message.guild.roles.cache.has(STAFF_ROLE_ID)) {
            return replyThenDelete(message, 'The honeypot staff role is not configured. Set `STAFF_ROLE_ID` in `utils/honeypotConfig.js`.');
        }

        if (!message.member.roles.cache.has(STAFF_ROLE_ID)) return; // not staff - ignore quietly

        if (message.channel.id !== HONEYPOT_CHANNEL_ID) {
            return replyThenDelete(message, `This command can only be used in <#${HONEYPOT_CHANNEL_ID}>.`);
        }

        const guildId = message.guild.id;
        const existing = await Honeypot.findOne({ guildId });

        // Remove the old panel so there's only ever one.
        if (existing?.messageId && existing?.channelId) {
            const oldChannel = await message.client.channels.fetch(existing.channelId).catch(() => null);
            const oldPanel = oldChannel ? await oldChannel.messages.fetch(existing.messageId).catch(() => null) : null;
            await oldPanel?.delete().catch(() => {});
        }

        const trips = existing?.trips ?? 0;

        const sent = await message.channel.send({
            flags: MessageFlags.IsComponentsV2,
            components: [buildHoneypotContainer({ trips, guildName: message.guild.name })],
        });

        await Honeypot.findOneAndUpdate(
            { guildId },
            { $set: { channelId: message.channel.id, messageId: sent.id }, $setOnInsert: { trips: 0 } },
            { upsert: true }
        );
    },
};