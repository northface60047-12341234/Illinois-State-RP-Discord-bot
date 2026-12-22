const {
    ContainerBuilder,
    MediaGalleryBuilder,
    SeparatorBuilder,
    SeparatorSpacingSize,
    TextDisplayBuilder,
    MessageFlags,
} = require("discord.js");
const Session = require("../models/sessionSchema");
const { stopSessionUpdater, updateSessionStatus } = require("../utils/SessionUpdater");

const BANNER_URL = "https://cdn.discordapp.com/attachments/1477738551633514708/1530687432020852856/Screenshot_2026-07-22_125643.png?ex=6a687582&is=6a672402&hm=45f8ecbeaf08664f95c8f5db315827132eeefee9d74753765ad8a3b98bfb28d0";
const BOTTOM_BAR_URL = "https://cdn.discordapp.com/attachments/1477738551633514708/1530684211076399175/Screenshot_2026-07-24_081657.png?ex=6a7ae782&is=6a799602&hm=a6a82d57e8474c379de210c6d9a6651be6cae06a27fd211277fde906765e0ef9"; // must be a Discord CDN link (media.discordapp.net / cdn.discordapp.com)

module.exports = {
    name: "ssd",
    description: "Issue a session shutdown.",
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

            const titleText = new TextDisplayBuilder().setContent(
                `# <:ILSRP:1501004348753182781> | \`-\` Session Shutdown`
            );

            const infoText = new TextDisplayBuilder().setContent(
                `The session has been shutdown. Please wait for another session before joining our server again.\n\n` +
                `<:ILSRP_bullet_point:1536764442589532382> **Shutdown By:** <@${message.author.id}>`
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

            await sessionChannel.send({
                flags: MessageFlags.IsComponentsV2,
                components: [container],
            });

            let session = await Session.findOne({});
            if (!session) session = new Session();
            session.status = "offline";
            await session.save();

            stopSessionUpdater();
            await updateSessionStatus(client);
        } catch (err) {
            console.error("Error shutting down session:", err);
            await message.reply({
                content: "There was an error shutting down the session.",
            });
        }
    },
};