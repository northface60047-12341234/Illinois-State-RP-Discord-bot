const { Events, PermissionFlagsBits, MessageFlags } = require('discord.js');
const Honeypot = require('../models/Honeypot');
const { buildHoneypotContainer } = require('../utils/honeypotCard');
const { HONEYPOT_CHANNEL_ID, STAFF_ROLE_ID, LOG_CHANNEL_ID } = require('../utils/honeypotConfig');

const recentlyBanned = new Map(); // userId -> timestamp, so a spammer is only counted once
const pendingEdits = new Map();   // guildId -> timer, so a raid doesn't hammer Discord with panel edits
let warnedAboutConfig = false;

// Refresh the "Trips: N" button, at most once every ~2.5s per server.
function schedulePanelEdit(client, guildId) {
    if (pendingEdits.has(guildId)) return;

    pendingEdits.set(guildId, setTimeout(async () => {
        pendingEdits.delete(guildId);
        try {
            const record = await Honeypot.findOne({ guildId });
            if (!record?.messageId || !record?.channelId) return;

            const channel = await client.channels.fetch(record.channelId).catch(() => null);
            const panel = channel ? await channel.messages.fetch(record.messageId).catch(() => null) : null;
            if (!panel) return;

            await panel.edit({
                flags: MessageFlags.IsComponentsV2,
                components: [buildHoneypotContainer({ trips: record.trips, guildName: channel.guild.name })],
            });
        } catch (err) {
            console.error('Failed to update honeypot panel:', err);
        }
    }, 2500));
}

module.exports = {
    name: Events.MessageCreate,
    async execute(client, message) {
        try {
            if (message.channel.id !== HONEYPOT_CHANNEL_ID) return;
            if (!message.guild || message.author.bot || message.system) return;

            // Safety: if the staff role isn't set up, staff wouldn't be exempt and
            // running -honeypot would ban the person who ran it. Refuse to ban anyone.
            if (!message.guild.roles.cache.has(STAFF_ROLE_ID)) {
                if (!warnedAboutConfig) {
                    console.warn('Honeypot is NOT active: STAFF_ROLE_ID in utils/honeypotConfig.js is not a valid role in this server.');
                    warnedAboutConfig = true;
                }
                return;
            }

            const member = message.member ?? await message.guild.members.fetch(message.author.id).catch(() => null);
            if (member) {
                if (member.roles.cache.has(STAFF_ROLE_ID)) return;
                if (member.permissions.has(PermissionFlagsBits.Administrator)) return;
            }

            // Already banned this person a moment ago (they sent several messages at once).
            const last = recentlyBanned.get(message.author.id);
            if (last && Date.now() - last < 60_000) return;
            recentlyBanned.set(message.author.id, Date.now());
            setTimeout(() => recentlyBanned.delete(message.author.id), 60_000);

            const content = message.content;

            try {
                await message.guild.bans.create(message.author.id, {
                    reason: 'Honeypot: sent a message in the honeypot channel',
                    deleteMessageSeconds: 3600, // also wipes their last hour of messages, handy during a raid
                });
            } catch (err) {
                console.error(`Honeypot could not ban ${message.author.tag} (check Ban Members permission and role order):`, err.message);
                await message.delete().catch(() => {});
                return;
            }

            await Honeypot.findOneAndUpdate(
                { guildId: message.guild.id },
                { $inc: { trips: 1 } },
                { upsert: true }
            );
            schedulePanelEdit(client, message.guild.id);

            if (LOG_CHANNEL_ID) {
                const logChannel = await client.channels.fetch(LOG_CHANNEL_ID).catch(() => null);
                if (logChannel) {
                    const preview = content ? `\n\`\`\`\n${content.replace(/```/g, "'''").slice(0, 300)}\n\`\`\`` : '';
                    await logChannel.send({
                        content: `🍯 Banned **${message.author.username}** (${message.author.id}) for messaging in the honeypot channel.${preview}`,
                        allowedMentions: { parse: [] },
                    }).catch(() => {});
                }
            }
        } catch (error) {
            console.error('Honeypot watcher error:', error);
        }
    },
};