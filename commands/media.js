const {
    SlashCommandBuilder,
    ContainerBuilder,
    MediaGalleryBuilder,
    TextDisplayBuilder,
    MessageFlags,
} = require('discord.js');

const MEDIA_CHANNEL_ID = '1476769628909732042'; // the #media channel

module.exports = {
    data: new SlashCommandBuilder()
        .setName('media')
        .setDescription('Post media to the media channel')
        .addAttachmentOption(option =>
            option.setName('image').setDescription('The image or video to post').setRequired(true)
        )
        .addUserOption(option =>
            option.setName('taken_by').setDescription('Who took this media').setRequired(true)
        )
        .addAttachmentOption(option =>
            option.setName('image2').setDescription('An additional image or video (optional)').setRequired(false)
        )
        .addAttachmentOption(option =>
            option.setName('image3').setDescription('An additional image or video (optional)').setRequired(false)
        ),

    async execute(interaction) {
        const requiredRoleId = '1484293852163739830'; // only members with this role can use /media

        if (!interaction.member.roles.cache.has(requiredRoleId)) {
            return interaction.reply({
                content: 'You do not have permission to use this command.',
                flags: 64,
            });
        }

        const mediaChannel = interaction.guild.channels.cache.get(MEDIA_CHANNEL_ID);
        if (!mediaChannel) {
            return interaction.reply({
                content: 'The media channel could not be found. Please check MEDIA_CHANNEL_ID in this file.',
                flags: 64,
            });
        }

        const attachments = [
            interaction.options.getAttachment('image'),
            interaction.options.getAttachment('image2'),
            interaction.options.getAttachment('image3'),
        ].filter(Boolean);

        const takenBy = interaction.options.getUser('taken_by');
        const timestamp = Math.floor(Date.now() / 1000);

        const infoText = new TextDisplayBuilder().setContent(
            `<:ILSRP_camera:1538523654638542908> **Taken by:** ${takenBy}\n` +
            `-# <t:${timestamp}:f>`
        );

        const container = new ContainerBuilder()
            .addMediaGalleryComponents(
                new MediaGalleryBuilder().addItems({ media: { url: attachments[0].url } })
            )
            .addTextDisplayComponents(infoText);

        try {
            await mediaChannel.send({
                flags: MessageFlags.IsComponentsV2,
                components: [container],
            });

            // If there was more than one attachment, send the rest as their own
            // messages right after, since one card can only showcase one image.
            for (let i = 1; i < attachments.length; i++) {
                await mediaChannel.send({ files: [attachments[i].url] });
            }

            await interaction.reply({
                content: 'Media posted successfully.',
                flags: 64,
            });
        } catch (error) {
            console.error('Error posting media:', error);
            await interaction.reply({
                content: 'There was an error posting your media.',
                flags: 64,
            });
        }
    },
};