const {
    SlashCommandBuilder,
    ChannelType,
    ContainerBuilder,
    MediaGalleryBuilder,
    SeparatorBuilder,
    SeparatorSpacingSize,
    TextDisplayBuilder,
    MessageFlags,
} = require('discord.js');
const melonly = require('../utils/melonly');
const StaffLog = require('../models/StaffLog');

const requiredRoleId = '1479883903811719258'; // only members with this role can run /stafflog
const STAFF_LOG_CHANNEL_ID = '1490387671372140624'; // must be a Forum channel - each staff member gets their own post here

// Same top/bottom banners used across the rest of the bot's Components V2
// panels - swap for a dedicated staff-log banner if you have one.
const BANNER_URL = 'https://cdn.discordapp.com/attachments/1477738551633514708/1546988481077715004/image.png?ex=6aa1c8cb&is=6aa0774b&hm=77c70a46f3d82adf1276510dad09201f657df1f9d38b97cf840bcb39cdc0cfbf';
const BOTTOM_BAR_URL = 'https://cdn.discordapp.com/attachments/1477738551633514708/1530684211076399175/Screenshot_2026-07-24_081657.png?ex=6aa12302&is=6a9fd182&hm=277c23e2b4925e2e4056394e7c05cf88f22d6fcd416392ea699ad0f17bb857fc';

module.exports = {
    data: new SlashCommandBuilder()
        .setName('stafflog')
        .setDescription('Log a new staff member.')
        .addUserOption(option =>
            option.setName('user').setDescription('The new staff member').setRequired(true)
        ),

    async execute(interaction) {
        if (!interaction.member.roles.cache.has(requiredRoleId)) {
            return interaction.reply({
                content: 'You do not have permission to use this command.',
                flags: MessageFlags.Ephemeral,
            });
        }

        const user = interaction.options.getUser('user');

        const forumChannel = await interaction.guild.channels.fetch(STAFF_LOG_CHANNEL_ID).catch(() => null);
        if (!forumChannel) {
            return interaction.reply({
                content: `Could not find the staff log channel (ID: ${STAFF_LOG_CHANNEL_ID}). Please check STAFF_LOG_CHANNEL_ID in this file.`,
                flags: MessageFlags.Ephemeral,
            });
        }
        if (forumChannel.type !== ChannelType.GuildForum) {
            return interaction.reply({
                content: `<#${STAFF_LOG_CHANNEL_ID}> is not a Forum channel. STAFF_LOG_CHANNEL_ID must point to a Forum channel so each staff member can get their own post.`,
                flags: MessageFlags.Ephemeral,
            });
        }

        await interaction.deferReply({ flags: MessageFlags.Ephemeral });

        const robloxResult = await melonly.getRobloxInfo(user.id, interaction.client);
        const robloxUsername = robloxResult.username ?? null;
        const robloxId = robloxResult.robloxId ?? null;

        const loggedAt = new Date();
        const timestamp = Math.floor(loggedAt.getTime() / 1000);

        const titleText = new TextDisplayBuilder().setContent('# New Staff Logged');

        const bodyText = new TextDisplayBuilder().setContent(
            [
                `**Discord Username:** ${user.username} (<@${user.id}>)`,
                `**Discord ID:** ${user.id}`,
                `**Roblox Username:** ${robloxUsername ?? 'Not linked'}`,
                `**Roblox ID:** ${robloxId ?? 'Not linked'}`,
                `**Roblox Profile:** ${robloxId ? `[View Profile](https://www.roblox.com/users/${robloxId}/profile)` : 'Not linked'}`,
                `**Joined At:** <t:${timestamp}:F>`,
            ].join('\n')
        );

        const container = new ContainerBuilder()
            .addMediaGalleryComponents(
                new MediaGalleryBuilder().addItems({ media: { url: BANNER_URL } })
            )
            .addSeparatorComponents(new SeparatorBuilder().setSpacing(SeparatorSpacingSize.Small))
            .addTextDisplayComponents(titleText)
            .addTextDisplayComponents(bodyText)
            .addSeparatorComponents(new SeparatorBuilder().setSpacing(SeparatorSpacingSize.Small))
            .addMediaGalleryComponents(
                new MediaGalleryBuilder().addItems({ media: { url: BOTTOM_BAR_URL } })
            );

        const thread = await forumChannel.threads.create({
            name: `@${user.username} (${robloxUsername ?? 'Not Linked'})`,
            message: {
                flags: MessageFlags.IsComponentsV2,
                components: [container],
            },
        });

        await StaffLog.create({
            guildId: interaction.guild.id,
            userId: user.id,
            discordUsername: user.username,
            robloxUsername,
            robloxId,
            threadId: thread.id,
            loggedBy: interaction.user.id,
            loggedAt,
        });

        await interaction.editReply({
            content: `Logged ${user} as a new staff member — post created: ${thread}.`,
        });
    },
};