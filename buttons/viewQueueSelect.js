const {
    ContainerBuilder,
    MediaGalleryBuilder,
    SeparatorBuilder,
    SeparatorSpacingSize,
    TextDisplayBuilder,
    MessageFlags,
} = require('discord.js');
const PaidQueue = require('../models/PaidQueue');

const BOTTOM_BAR_URL = 'https://cdn.discordapp.com/attachments/1477738551633514708/1530684211076399175/Screenshot_2026-07-24_081657.png?ex=6a7c3902&is=6a7ae782&hm=d9c510fa033e05f70616eb44c664d57ee947b69dc6e850b569b8c00160bd07d2'; // must be a Discord CDN link (media.discordapp.net / cdn.discordapp.com)
const QUEUE_INTERVAL_DAYS = 3; // how far apart entries are spaced, used to estimate the next open slot

function formatPing(entry) {
    if (entry.pingType === 'everyone') return '@everyone';
    if (entry.pingType === 'here') return '@here';
    if (entry.pingType === 'role' && entry.pingRoleId) return `<@&${entry.pingRoleId}>`;
    return 'None';
}

module.exports = {
    customID: 'viewQueueSelect',

    async execute(interaction) {
        await interaction.deferReply({ flags: 64 });

        let entries;
        try {
            entries = await PaidQueue.find({ guildId: interaction.guild.id }).sort({ scheduledAt: 1 });
        } catch (error) {
            console.error('Error fetching paid queue:', error);
            return interaction.editReply({
                content: 'Something went wrong loading the queue - the database may be temporarily unreachable. Please try again in a moment.',
            });
        }

        const titleText = new TextDisplayBuilder().setContent(
            `# Active Paid Advertisement Queue`
        );

        let nextAvailableText;
        if (entries.length > 0) {
            const lastEntry = entries[entries.length - 1];
            const nextAvailable = new Date(lastEntry.scheduledAt.getTime() + QUEUE_INTERVAL_DAYS * 24 * 60 * 60 * 1000);
            const nextTimestamp = Math.floor(nextAvailable.getTime() / 1000);
            nextAvailableText = `<t:${nextTimestamp}:F> (<t:${nextTimestamp}:R>)`;
        } else {
            const nextTimestamp = Math.floor(Date.now() / 1000);
            nextAvailableText = `<t:${nextTimestamp}:F> (now)`;
        }

        const summaryText = new TextDisplayBuilder().setContent(
            `**Advertisements in queue:** ${entries.length}\n` +
            `**Next available date:** ${nextAvailableText}`
        );

        const container = new ContainerBuilder()
            .addTextDisplayComponents(titleText)
            .addTextDisplayComponents(summaryText);

        if (entries.length === 0) {
            container.addSeparatorComponents(new SeparatorBuilder().setSpacing(SeparatorSpacingSize.Small));
            container.addTextDisplayComponents(new TextDisplayBuilder().setContent('The queue is currently empty.'));
        } else {
            entries.forEach((entry, index) => {
                container.addSeparatorComponents(new SeparatorBuilder().setSpacing(SeparatorSpacingSize.Small));

                const nameLine = entry.serverLink
                    ? `**${index + 1}. [${entry.serverName}](${entry.serverLink})**`
                    : `**${index + 1}. ${entry.serverName}**`;

                const scheduledTimestamp = Math.floor(entry.scheduledAt.getTime() / 1000);

                container.addTextDisplayComponents(
                    new TextDisplayBuilder().setContent(
                        `${nameLine}\n` +
                        `**Owner:** <@${entry.ownerId}>\n` +
                        `**Ping:** ${formatPing(entry)}\n` +
                        `**Scheduled:** <t:${scheduledTimestamp}:F>\n` +
                        `**Type:** ${entry.type}\n` +
                        `**ID:** ${entry.entryId}`
                    )
                );
            });
        }

        container
            .addSeparatorComponents(new SeparatorBuilder().setSpacing(SeparatorSpacingSize.Small))
            .addMediaGalleryComponents(
                new MediaGalleryBuilder().addItems({ media: { url: BOTTOM_BAR_URL } })
            );

        await interaction.editReply({
            flags: MessageFlags.IsComponentsV2,
            components: [container],
        });
    },
};