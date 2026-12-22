const {
    SlashCommandBuilder,
    ContainerBuilder,
    SectionBuilder,
    SeparatorBuilder,
    TextDisplayBuilder,
    ThumbnailBuilder,
    MessageFlags,
} = require('discord.js');
const axios = require('axios');
const melonly = require('../utils/melonly');

const requiredRoleId = '1476763202875428985'; // only members with this role can use /userinfo
const ACCENT_COLOR = 0x3498DB; // left accent strip color on the card - change to whatever you'd like

// Note: uses axios (not utils/roblox.js) - that file's `require("node-fetch")`
// throws at load time since node-fetch v3 is ESM-only, which silently
// crashes any button/command that requires it. axios is already used
// everywhere else in this bot, so we stick with that.
async function fetchRobloxProfile(robloxId) {
    const [userRes, friendsRes, headshotRes] = await Promise.all([
        axios.get(`https://users.roblox.com/v1/users/${robloxId}`).catch(() => null),
        axios.get(`https://friends.roblox.com/v1/users/${robloxId}/friends/count`).catch(() => null),
        axios.get(`https://thumbnails.roblox.com/v1/users/avatar-headshot?userIds=${robloxId}&size=420x420&format=Png&isCircular=false`).catch(() => null),
    ]);

    return {
        username: userRes?.data?.name ?? null,
        displayName: userRes?.data?.displayName ?? null,
        created: userRes?.data?.created ?? null,
        friendCount: friendsRes?.data?.count ?? null,
        headshotUrl: headshotRes?.data?.data?.[0]?.imageUrl ?? null,
    };
}

module.exports = {
    data: new SlashCommandBuilder()
        .setName('userinfo')
        .setDescription("Look up a user's linked Roblox account.")
        .addUserOption(option =>
            option.setName('user').setDescription('The user to look up').setRequired(false)
        ),

    async execute(interaction) {
        if (!interaction.member.roles.cache.has(requiredRoleId)) {
            return interaction.reply({
                content: 'You do not have permission to use this command.',
                flags: MessageFlags.Ephemeral,
            });
        }

        const targetUser = interaction.options.getUser('user') ?? interaction.user;

        await interaction.deferReply();

        const robloxResult = await melonly.getRobloxInfo(targetUser.id, interaction.client);
        const robloxId = robloxResult.robloxId ?? null;

        if (!robloxId) {
            return interaction.editReply({
                content: `${targetUser} does not have a Roblox account linked through Melonly.`,
            });
        }

        const profile = await fetchRobloxProfile(robloxId);
        const username = profile.username ?? robloxResult.username ?? 'Unknown';
        const displayName = profile.displayName ?? username;
        const createdUnix = profile.created ? Math.floor(new Date(profile.created).getTime() / 1000) : null;
        const lookedUpUnix = Math.floor(Date.now() / 1000);

        const topSection = new SectionBuilder()
            .addTextDisplayComponents(
                new TextDisplayBuilder().setContent(`# ${displayName}`)
            )
            .setThumbnailAccessory(
                new ThumbnailBuilder({
                    media: { url: profile.headshotUrl || 'https://via.placeholder.com/420?text=%3F' },
                }).setDescription(`${username}'s avatar`)
            );

        const detailsText = new TextDisplayBuilder().setContent(
            [
                '**Player Information**',
                `**Username:** ${username}`,
                `**Display Name:** ${displayName}`,
                `**User ID:** ${robloxId}`,
                `**Friend Count:** ${profile.friendCount ?? 'Unknown'}`,
                `**Created At:** ${createdUnix ? `<t:${createdUnix}:F>` : 'Unknown'}`,
            ].join('\n')
        );

        const footerText = new TextDisplayBuilder().setContent(
            `-# Roblox Player Lookup • <t:${lookedUpUnix}:f>`
        );

        const container = new ContainerBuilder()
            .setAccentColor(ACCENT_COLOR)
            .addSectionComponents(topSection)
            .addSeparatorComponents(new SeparatorBuilder())
            .addTextDisplayComponents(detailsText)
            .addSeparatorComponents(new SeparatorBuilder())
            .addTextDisplayComponents(footerText);

        await interaction.editReply({
            flags: MessageFlags.IsComponentsV2,
            components: [container],
        });
    },
};