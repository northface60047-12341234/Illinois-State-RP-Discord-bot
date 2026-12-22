const { Events } = require('discord.js');
const StaffLog = require('../models/StaffLog');

const STAFF_LOG_CHANNEL_ID = '1490387671372140624'; // same forum channel used by /stafflog - only used as a fallback if the original post is gone
const LEFT_TAG_ID = '1546713945967173682'; // the forum tag to apply when a staff member leaves - must already exist as one of the forum's available tags

module.exports = {
    name: Events.GuildMemberRemove,
    async execute(client, member) {
        try {
            const staffRecord = await StaffLog.findOne({
                guildId: member.guild.id,
                userId: member.id,
            }).sort({ loggedAt: -1 });

            if (!staffRecord) return; // this person was never logged as staff, nothing to do

            const displayName = staffRecord.discordUsername || member.user?.username || member.id;
            const leaveMessage = `\`-\` **${displayName}** left the server — **Staff BL**`;

            // Post inside their existing forum post if it still exists.
            // Sending to an archived thread automatically un-archives it.
            const thread = staffRecord.threadId
                ? await client.channels.fetch(staffRecord.threadId).catch(() => null)
                : null;

            if (thread) {
                await thread.send({ content: leaveMessage });
                await applyLeftTag(thread);
                return;
            }

            // Fallback: their original post is gone (deleted, etc.) - open a new one.
            const forumChannel = await member.guild.channels.fetch(STAFF_LOG_CHANNEL_ID).catch(() => null);
            if (!forumChannel) {
                console.error(`Staff leave notice not sent - could not find channel with ID ${STAFF_LOG_CHANNEL_ID}`);
                return;
            }

            await forumChannel.threads.create({
                name: `${displayName} — Left`,
                message: { content: leaveMessage },
                appliedTags: LEFT_TAG_ID ? [LEFT_TAG_ID] : [],
            });
        } catch (error) {
            console.error('Error sending staff leave notice:', error);
        }
    },
};

async function applyLeftTag(thread) {
    if (!LEFT_TAG_ID) return;

    try {
        const currentTags = thread.appliedTags ?? [];
        if (currentTags.includes(LEFT_TAG_ID)) return; // already tagged

        // Forum posts can only have 5 tags max - drop the oldest if we're at the cap.
        const nextTags = currentTags.length >= 5
            ? [...currentTags.slice(1), LEFT_TAG_ID]
            : [...currentTags, LEFT_TAG_ID];

        await thread.setAppliedTags(nextTags);
    } catch (err) {
        console.error('Failed to apply the "left" tag to the staff post:', err.message);
    }
}