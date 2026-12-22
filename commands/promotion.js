const {
    SlashCommandBuilder,
    ContainerBuilder,
    MediaGalleryBuilder,
    SeparatorBuilder,
    SeparatorSpacingSize,
    TextDisplayBuilder,
    MessageFlags,
} = require('discord.js');
const Promotion = require('../models/Promotion');

const requiredRoleId = '1479883903811719258';
const LOG_CHANNEL_ID = '1476780098840432650';
const BANNER_URL = 'https://cdn.discordapp.com/attachments/1477738551633514708/1535821027018547281/image.png?ex=6a79284b&is=6a77d6cb&hm=c8dfda17527877023d838cff4fc5fd17b24f345b34eb5fc6b02519cadf4f0326'; // must be a Discord CDN link (media.discordapp.net / cdn.discordapp.com)
const BOTTOM_BAR_URL = 'https://cdn.discordapp.com/attachments/1477738551633514708/1530684211076399175/Screenshot_2026-07-24_081657.png?ex=6a78ed42&is=6a779bc2&hm=839a95b637e4809f28f273c736b0dfc7505c8b248042cdd6bafed0e30976b9f4'; // same requirement - Discord CDN link only

function buildPromotionCard({ title, description, reason, notes, extraSection, headerText }) {
    const container = new ContainerBuilder();

    if (headerText) {
        container.addTextDisplayComponents(new TextDisplayBuilder().setContent(headerText));
    }

    container
        .addMediaGalleryComponents(
            new MediaGalleryBuilder().addItems({ media: { url: BANNER_URL } })
        )
        .addSeparatorComponents(new SeparatorBuilder().setSpacing(SeparatorSpacingSize.Small))
        .addTextDisplayComponents(
            new TextDisplayBuilder().setContent(`### ${title}\n${description}`)
        )
        .addSeparatorComponents(new SeparatorBuilder().setSpacing(SeparatorSpacingSize.Small))
        .addTextDisplayComponents(
            new TextDisplayBuilder().setContent(`**Reason**\n\`\`\`\n${reason}\n\`\`\``)
        );

    if (notes) {
        container.addTextDisplayComponents(
            new TextDisplayBuilder().setContent(`**Notes**\n\`\`\`\n${notes}\n\`\`\``)
        );
    }
    if (extraSection) {
        container.addTextDisplayComponents(new TextDisplayBuilder().setContent(extraSection));
    }

    container
        .addSeparatorComponents(new SeparatorBuilder().setSpacing(SeparatorSpacingSize.Small))
        .addMediaGalleryComponents(
            new MediaGalleryBuilder().addItems({ media: { url: BOTTOM_BAR_URL } })
        );

    return container;
}

