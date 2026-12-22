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
const { getServerData } = require("../utils/ErlcApi");

const BANNER_URL = "https://cdn.discordapp.com/attachments/1477738551633514708/1530687432020852856/Screenshot_2026-07-22_125643.png?ex=6a687582&is=6a672402&hm=45f8ecbeaf08664f95c8f5db315827132eeefee9d74753765ad8a3b98bfb28d0";
const BOTTOM_BAR_URL = "https://cdn.discordapp.com/attachments/1477738551633514708/1530684211076399175/Screenshot_2026-07-24_081657.png?ex=6a7ae782&is=6a799602&hm=a6a82d57e8474c379de210c6d9a6651be6cae06a27fd211277fde906765e0ef9"; // must be a Discord CDN link (media.discordapp.net / cdn.discordapp.com)

module.exports = {
    name: "sessionboost",
    description: "Issue a session boost announcement.",
    async execute(message) {
        const requiredRoleId = "1482846581731496029";
        if (!message.member.roles.cache.has(requiredRoleId)) return;

        const sessionChannelId = "1476769359790739517";
        const sessionChannel = message.guild.channels.cache.get(sessionChannelId);
        if (!sessionChannel) return;

        try {
            const { joinKey, currentPlayers, maxPlayers, staffCount, queueCount } = await getServerData();

            const titleText = new TextDisplayBuilder().setContent(
                `# <:ILSRP:1501004348753182781> | \`-\` Session Boost`
            );

            const infoText = new TextDisplayBuilder().setContent(
                `The current session could use more players. If you are available, join now and help us fill the session again.\n\n` +
                `<:ILSRP_bullet_point:1536764442589532382> **Players:** ${currentPlayers}/${maxPlayers}\n` +
                `<:ILSRP_bullet_point:1536764442589532382> **Queue:** ${queueCount}\n` +
                `<:ILSRP_bullet_point:1536764442589532382> **Staff In-Game:** ${staffCount}\n` +
                `<:ILSRP_bullet_point:1536764442589532382> **Requested By:** <@${message.author.id}>\n` +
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

            await sessionChannel.send({
                content: `@here | <@&1476920840456241223>`,
                allowedMentions: { parse: ['everyone', 'roles', 'users'] },
            });

            const sentMessage = await sessionChannel.send({
                flags: MessageFlags.IsComponentsV2,
                components: [container, row],
            });

            let session = await Session.findOne({});
            if (!session) session = new Session({});
            session.boostMessageId = sentMessage.id;
            session.boostChannelId = sessionChannel.id;
            session.boostRequestedBy = message.author.id; // so the periodic refresh can keep showing "Requested By"
            await session.save();
        } catch (err) {
            console.error("Error sending session boost:", err);
        }
    },
};