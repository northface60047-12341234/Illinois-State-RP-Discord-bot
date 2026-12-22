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
const { getServerData } = require("./ErlcApi");

const BANNER_URL = "https://cdn.discordapp.com/attachments/1477738551633514708/1530687432020852856/Screenshot_2026-07-22_125643.png?ex=6a667b42&is=6a6529c2&hm=e2435cc87ae2599b83768922b64f355773a72db5f9597d5621625b59d1e2acbf";
const BOTTOM_BAR_URL = "https://cdn.discordapp.com/attachments/1477738551633514708/1530684211076399175/Screenshot_2026-07-24_081657.png?ex=6a7ae782&is=6a799602&hm=a6a82d57e8474c379de210c6d9a6651be6cae06a27fd211277fde906765e0ef9"; // must be a Discord CDN link (media.discordapp.net / cdn.discordapp.com)

let updaterInterval = null;

// Shared builder so the initial post (session.js) and every later refresh
// (this file) always produce the exact same card structure.
function buildSessionContainer({ name, ownerUsername, joinKey, currentPlayers, maxPlayers, staffCount, queueCount }) {
    const titleText = new TextDisplayBuilder().setContent(
        `# <:ILSRP:1501004348753182781> | \`-\` Session Panel`
    );

    const infoText = new TextDisplayBuilder().setContent(
        `Welcome to the ILSRP Session Panel. This channel displays our live in-game ERLC status and essential server information. Sessions are hosted by our staff team whenever available. Please do not ping staff members to request or start a session.\n\n` +
        `**Server Name:** ${name}\n` +
        `**Server Code:** ${joinKey}\n` +
        `**Server Owner:** ${ownerUsername}`
    );

    const statusText = new TextDisplayBuilder().setContent(
        `**## <:roblox_logo_purple:1501677850774868109> In-Game Status**\n` +
        `**Last Updated:** <t:${Math.floor(Date.now() / 1000)}:R>\n\n` +
        `<:ILSRP_bullet_point:1536764442589532382> **Player Count:** ${currentPlayers}/${maxPlayers}\n` +
        `<:ILSRP_bullet_point:1536764442589532382> **Active Staff:** ${staffCount}\n` +
        `<:ILSRP_bullet_point:1536764442589532382> **In Queue:** ${queueCount}`
    );

    return new ContainerBuilder()
        .addMediaGalleryComponents(
            new MediaGalleryBuilder().addItems({ media: { url: BANNER_URL } })
        )
        .addSeparatorComponents(new SeparatorBuilder().setSpacing(SeparatorSpacingSize.Small))
        .addTextDisplayComponents(titleText)
        .addTextDisplayComponents(infoText)
        .addSeparatorComponents(new SeparatorBuilder().setSpacing(SeparatorSpacingSize.Small))
        .addTextDisplayComponents(statusText)
        .addSeparatorComponents(new SeparatorBuilder().setSpacing(SeparatorSpacingSize.Small))
        .addMediaGalleryComponents(
            new MediaGalleryBuilder().addItems({ media: { url: BOTTOM_BAR_URL } })
        );
}

function buildSessionButtons(status) {
    const roleButton = new ButtonBuilder()
        .setCustomId("sessionRole")
        .setLabel("Toggle Session Role")
        .setDisabled(false)
        .setStyle(ButtonStyle.Secondary);

    const statusButton = new ButtonBuilder()
        .setCustomId("session_status")
        .setLabel(status === "online" ? "Session Online" : "Session Offline")
        .setDisabled(true)
        .setStyle(status === "online" ? ButtonStyle.Success : ButtonStyle.Danger);

    return new ActionRowBuilder().addComponents(roleButton, statusButton);
}

