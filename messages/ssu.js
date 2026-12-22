const {
    ButtonBuilder,
    ButtonStyle,
    ActionRowBuilder,
    ContainerBuilder,
    MediaGalleryBuilder,
    SeparatorBuilder,
    SeparatorSpacingSize,
    TextDisplayBuilder,
    MessageFlags,
} = require("discord.js");
const Session = require("../models/sessionSchema");
const SsuVote = require("../models/ssuvoteSchema");
const { startSessionUpdater, updateSessionStatus } = require("../utils/SessionUpdater");
const { getServerData } = require("../utils/ErlcApi");

const BANNER_URL = "https://cdn.discordapp.com/attachments/1477738551633514708/1530687432020852856/Screenshot_2026-07-22_125643.png?ex=6a710742&is=6a6fb5c2&hm=b11b5b5d9b8aac8f791a9039e4f06bd3d9512064a5aea578aef227023d4cd02e";
const BOTTOM_BAR_URL = "https://cdn.discordapp.com/attachments/1477738551633514708/1530684211076399175/Screenshot_2026-07-24_081657.png?ex=6a7ae782&is=6a799602&hm=a6a82d57e8474c379de210c6d9a6651be6cae06a27fd211277fde906765e0ef9"; // must be a Discord CDN link (media.discordapp.net / cdn.discordapp.com)

module.exports = {
    name: "ssu",
    description: "Issue a session startup.",
    async execute(message, args, client) {
        const requiredRoleId = "1482846581731496029"; // role id

        if (!message.guild.roles.cache.get(requiredRoleId)) {
            return message.reply({
                content: "The role set is currently invalid.",
            });
        }
        if (!message.member.roles.cache.has(requiredRoleId)) {
            return;
        }

        try {
            const sessionChannelId = "1476769359790739517"; // channel id
            const sessionChannel = message.guild.channels.cache.get(sessionChannelId);
            if (!sessionChannel) {
                return message.reply({
                    content: "The session channel could not be found.",
                });
            }

            const { name, ownerUsername, ownerId, joinKey, currentPlayers, maxPlayers, staffCount, queueCount } = await getServerData();

            const titleText = new TextDisplayBuilder().setContent(
                `# <:ILSRP:1501004348753182781> | \`-\` Session Start Up`
            );

            const infoText = new TextDisplayBuilder().setContent(
                `The **${name}** session is now starting. Members who voted should join within the next 15 minutes.\n\n` +
                `<:ILSRP_bullet_point:1536764442589532382> **Players:** ${currentPlayers}/${maxPlayers}\n` +
                `<:ILSRP_bullet_point:1536764442589532382> **Queue:** ${queueCount}\n` +
                `<:ILSRP_bullet_point:1536764442589532382> **Staff In-Game:** ${staffCount}\n` +
                `<:ILSRP_bullet_point:1536764442589532382> **Started By:** <@${message.author.id}>\n` +
                `<:ILSRP_bullet_point:1536764442589532382> **Join Code:** ${joinKey}`
            );

            const container = new ContainerBuilder()
                .addMediaGalleryComponents(
                    new MediaGalleryBuilder().addItems({ media: { url: BANNER_URL } })
                )
                .addSeparatorComponents(new SeparatorBuilder().setSpacing(SeparatorSpacingSize.Small))
                .addTextDisplayComponents(titleText)
                .addTextDisplayComponents(infoText)
                .addSeparatorComponents(new SeparatorBuilder().setSpacing(SeparatorSpacingSize.Small))
                .addMediaGalleryComponents(
                    new MediaGalleryBuilder().addItems({ media: { url: BOTTOM_BAR_URL } })
                );

            const button = new ButtonBuilder()
                .setLabel("Join Now")
                .setStyle(ButtonStyle.Link)
                .setURL(`https://erlc.gg/join/${joinKey}`);

            const row = new ActionRowBuilder().addComponents(button);

            // If a session vote reached its required amount within the last
            // 10 minutes, mention everyone who voted for it.
            let voterMentions = '';
            const voteData = await SsuVote.findOne({});
            if (voteData && voteData.amount >= voteData.amountRequired && voteData.voters.length > 0) {
                const minutesSinceReached = (Date.now() - voteData.updatedAt.getTime()) / (1000 * 60);
                if (minutesSinceReached <= 3) {
                    voterMentions = ' ' + voteData.voters.map(id => `<@${id}>`).join(' ');
                }
            }

            await sessionChannel.send({
                content: `@here | <@&1476920840456241223>${voterMentions}`,
                allowedMentions: { parse: ['everyone', 'roles', 'users'] },
            });

            const sentMessage = await sessionChannel.send({
                flags: MessageFlags.IsComponentsV2,
                components: [container, row],
            });

            let session = await Session.findOne({});
            if (!session) session = new Session({ status: "online" });
            session.status = "online";
            session.channelId2 = sessionChannel.id;
            session.messageId2 = sentMessage.id;
            session.starterId = message.author.id; // so the periodic refresh can keep showing "Started By"
            await session.save();

            startSessionUpdater(client);
            await updateSessionStatus(client);
        } catch (err) {
            console.error("Error starting session startup:", err);
            await message.reply({
                content: "There was an error starting the session.",
                allowedMentions: { repliedUser: false },
            });
        }
    },
};