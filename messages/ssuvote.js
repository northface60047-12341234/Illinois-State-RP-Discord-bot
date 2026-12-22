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
const SsuVote = require("../models/ssuvoteSchema");

const BANNER_URL = "https://cdn.discordapp.com/attachments/1477738551633514708/1530687432020852856/Screenshot_2026-07-22_125643.png?ex=6a69c702&is=6a687582&hm=4a2ec4e350d3512a5e139813deae6bf64cace75f39738bb69b984a779253080b";
const BOTTOM_BAR_URL = "https://cdn.discordapp.com/attachments/1477738551633514708/1530684211076399175/Screenshot_2026-07-24_081657.png?ex=6a7b9042&is=6a7a3ec2&hm=5ae622a15577cd432e522a04b5feb835129edecc4f0c2c4f964efb4523986cc9"; // must be a Discord CDN link (media.discordapp.net / cdn.discordapp.com)

module.exports = {
    name: "ssuvote",
    description: 'ssu vote',
    async execute(message, args) {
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
            const defaultAmountRequired = 5;
            let amountRequired = parseInt(args?.[0], 10);
            if (!Number.isInteger(amountRequired) || amountRequired < 1) {
                amountRequired = defaultAmountRequired;
            }

            const sessionChannelId = "1476769359790739517"; // channel id
            const sessionChannel = message.guild.channels.cache.get(sessionChannelId);
            if (!sessionChannel) {
                return message.reply({
                    content: "The session channel could not be found.",
                });
            }

            const titleText = new TextDisplayBuilder().setContent(
                `# <:ILSRP:1501004348753182781> | \`-\` Session Vote`
            );

            const infoText = new TextDisplayBuilder().setContent(
                `The Illinois High ranking team has decided to try to get a session up and running! Vote up so we can get full and have great roleplays going! We need **${amountRequired}** votes to start.\n\n` +
                `<:ILSRP_bullet_point:1536764442589532382> **Requested By:** <@${message.author.id}>\n` +
                `<:ILSRP_bullet_point:1536764442589532382> **Votes Needed:** ${amountRequired}`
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

            const button = new ButtonBuilder()
                .setLabel(`0/${amountRequired}`)
                .setCustomId("vote")
                .setStyle(ButtonStyle.Primary);

            const button2 = new ButtonBuilder()
                .setLabel("Votes")
                .setCustomId("votes")
                .setStyle(ButtonStyle.Secondary);

            const buttons = new ActionRowBuilder().addComponents(button, button2);

            await sessionChannel.send({
                content: `@here | <@&1476920840456241223>`,
                allowedMentions: { parse: ['everyone', 'roles', 'users'] },
            });

            const msg = await sessionChannel.send({
                flags: MessageFlags.IsComponentsV2,
                components: [container, buttons],
            });

            await SsuVote.deleteMany({});
            await SsuVote.create({
                messageId: msg.id,
                channelId: sessionChannelId,
                amountRequired,
                amount: 0,
                voters: []
            });
        } catch (err) {
            console.error("Error starting session vote:", err);
            await message.reply({
                content: "There was an error starting the session vote.",
            });
        }
    }
};