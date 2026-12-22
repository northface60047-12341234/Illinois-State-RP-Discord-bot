const {
    SlashCommandBuilder,
    ContainerBuilder,
    MediaGalleryBuilder,
    SeparatorBuilder,
    SeparatorSpacingSize,
    TextDisplayBuilder,
    MessageFlags,
} = require('discord.js');
const Infraction = require('../models/Infraction');

const requiredRoleId = '1479883903811719258';
const LOG_CHANNEL_ID = '1476780624911142973';
const BANNER_URL = 'https://cdn.discordapp.com/attachments/1477738551633514708/1535639567275925644/image.png?ex=6a787f4b&is=6a772dcb&hm=3b4798246282ac0d66d76d23be63b1a31f2dd6911786fee77fb47e1189a09dbf'; // must be a Discord CDN link (media.discordapp.net / cdn.discordapp.com)
const BOTTOM_BAR_URL = 'https://cdn.discordapp.com/attachments/1477738551633514708/1530684211076399175/Screenshot_2026-07-24_081657.png?ex=6a78ed42&is=6a779bc2&hm=839a95b637e4809f28f273c736b0dfc7505c8b248042cdd6bafed0e30976b9f4'; // same requirement - Discord CDN link only

function buildInfractionCard({ title, description, reason, notes, proof, color, extraSection, headerText }) {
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
    if (proof) {
        container.addTextDisplayComponents(
            new TextDisplayBuilder().setContent(`**Proof**\n${proof}`)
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
        .setName('infraction')
        .setDescription('Infraction management')
        .addSubcommand(sub =>
            sub
                .setName('issue')
                .setDescription('Issue an infraction to a user')
                .addUserOption(option =>
                    option.setName('user').setDescription('The user to infract').setRequired(true)
                )
                .addStringOption(option =>
                    option
                        .setName('action')
                        .setDescription('The infraction type')
                        .setRequired(true)
                        .addChoices(
                            { name: 'Warning', value: 'Warning' },
                            { name: 'Strike', value: 'Strike' },
                            { name: 'Inactivity Strike', value: 'Inactivity Strike' },
                            { name: 'Suspension', value: 'Suspension' },
                            { name: 'Demotion', value: 'Demotion' },
                            { name: 'Termination', value: 'Termination' },
                            { name: 'Blacklist', value: 'Blacklist' },
                            { name: 'Retirement', value: 'Retirement' }
                        )
                )
                .addStringOption(option =>
                    option
                        .setName('appealable')
                        .setDescription('Is this infraction appealable?')
                        .setRequired(true)
                        .addChoices(
                            { name: 'Yes', value: 'Yes' },
                            { name: 'No', value: 'No' }
                        )
                )
                .addStringOption(option =>
                    option.setName('reason').setDescription('Reason for the infraction').setRequired(false)
                )
                .addRoleOption(option =>
                    option
                        .setName('new_rank')
                        .setDescription("The user's new rank/role (required if action is Demotion)")
                        .setRequired(false)
                )
                .addStringOption(option =>
                    option.setName('notes').setDescription('Any additional notes').setRequired(false)
                )
                .addStringOption(option =>
                    option.setName('proof').setDescription('Link to video proof').setRequired(false)
                )
        )
        .addSubcommand(sub =>
            sub
                .setName('revoke')
                .setDescription('Revoke a previously issued infraction')
                .addIntegerOption(option =>
                    option
                        .setName('infraction_id')
                        .setDescription('The record number of the infraction to revoke')
                        .setRequired(true)
                        .setMinValue(1)
                )
                .addStringOption(option =>
                    option.setName('reason').setDescription('Reason for revoking this infraction').setRequired(true)
                )
        )
        .addSubcommand(sub =>
            sub
                .setName('view')
                .setDescription('View all infractions of a user')
                .addUserOption(option =>
                    option.setName('user').setDescription('The user to view infractions for').setRequired(true)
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

            if (sub === 'issue') {
                const user = interaction.options.getUser('user');
                const action = interaction.options.getString('action');
                const appealable = interaction.options.getString('appealable');
                const reason = interaction.options.getString('reason') || 'No additional notes provided.';
                const newRankRole = interaction.options.getRole('new_rank');
                const notes = interaction.options.getString('notes');
                const proof = interaction.options.getString('proof');

                if (action === 'Demotion' && !newRankRole) {
                    return interaction.editReply({
                        content: 'You must select a "new_rank" role when the action is Demotion.',
                    });
                }

                if (user.bot) {
                    return interaction.editReply({
                        content: 'You cannot issue infractions to bots.',
                    });
                }

                const channel = await interaction.guild.channels.fetch(LOG_CHANNEL_ID).catch(() => null);
                if (!channel) {
                    return interaction.editReply({
                        content: `Could not find the infraction log channel (ID: ${LOG_CHANNEL_ID}).`,
                    });
                }

                const recordNumber = (await Infraction.countDocuments({ guildId: interaction.guild.id })) + 1;

                let infoBlock =
                    `**Member:** <@${user.id}>\n` +
                    `**Action:** ${action}\n` +
                    `**Logged By:** <@${interaction.user.id}>\n` +
                    `**Record Number:** #${recordNumber}\n` +
                    `**Status:** Active`;

                if (action === 'Demotion') {
                    infoBlock += `\n**New Rank:** <@&${newRankRole.id}>`;
                }

                const description =
                    `An infraction has been issued to due reasons you may find below. If you feel this was a mistake, feel free to open a Internal Affairs Support Ticket and appeal this punishment.\n\n${infoBlock}`;

                const container = buildInfractionCard({
                    title: 'Infraction Issued',
                    description,
                    reason,
                    notes,
                    proof,
                });

                const sentMessage = await channel.send({
                    flags: MessageFlags.IsComponentsV2,
                    components: [container],
                });

                await Infraction.create({
                    guildId: interaction.guild.id,
                    userId: user.id,
                    staffId: interaction.user.id,
                    recordNumber,
                    action,
                    appealable,
                    newRank: newRankRole ? newRankRole.id : null,
                    reason,
                    notes: notes || null,
                    proof: proof || null,
                    messageId: sentMessage.id,
                    channelId: channel.id,
                });

                try {
                    const dmDescription =
                        `You have received an infraction from **${interaction.guild.name}**.\n\n${infoBlock}`;

                    const dmContainer = buildInfractionCard({
                        title: 'Infraction Issued',
                        description: dmDescription,
                        reason,
                        notes,
                        proof,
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
                    content: `Infraction recorded for <@${user.id}>. Record Number: #${recordNumber}, logged in <#${channel.id}>`,
                });
            }

            if (sub === 'revoke') {
                const infractionId = interaction.options.getInteger('infraction_id');
                const revokeReason = interaction.options.getString('reason');

                const infraction = await Infraction.findOne({
                    guildId: interaction.guild.id,
                    recordNumber: infractionId,
                });

                if (!infraction) {
                    return interaction.editReply({
                        content: `No infraction found with record number #${infractionId}.`,
                    });
                }
                if (infraction.status === 'Rescinded') {
                    return interaction.editReply({
                        content: `Infraction #${infractionId} has already been revoked.`,
                    });
                }

                infraction.status = 'Rescinded';
                infraction.revokedBy = interaction.user.id;
                infraction.revokedAt = new Date();
                infraction.revokeReason = revokeReason;
                await infraction.save();

                let infoBlock =
                    `**Member:** <@${infraction.userId}>\n` +
                    `**Action:** ${infraction.action}\n` +
                    `**Logged By:** <@${infraction.staffId}>\n` +
                    `**Record Number:** #${infraction.recordNumber}\n` +
                    `**Status:** Rescinded`;

                if (infraction.newRank) {
                    infoBlock += `\n**New Rank:** <@&${infraction.newRank}>`;
                }

                const description = `This infraction has been revoked by management.\n\n${infoBlock}`;

                const revocationSection =
                    `**Revocation**\n` +
                    `**By:** <@${interaction.user.id}>\n` +
                    `**When:** <t:${Math.floor(Date.now() / 1000)}:f>\n` +
                    `**Reason:** ${revokeReason}`;

                const revokeContainer = buildInfractionCard({
                    title: 'Infraction Revoked',
                    description,
                    reason: infraction.reason,
                    notes: infraction.notes,
                    proof: infraction.proof,
                    extraSection: revocationSection,
                });

                let edited = false;

                if (infraction.channelId && infraction.messageId) {
                    const originalChannel = await interaction.guild.channels.fetch(infraction.channelId).catch(() => null);
                    if (originalChannel) {
                        const originalMessage = await originalChannel.messages.fetch(infraction.messageId).catch(() => null);
                        if (originalMessage) {
                            await originalMessage.edit({
                                flags: MessageFlags.IsComponentsV2,
                                components: [revokeContainer],
                            });
                            // Content can't be combined with Components V2 on the same
                            // message, so the "revoked" notice goes in a separate plain reply.
                            await originalMessage.reply({
                                content: `Infraction #${infraction.recordNumber} was revoked: ${revokeReason}`,
                            });
                            edited = true;
                        }
                    }
                }

                if (!edited) {
                    // Original message is gone (deleted, etc.) - fall back to posting a new one
                    const logChannel = await interaction.guild.channels.fetch(LOG_CHANNEL_ID).catch(() => null);
                    if (logChannel) {
                        await logChannel.send({
                            flags: MessageFlags.IsComponentsV2,
                            components: [revokeContainer],
                        });
                    }
                }

                return interaction.editReply({
                    content: `Infraction #${infractionId} has been revoked.`,
                });
            }

            if (sub === 'view') {
                const user = interaction.options.getUser('user');

                const infractions = await Infraction.find({
                    guildId: interaction.guild.id,
                    userId: user.id,
                }).sort({ recordNumber: 1 });

                if (!infractions || infractions.length === 0) {
                    return interaction.editReply({
                        content: `No infractions found for ${user}.`,
                    });
                }

                const container = new ContainerBuilder().addTextDisplayComponents(
                    new TextDisplayBuilder().setContent(
                        `## Infraction History\n-# User: <@${user.id}>\n-# Total Infractions: ${infractions.length}`
                    )
                );

                infractions.forEach((infraction, index) => {
                    let content =
                        `### Infraction #${infraction.recordNumber}\n` +
                        `**Action:** ${infraction.action}\n` +
                        `**Appealable:** ${infraction.appealable || 'N/A'}\n` +
                        `**Status:** ${infraction.status}\n` +
                        `**Reason:** ${infraction.reason || 'No reason provided.'}\n` +
                        `**Issued By:** <@${infraction.staffId}>`;

                    if (infraction.notes) content += `\n**Notes:** ${infraction.notes}`;
                    if (infraction.proof) content += `\n**Proof:** ${infraction.proof}`;
                    if (infraction.status === 'Rescinded' && infraction.revokedBy) {
                        content += `\n**Revoked By:** <@${infraction.revokedBy}>\n**Revoke Reason:** ${infraction.revokeReason || 'N/A'}`;
                    }

                    container.addTextDisplayComponents(new TextDisplayBuilder().setContent(content));

                    if (index !== infractions.length - 1) {
                        container.addSeparatorComponents(
                            new SeparatorBuilder().setSpacing(SeparatorSpacingSize.Small).setDivider(true)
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