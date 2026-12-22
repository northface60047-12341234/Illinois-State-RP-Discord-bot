const {
    ContainerBuilder,
    TextDisplayBuilder,
    SeparatorBuilder,
    SeparatorSpacingSize,
    MediaGalleryBuilder,
    ActionRowBuilder,
    ButtonBuilder,
    ButtonStyle,
    MessageFlags,
} = require('discord.js');

const requiredRoleId = '1476762894287900753'; // role id needed to post this panel

// Banner shown above the buttons. Discord image links expire, so if it stops
// loading, upload the image again and paste the fresh link here.
const BANNER_URL = 'https://cdn.discordapp.com/attachments/1477738551633514708/1530684211076399175/Screenshot_2026-07-24_081657.png?ex=6ad48d82&is=6ad33c02&hm=fc7cd16b9869dd0a87945429b730be3ae0a4b46fec2d9eb34cb046565eb66b18';

const GROUP_URL = 'https://www.roblox.com/communities/522521782/ILSRP-Whitelisted-Departments#!/about';

const small = () => new SeparatorBuilder().setSpacing(SeparatorSpacingSize.Small);

module.exports = {
    name: "deptreqpanel",

    async execute(message) {
        if (!message.member.roles.cache.has(requiredRoleId)) {
            return;
        }

        const titleText = new TextDisplayBuilder().setContent(
            '# <:ILSRP:1501004348753182781> | Whitelisted Group Access\n' +
            '> To gain access to the Whitelisted Roblox Group, please complete the following steps:*'
        );

        const requirementsText = new TextDisplayBuilder().setContent(
            '### **<:ILSRP_clipboard:1514737288868008079> | Requirements**\n' +
            '<:ILSRP_bullet_point:1536764442589532382> Request to join the Roblox group using the link provided below.\n' +
            '<:ILSRP_bullet_point:1536764442589532382> Ensure you have either the **Whitelisted Member** or **Staff Team** role in the Discord server.\n' +
            '<:ILSRP_bullet_point:1536764442589532382> Once you\'ve completed the steps above, click the **Request** button below. The bot will automatically verify your eligibility and approve your group request.'
        );

        const troubleshootingText = new TextDisplayBuilder().setContent(
            '### **<:alert:1501325328604467270> | Troubleshooting**\n' +
            '*If the bot does not approve your request, please check the following:*\n' +
            '<:ILSRP_bullet_point:1536764442589532382> You have already requested to join the Roblox group.\n' +
            '<:ILSRP_bullet_point:1536764442589532382> You have the required **Whitelisted Member** or **Staff Team** Discord role.\n' +
            '<:ILSRP_bullet_point:1536764442589532382> Your Roblox account is verified with Melonly and linked to your Discord account.'
        );

        const requestButton = new ButtonBuilder()
            .setCustomId('acceptGroupRequest')
            .setLabel('Request')
            .setEmoji('ILSRP_arrow_right:1514002777733595296')
            .setStyle(ButtonStyle.Secondary);

        const groupButton = new ButtonBuilder()
            .setLabel('Roblox Group')
            .setEmoji('roblox_logo_white:1501689185503805550')
            .setStyle(ButtonStyle.Link)
            .setURL(GROUP_URL);

        const container = new ContainerBuilder()
            .addTextDisplayComponents(titleText)
            .addTextDisplayComponents(requirementsText)
            .addSeparatorComponents(small())
            .addTextDisplayComponents(troubleshootingText)
            .addSeparatorComponents(small())
            .addMediaGalleryComponents(
                new MediaGalleryBuilder().addItems({ media: { url: BANNER_URL } })
            )
            .addSeparatorComponents(small())
            .addActionRowComponents(new ActionRowBuilder().addComponents(requestButton, groupButton));

        await message.channel.send({
            flags: MessageFlags.IsComponentsV2,
            components: [container],
        });

        await message.delete().catch(() => {});
    }
};