// Same layout as the "-ssu" startup announcement in messages/ssu.js - kept
// in sync here so the periodic refresh renders an identical card, just with
// fresh numbers and an updated "Last Updated" timestamp.
function buildSessionStartupContainer({ name, currentPlayers, maxPlayers, staffCount, queueCount, joinKey, starterId }) {
    const titleText = new TextDisplayBuilder().setContent(
        `# <:ILSRP:1501004348753182781> | \`-\` Session Start Up`
    );

    const infoText = new TextDisplayBuilder().setContent(
        `The **${name}** session is now starting. Members who voted should join within the next 15 minutes.\n\n` +
        `**Last Updated:** <t:${Math.floor(Date.now() / 1000)}:R>\n\n` +
        `<:ILSRP_bullet_point:1536764442589532382> **Players:** ${currentPlayers}/${maxPlayers}\n` +
        `<:ILSRP_bullet_point:1536764442589532382> **Queue:** ${queueCount}\n` +
        `<:ILSRP_bullet_point:1536764442589532382> **Staff In-Game:** ${staffCount}\n` +
        `<:ILSRP_bullet_point:1536764442589532382> **Started By:** <@${starterId}>\n` +
        `<:ILSRP_bullet_point:1536764442589532382> **Join Code:** ${joinKey}`
    );

    return new ContainerBuilder()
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
}

function buildSessionStartupButton(joinKey) {
    const button = new ButtonBuilder()
        .setLabel("Join Now")
        .setStyle(ButtonStyle.Link)
        .setURL(`https://erlc.gg/join/${joinKey}`);

    return new ActionRowBuilder().addComponents(button);
}

// Same layout as messages/sessionfull.js - kept in sync here so the
// periodic refresh renders an identical card with fresh numbers.
function buildSessionFullContainer({ name, currentPlayers, maxPlayers, queueCount, markedById }) {
    const titleText = new TextDisplayBuilder().setContent(
        `# <:ILSRP:1501004348753182781> | \`-\` Session Full`
    );

    const infoText = new TextDisplayBuilder().setContent(
        `The **${name}** session is now full. You may experience a short queue before you are able to join.\n\n` +
        `**Last Updated:** <t:${Math.floor(Date.now() / 1000)}:R>\n\n` +
        `<:ILSRP_bullet_point:1536764442589532382> **Players:** ${currentPlayers}/${maxPlayers}\n` +
        `<:ILSRP_bullet_point:1536764442589532382> **Queue:** ${queueCount}\n` +
        `<:ILSRP_bullet_point:1536764442589532382> **Marked By:** <@${markedById}>`
    );

    return new ContainerBuilder()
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
}

// Same layout as messages/sessionboost.js - kept in sync here so the
// periodic refresh renders an identical card with fresh numbers.
function buildSessionBoostContainer({ currentPlayers, maxPlayers, staffCount, queueCount, joinKey, requestedById }) {
    const titleText = new TextDisplayBuilder().setContent(
        `# <:ILSRP:1501004348753182781> | \`-\` Session Boost`
    );

    const infoText = new TextDisplayBuilder().setContent(
        `The current session could use more players. If you are available, join now and help us fill the session again.\n\n` +
        `**Last Updated:** <t:${Math.floor(Date.now() / 1000)}:R>\n\n` +
        `<:ILSRP_bullet_point:1536764442589532382> **Players:** ${currentPlayers}/${maxPlayers}\n` +
        `<:ILSRP_bullet_point:1536764442589532382> **Queue:** ${queueCount}\n` +
        `<:ILSRP_bullet_point:1536764442589532382> **Staff In-Game:** ${staffCount}\n` +
        `<:ILSRP_bullet_point:1536764442589532382> **Requested By:** <@${requestedById}>\n` +
        `<:ILSRP_bullet_point:1536764442589532382> **Join Code:** ${joinKey}`
    );

    return new ContainerBuilder()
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
}

function buildSessionBoostButton(joinKey) {
    const button = new ButtonBuilder()
        .setLabel("Join Now")
        .setStyle(ButtonStyle.Link)
        .setURL(`https://erlc.gg/join/${joinKey}`);

    return new ActionRowBuilder().addComponents(button);
}

