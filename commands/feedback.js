const {
    SlashCommandBuilder,
    TextInputBuilder,
    ContainerBuilder,
    MediaGalleryBuilder,
    SeparatorBuilder,
    TextDisplayBuilder,
    SeparatorSpacingSize,
    MessageFlags
} = require('discord.js')

module.exports = {
    data: new SlashCommandBuilder()
        .setName('feedback')
        .setDescription('Submit feedback')
        .addUserOption(option => option
            .setName("staff")
            .setDescription("The staff you want to give a feedback")
            .setRequired(true)
        )
        .addIntegerOption(option => option
            .setName("rating")
            .setDescription("Choose the rating for the staff")
            .setRequired(true)
            .addChoices(
                { name: "5 Stars", value: 5},
                { name: "4 Stars", value: 4},
                { name: "3 Stars", value: 3},
                { name: "2 Stars", value: 2},
                { name: "1 Star", value: 1}
            )
        )
        .addStringOption(option => option
            .setName("feedback")
            .setDescription("The feedback you want to give the staff")
            .setRequired(true)
        ),

    async execute(interaction){
        const staff = interaction.options.getUser("staff");
        const rating = interaction.options.getInteger("rating");
        const feedback = interaction.options.getString("feedback");

        const fChannel = await interaction.guild.channels.fetch("1476776097348718766").catch(() => null); // change this with your own

        if (!fChannel) {
            return interaction.reply({
                content: "The feedback channel is not configured correctly. Please contact an administrator.",
                flags: 64
            });
        }

        let displayFeedback = feedback;

        if (displayFeedback.length > 200) {
            displayFeedback = displayFeedback.slice(0, 197) + "...";
        }

        const stars = "<:ILSRP_star:1508196035791556708>".repeat(rating); // change this with your own

        const feedbackContainer = new ContainerBuilder()
            .addMediaGalleryComponents(
                new MediaGalleryBuilder().addItems({
                    media: {
                    url: "https://cdn.discordapp.com/attachments/1477738551633514708/1530684169968029920/Screenshot_2026-07-23_070020.png?ex=6a667838&is=6a6526b8&hm=c2adc361a4e4fb0db5774b456f9e8f5c3d4afa25112e0c64d23e41a43c6497ac" // change this with your own
                    }
                })
            ) 

            .addSeparatorComponents(
                new SeparatorBuilder().setSpacing(SeparatorSpacingSize.Small)
            )

            .addTextDisplayComponents(
                new TextDisplayBuilder().setContent(`- **Staff**: ${staff}\n- **Rating**: ${stars}\n- **Feedback**: ${displayFeedback}`)
            )
            
            .addSeparatorComponents(
                new SeparatorBuilder().setSpacing(SeparatorSpacingSize.Small)
            )

            .addTextDisplayComponents(
                new TextDisplayBuilder().setContent(`-# Feedback sent by ${interaction.user}`)
            )

            .addSeparatorComponents(
                new SeparatorBuilder().setSpacing(SeparatorSpacingSize.Small)
            )

            .addMediaGalleryComponents(
                new MediaGalleryBuilder().addItems({
                    media: {
                    url: "https://cdn.discordapp.com/attachments/1477738551633514708/1530684211076399175/Screenshot_2026-07-24_081657.png?ex=6a667842&is=6a6526c2&hm=efe69f5a118f56a8fabd111b7aca811c9a9ebf0b82d27d3374f123b852c5f200" // change this with your own
                    }
                })
            )
        await fChannel.send({
            components: [feedbackContainer],      
            flags: MessageFlags.IsComponentsV2,
        });

        await interaction.reply({
            content: "Feedback sent.",
            flags: 64
        })
    }
}