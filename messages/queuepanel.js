const {
    ActionRowBuilder,
    ButtonBuilder,
    ButtonStyle,
    ContainerBuilder,
    MediaGalleryBuilder,
    SeparatorBuilder,
    SeparatorSpacingSize,
    TextDisplayBuilder,
    MessageFlags,
} = require('discord.js');

const requiredRoleId = '1476762894287900753'; // role id
const BOTTOM_BAR_URL = 'https://cdn.discordapp.com/attachments/1477738551633514708/1530684211076399175/Screenshot_2026-07-24_081657.png?ex=6a7b9042&is=6a7a3ec2&hm=5ae622a15577cd432e522a04b5feb835129edecc4f0c2c4f964efb4523986cc9'; // must be a Discord CDN link (media.discordapp.net / cdn.discordapp.com)

module.exports = {
    name: 'queuepanel',

    async execute(message) {
        if (!message.member.roles.cache.has(requiredRoleId)) {
            return;
        }

        const titleText = new TextDisplayBuilder().setContent(
            `# <:ILSRP_marketplace:1536544813560766494> | \`-\` Advertisement Queue`
        );

        const infoText = new TextDisplayBuilder().setContent(
            `Use the button below to view the active SPGW and Paid Ad schedule.`
        );

        const viewButton = new ButtonBuilder()
            .setCustomId('viewQueueSelect')
            .setLabel('View Active Queue')
            .setStyle(ButtonStyle.Secondary);

        const row = new ActionRowBuilder().addComponents(viewButton);

        const container = new ContainerBuilder()
            .addTextDisplayComponents(titleText)
            .addTextDisplayComponents(infoText)
            .addActionRowComponents(row)
            .addSeparatorComponents(new SeparatorBuilder().setSpacing(SeparatorSpacingSize.Small))
            .addMediaGalleryComponents(
                new MediaGalleryBuilder().addItems({ media: { url: BOTTOM_BAR_URL } })
            );

        await message.channel.send({
            flags: MessageFlags.IsComponentsV2,
            components: [container],
        });

        await message.delete().catch(() => {});
    },
};