async function updateSessionStatus(client) {
    try {
        const session = await Session.findOne({});
        if (!session) return;

        // Fetch ERLC stats once and reuse for both panels below.
        let currentPlayers = 0, maxPlayers = 0, staffCount = 0, queueCount = 0, name = "Unknown", ownerUsername = "Unknown", joinKey = "N/A";
        try {
            const data = await getServerData();
            currentPlayers = data.currentPlayers;
            maxPlayers = data.maxPlayers;
            staffCount = data.staffCount;
            queueCount = data.queueCount;
            name = data.name;
            ownerUsername = data.ownerUsername;
            joinKey = data.joinKey;
        } catch (err) {
            console.warn("Could not fetch ERLC stats:", err.message);
        }

        // ============ Refresh the "Session Info" card ============
        if (session.messageId && session.channelId) {
            const channel = await client.channels.fetch(session.channelId).catch(() => null);
            const message = channel ? await channel.messages.fetch(session.messageId).catch(() => null) : null;

            if (message) {
                const container = buildSessionContainer({ name, ownerUsername, joinKey, currentPlayers, maxPlayers, staffCount, queueCount });
                const row = buildSessionButtons(session.status);

                await message.edit({
                    flags: MessageFlags.IsComponentsV2,
                    components: [container, row],
                }).catch((err) => console.error("Error updating session info card:", err));
            }
        }

        // ============ Refresh the "-ssu" startup announcement ============
        if (session.messageId2 && session.channelId2 && session.status === "online") {
            const channel2 = await client.channels.fetch(session.channelId2).catch(() => null);
            const message2 = channel2 ? await channel2.messages.fetch(session.messageId2).catch(() => null) : null;

            if (message2) {
                const startupContainer = buildSessionStartupContainer({
                    name, currentPlayers, maxPlayers, staffCount, queueCount, joinKey,
                    starterId: session.starterId,
                });
                const startupRow = buildSessionStartupButton(joinKey);

                await message2.edit({
                    flags: MessageFlags.IsComponentsV2,
                    components: [startupContainer, startupRow],
                }).catch((err) => console.error("Error updating session startup card:", err));
            }
        }

        // ============ Refresh the "-sessionfull" announcement ============
        if (session.fullMessageId && session.fullChannelId && session.status === "online") {
            const fullChannel = await client.channels.fetch(session.fullChannelId).catch(() => null);
            const fullMessage = fullChannel ? await fullChannel.messages.fetch(session.fullMessageId).catch(() => null) : null;

            if (fullMessage) {
                const fullContainer = buildSessionFullContainer({
                    name, currentPlayers, maxPlayers, queueCount,
                    markedById: session.fullMarkedBy,
                });

                await fullMessage.edit({
                    flags: MessageFlags.IsComponentsV2,
                    components: [fullContainer],
                }).catch((err) => console.error("Error updating session full card:", err));
            }
        }

        // ============ Refresh the "-sessionboost" announcement ============
        if (session.boostMessageId && session.boostChannelId && session.status === "online") {
            const boostChannel = await client.channels.fetch(session.boostChannelId).catch(() => null);
            const boostMessage = boostChannel ? await boostChannel.messages.fetch(session.boostMessageId).catch(() => null) : null;

            if (boostMessage) {
                const boostContainer = buildSessionBoostContainer({
                    currentPlayers, maxPlayers, staffCount, queueCount, joinKey,
                    requestedById: session.boostRequestedBy,
                });
                const boostRow = buildSessionBoostButton(joinKey);

                await boostMessage.edit({
                    flags: MessageFlags.IsComponentsV2,
                    components: [boostContainer, boostRow],
                }).catch((err) => console.error("Error updating session boost card:", err));
            }
        }
    } catch (err) {
        console.error("Error in session updater:", err);
    }
}

function startSessionUpdater(client) {
    if (updaterInterval) clearInterval(updaterInterval);
    updaterInterval = setInterval(() => updateSessionStatus(client), 60 * 1000);
}

function stopSessionUpdater() {
    if (updaterInterval) {
        clearInterval(updaterInterval);
        updaterInterval = null;
    }
}

module.exports = {
    startSessionUpdater,
    stopSessionUpdater,
    updateSessionStatus,
    buildSessionContainer,
    buildSessionButtons,
    buildSessionStartupContainer,
    buildSessionStartupButton,
    buildSessionFullContainer,
    buildSessionBoostContainer,
    buildSessionBoostButton,
};