const {
    SlashCommandBuilder,
    ContainerBuilder,
    MediaGalleryBuilder,
    SeparatorBuilder,
    SeparatorSpacingSize,
    TextDisplayBuilder,
    MessageFlags,
} = require('discord.js');

const requiredRoleId = '1483571828948467853'; // only members with this role can run /trainingresult
const TRAINING_RESULTS_CHANNEL_ID = '1483563239324258304'; // results always post here, regardless of where the command is run
const BANNER_URL = 'https://cdn.discordapp.com/attachments/1477738551633514708/1540086685470167090/Screenshot_2026-08-19_203157.png?ex=6a88acff&is=6a875b7f&hm=5eba8e927e17ac811cd8cb8613900fb52fd6253368ecee7e8c649e02faaf9fb2'; // must be a Discord CDN link
const BOTTOM_BAR_URL = 'https://cdn.discordapp.com/attachments/1477738551633514708/1530684211076399175/Screenshot_2026-07-24_081657.png?ex=6a881682&is=6a86c502&hm=9f3265bdeb49275e84f7b96232551b42ec0588aef28e35c3d76b3ad4622f568d'; // must be a Discord CDN link

module.exports = {
    data: new SlashCommandBuilder()
        .setName('trainingresult')
        .setDescription('Submit staff training results for a user')
        .addUserOption(option =>
            option.setName('user').setDescription('The trainee').setRequired(true)
        )
        .addIntegerOption(option =>
            option
                .setName('quiz_score')
                .setDescription('Quiz score (out of 10)')
                .setRequired(true)
                .setMinValue(0)
                .setMaxValue(10)
        )
        .addIntegerOption(option =>
            option
                .setName('driving')
                .setDescription('Driving score (out of 20)')
                .setRequired(true)
                .setMinValue(0)
                .setMaxValue(20)
        )
        .addIntegerOption(option =>
            option
                .setName('moderation_calls')
                .setDescription('Moderation calls score (out of 20)')
                .setRequired(true)
                .setMinValue(0)
                .setMaxValue(20)
        )
        .addIntegerOption(option =>
            option
                .setName('spag_professionalism')
                .setDescription('SpaG & Professionalism score (out of 20)')
                .setRequired(true)
                .setMinValue(0)
                .setMaxValue(20)
        )
        .addStringOption(option =>
            option
                .setName('overall_result')
                .setDescription('Overall result')
                .setRequired(true)
                .addChoices(
                    { name: 'Passed', value: 'Passed' },
                    { name: 'Failed', value: 'Failed' }
                )
        )
        .addStringOption(option =>
            option
                .setName('notes')
                .setDescription('Any additional notes')
                .setRequired(false)
        ),

    async execute(interaction) {
        if (!interaction.member.roles.cache.has(requiredRoleId)) {
            return interaction.reply({
                content: 'You do not have permission to use this command.',
                flags: 64,
            });
        }

        const user = interaction.options.getUser('user');
        const quizScore = interaction.options.getInteger('quiz_score');
        const driving = interaction.options.getInteger('driving');
        const moderationCalls = interaction.options.getInteger('moderation_calls');
        const spagProfessionalism = interaction.options.getInteger('spag_professionalism');
        const overallResult = interaction.options.getString('overall_result');
        const notes = interaction.options.getString('notes') || 'No additional notes.';

        const channel = await interaction.guild.channels.fetch(TRAINING_RESULTS_CHANNEL_ID).catch(() => null);
        if (!channel) {
            return interaction.reply({
                content: `Could not find the training results channel (ID: ${TRAINING_RESULTS_CHANNEL_ID}). Please check TRAINING_RESULTS_CHANNEL_ID in this file.`,
                flags: 64,
            });
        }

        await interaction.reply({
            content: `Training results for ${user} have been submitted in ${channel}.`,
            flags: 64,
        });

        const totalPossible = 70; // 10 + 20 + 20 + 20
        const finalScore = quizScore + driving + moderationCalls + spagProfessionalism;
        const percentage = ((finalScore / totalPossible) * 100).toFixed(1);

        const titleText = new TextDisplayBuilder().setContent(`# <:ILSRP:1501004348753182781> \`-\` ILSRP Staff Training Results`);

        const summaryText = new TextDisplayBuilder().setContent(
            `You have completed the ILSRP Staff Training. Please review your results below:`
        );

        const scoresText = new TextDisplayBuilder().setContent(
            `<:ILSRP_bullet_point:1536764442589532382> **Quiz Score:** ${quizScore}/10\n` +
            `<:ILSRP_bullet_point:1536764442589532382> **Driving:** ${driving}/20\n` +
            `<:ILSRP_bullet_point:1536764442589532382> **Moderation Calls:** ${moderationCalls}/20\n` +
            `<:ILSRP_bullet_point:1536764442589532382> **SpaG & Professionalism:** ${spagProfessionalism}/20\n\n` +
            `<:ILSRP_bullet_point:1536764442589532382> **Final Score:** ${finalScore}/${totalPossible} (${percentage}%)\n` +
            `<:ILSRP_bullet_point:1536764442589532382> **Overall Result:** ${overallResult}\n` +
            `<:ILSRP_bullet_point:1536764442589532382> **Notes:** ${notes}\n\n` +
            `-# Submitted by ${interaction.user.username}`
        );

        const container = new ContainerBuilder()
            .addMediaGalleryComponents(
                new MediaGalleryBuilder().addItems({ media: { url: BANNER_URL } })
            )
            .addSeparatorComponents(new SeparatorBuilder().setSpacing(SeparatorSpacingSize.Small))
            .addTextDisplayComponents(titleText)
            .addSeparatorComponents(new SeparatorBuilder().setSpacing(SeparatorSpacingSize.Small))
            .addTextDisplayComponents(summaryText)
            .addSeparatorComponents(new SeparatorBuilder().setSpacing(SeparatorSpacingSize.Small))
            .addTextDisplayComponents(scoresText)
            .addSeparatorComponents(new SeparatorBuilder().setSpacing(SeparatorSpacingSize.Small))
            .addMediaGalleryComponents(
                new MediaGalleryBuilder().addItems({ media: { url: BOTTOM_BAR_URL } })
            );

        await channel.send({
            content: `${user}`,
            allowedMentions: { parse: ['users'] },
        });

        await channel.send({
            flags: MessageFlags.IsComponentsV2,
            components: [container],
        });
    },
};