module.exports = {
    data: new SlashCommandBuilder()
        .setName('promotion')
        .setDescription('Promotion management')
        .addSubcommand(sub =>
            sub
                .setName('issue')
                .setDescription('Issue a promotion for a user')
                .addUserOption(option =>
                    option.setName('user').setDescription('The user to promote').setRequired(true)
                )
                .addRoleOption(option =>
                    option.setName('role').setDescription('The role to assign to the user').setRequired(true)
                )
                .addStringOption(option =>
                    option.setName('reason').setDescription('Reason for the promotion').setRequired(false)
                )
                .addStringOption(option =>
                    option.setName('notes').setDescription('Any additional notes').setRequired(false)
                )
        )
        .addSubcommand(sub =>
            sub
                .setName('revoke')
                .setDescription('Revoke a previously issued promotion')
                .addIntegerOption(option =>
                    option
                        .setName('promotion_id')
                        .setDescription('The record number of the promotion to revoke')
                        .setRequired(true)
                        .setMinValue(1)
                )
                .addStringOption(option =>
                    option.setName('reason').setDescription('Reason for revoking this promotion').setRequired(true)
                )
        )
        .addSubcommand(sub =>
            sub
                .setName('view')
                .setDescription('View all promotions of a user')
                .addUserOption(option =>
                    option.setName('user').setDescription('The user to view promotions for').setRequired(true)
                )
        ),

    async execute(interaction) {
        await interaction.deferReply({ flags: 64 });

        try {
            if (!interaction.member.roles.cache.has(requiredRoleId)) {
                return interaction.editReply({
                    content: '**You** are not **allowed** to run this command.',
                });
            }

            const sub = interaction.options.getSubcommand();
            const guild = interaction.guild;

            if (sub === 'issue') {
                const user = interaction.options.getUser('user');
                const role = interaction.options.getRole('role');
                const reason = interaction.options.getString('reason') || 'No additional notes provided.';
                const notes = interaction.options.getString('notes');

                if (user.bot) {
                    return interaction.editReply({
                        content: 'You cannot issue promotions to bots.',
                    });
                }

                const channel = await guild.channels.fetch(LOG_CHANNEL_ID).catch(() => null);
                if (!channel) {
                    return interaction.editReply({
                        content: `Could not find the promotion log channel (ID: ${LOG_CHANNEL_ID}).`,
                    });
                }

                const member = await guild.members.fetch(user.id).catch(() => null);
                if (!member) {
                    return interaction.editReply({
                        content: 'Could not find that member in this server.',
                    });
                }
                await member.roles.add(role).catch((err) => {
                    console.error('Could not assign promotion role:', err.message);
                });

                const recordNumber = (await Promotion.countDocuments({ guildId: guild.id })) + 1;

                const infoBlock =
                    `**Member:** <@${user.id}>\n` +
                    `**New Rank:** ${role}\n` +
                    `**Logged By:** <@${interaction.user.id}>\n` +
                    `**Record Number:** #${recordNumber}\n` +
                    `**Status:** Active`;

                const description = `${user} has been promoted. Details of this promotion can be found below.\n\n${infoBlock}`;

                const container = buildPromotionCard({
                    title: 'Promotion Issued',
                    description,
                    reason,
                    notes,
                });

                const sentMessage = await channel.send({
                    flags: MessageFlags.IsComponentsV2,
                    components: [container],
                });

                await Promotion.create({
                    guildId: guild.id,
                    userId: user.id,
                    staffId: interaction.user.id,
                    recordNumber,
                    roleId: role.id,
                    reason,
                    notes: notes || null,
                    messageId: sentMessage.id,
                    channelId: channel.id,
                });

                try {
                    const dmDescription =
                        `Congratulations! You have received a promotion in **${guild.name}**.\n\n${infoBlock}`;

                    const dmContainer = buildPromotionCard({
                        title: 'Promotion Issued',
                        description: dmDescription,
                        reason,
                        notes,
                    });

                    await user.send({
                        flags: MessageFlags.IsComponentsV2,
                        components: [dmContainer],
                    });
                } catch (dmError) {
                    if (dmError.code !== 50007) {
                        console.error(dmError);
                    }
                }

                return interaction.editReply({
                    content: `Promotion issued to ${user} for role \`${role.name}\`. Record Number: #${recordNumber}, logged in <#${channel.id}>.`,
                });
            }

            if (sub === 'revoke') {
                const promotionId = interaction.options.getInteger('promotion_id');
                const revokeReason = interaction.options.getString('reason');

                const promotion = await Promotion.findOne({
                    guildId: guild.id,
                    recordNumber: promotionId,
                });

                if (!promotion) {
                    return interaction.editReply({
                        content: `No promotion found with record number #${promotionId}.`,
                    });
                }
                if (promotion.status === 'Rescinded') {
                    return interaction.editReply({
                        content: `Promotion #${promotionId} has already been revoked.`,
                    });
                }

                const member = await guild.members.fetch(promotion.userId).catch(() => null);
                if (member) {
                    await member.roles.remove(promotion.roleId).catch((err) => {
                        console.error('Could not remove promotion role:', err.message);
                    });
                }

                promotion.status = 'Rescinded';
                promotion.revokedBy = interaction.user.id;
                promotion.revokedAt = new Date();
                promotion.revokeReason = revokeReason;
                await promotion.save();

                const infoBlock =
                    `**Member:** <@${promotion.userId}>\n` +
                    `**New Rank:** <@&${promotion.roleId}>\n` +
                    `**Logged By:** <@${promotion.staffId}>\n` +
                    `**Record Number:** #${promotion.recordNumber}\n` +
                    `**Status:** Rescinded`;

                const description = `This promotion has been revoked by management.\n\n${infoBlock}`;

                const revocationSection =
                    `**Revocation**\n` +
                    `**By:** <@${interaction.user.id}>\n` +
                    `**When:** <t:${Math.floor(Date.now() / 1000)}:f>\n` +
                    `**Reason:** ${revokeReason}`;

                const revokeContainer = buildPromotionCard({
                    title: 'Promotion Revoked',
                    description,
                    reason: promotion.reason,
                    notes: promotion.notes,
                    extraSection: revocationSection,
                });

                let edited = false;

                if (promotion.channelId && promotion.messageId) {
                    const originalChannel = await guild.channels.fetch(promotion.channelId).catch(() => null);
                    if (originalChannel) {
                        const originalMessage = await originalChannel.messages.fetch(promotion.messageId).catch(() => null);
                        if (originalMessage) {
                            await originalMessage.edit({
                                flags: MessageFlags.IsComponentsV2,
                                components: [revokeContainer],
                            });
                            await originalMessage.reply({
                                content: `Promotion #${promotion.recordNumber} was revoked: ${revokeReason}`,
                            });
                            edited = true;
                        }
                    }
                }

                if (!edited) {
                    const logChannel = await guild.channels.fetch(LOG_CHANNEL_ID).catch(() => null);
                    if (logChannel) {
                        await logChannel.send({
                            flags: MessageFlags.IsComponentsV2,
                            components: [revokeContainer],
                        });
                    }
                }

                return interaction.editReply({
                    content: `Promotion #${promotionId} has been revoked.`,
                });
            }

            if (sub === 'view') {
                const user = interaction.options.getUser('user');

                const promotions = await Promotion.find({
                    guildId: guild.id,
                    userId: user.id,
                }).sort({ recordNumber: 1 });

                if (!promotions || promotions.length === 0) {
                    return interaction.editReply({
                        content: `No promotions found for <@${user.id}>.`,
                    });
                }

                const container = new ContainerBuilder().addTextDisplayComponents(
                    new TextDisplayBuilder().setContent(
                        `## Promotion History\n-# User: <@${user.id}>\n-# Total Promotions: ${promotions.length}`
                    )
                );

                promotions.forEach((promo, index) => {
                    const timestamp = Math.floor(new Date(promo.createdAt).getTime() / 1000);

                    let content =
                        `### Promotion #${promo.recordNumber}\n` +
                        `**Role:** <@&${promo.roleId}>\n` +
                        `**Status:** ${promo.status}\n` +
                        `**Reason:** ${promo.reason || 'No reason provided'}\n` +
                        `**Issued By:** <@${promo.staffId}>\n` +
                        `**Date:** <t:${timestamp}:F>`;

                    if (promo.notes) content += `\n**Notes:** ${promo.notes}`;
                    if (promo.status === 'Rescinded' && promo.revokedBy) {
                        content += `\n**Revoked By:** <@${promo.revokedBy}>\n**Revoke Reason:** ${promo.revokeReason || 'N/A'}`;
                    }

                    container.addTextDisplayComponents(new TextDisplayBuilder().setContent(content));

                    if (index < promotions.length - 1) {
                        container.addSeparatorComponents(
                            new SeparatorBuilder().setSpacing(SeparatorSpacingSize.Large)
                        );
                    }
                });

                return interaction.editReply({
                    flags: MessageFlags.IsComponentsV2,
                    components: [container],
                });
            }
        } catch (error) {
            console.error(error);
            await interaction.editReply({
                content: 'There was an error while executing this command!',
            });
        }
    },
};