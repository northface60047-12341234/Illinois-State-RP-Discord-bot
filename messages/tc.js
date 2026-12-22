const {
    ContainerBuilder,
    SeparatorBuilder,
    SeparatorSpacingSize,
    TextDisplayBuilder,
    MessageFlags,
} = require('discord.js');

const requiredRoleId = '1479883903811719258'; // only staff can run this

const NEW_TOPICS = [
    'If you could design your own class, what would it be about?',
    'What is one skill you wish more people had?',
    'If you could visit any fictional world, where would you go?',
    'What is the best piece of advice you have ever received?',
    'If you had an extra hour every day, how would you spend it?',
    'What is a hobby you have always wanted to try?',
    'What is the most underrated movie or show you have seen?',
    'If you could instantly master one language, which would you pick?',
    'What is your go-to comfort food?',
    'If you could have dinner with anyone, living or fictional, who would it be?',
];

module.exports = {
    name: 'tc',

    async execute(message) {
        if (!message.member.roles.cache.has(requiredRoleId)) {
            return;
        }

        const newTopic = NEW_TOPICS[Math.floor(Math.random() * NEW_TOPICS.length)];

        const titleText = new TextDisplayBuilder().setContent(`# Topic Change`);

        const infoText = new TextDisplayBuilder().setContent(
            `The Illinois State High Ranking Team has determined that this conversation is creating unnecessary conflict and disrupting the community. This topic is now considered closed. Please change the subject immediately. Continued discussion may result in moderation action.\n\n` +
            `**New Topic:** ${newTopic}`
        );

        const container = new ContainerBuilder()
            .addTextDisplayComponents(titleText)
            .addSeparatorComponents(new SeparatorBuilder().setSpacing(SeparatorSpacingSize.Small))
            .addTextDisplayComponents(infoText);

        await message.channel.send({
            flags: MessageFlags.IsComponentsV2,
            components: [container],
        });

        await message.delete().catch(() => {});
    },
};