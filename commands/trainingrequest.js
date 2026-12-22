const {
    SlashCommandBuilder,
    ContainerBuilder,
    MediaGalleryBuilder,
    SeparatorBuilder,
    SeparatorSpacingSize,
    TextDisplayBuilder,
    MessageFlags,
} = require('discord.js');

const requiredRoleId = '1477290099627659424'; // only members with this role can run /trainingrequest
const TRAINING_CHANNEL_ID = '1483562801581523045'; // requests always post here, regardless of where the command is run
const STAFF_TRAINER_ROLE_ID = '1483571828948467853'; // role pinged in the request
const BOTTOM_BAR_URL = 'https://cdn.discordapp.com/attachments/1477738551633514708/1530684211076399175/Screenshot_2026-07-24_081657.png?ex=6a881682&is=6a86c502&hm=9f3265bdeb49275e84f7b96232551b42ec0588aef28e35c3d76b3ad4622f568d'; // must be a Discord CDN link (media.discordapp.net / cdn.discordapp.com)

module.exports = {
    data: new SlashCommandBuilder()
        .setName('trainingrequest')
        .setDescription('Submit a staff training request')
        .addStringOption(option =>
            option
                .setName('training_type')
                .setDescription('What type of training do you need?')
                .setRequired(true)
                .addChoices(
                    { name: 'Ride Along', value: 'Ride Along' },
                    { name: 'Quiz', value: 'Quiz' },
                    { name: 'Full Training', value: 'Full Training' }
                )
        )
        .addStringOption(option =>
            option
                .setName('availability')
                .setDescription('When are you available?')
                .setRequired(true)
        ),

    async execute(interaction) {
        if (!interaction.member.roles.cache.has(requiredRoleId)) {
            return interaction.reply({
                content: 'You do not have permission to use this command.',
                flags: 64,
            });
        }

        const trainingType = interaction.options.getString('training_type');
        const availability = interaction.options.getString('availability');

        const channel = await interaction.guild.channels.fetch(TRAINING_CHANNEL_ID).catch(() => null);
        if (!channel) {
            return interaction.reply({
                content: `Could not find the training request channel (ID: ${TRAINING_CHANNEL_ID}). Please check TRAINING_CHANNEL_ID in this file.`,
                flags: 64,
            });
        }

        await interaction.reply({
            content: `Your training request has been submitted in ${channel}.`,
            flags: 64,
        });

        // Components V2 messages can't have a top-level "content" field, so the ping
        // has to be its own TextDisplayBuilder inside the container rather than a
        // separate channel.send() call.
        const pingText = new TextDisplayBuilder().setContent(
            `${interaction.user} <@&${STAFF_TRAINER_ROLE_ID}>`
        );

        const titleText = new TextDisplayBuilder().setContent(`# <:ILSRP:1501004348753182781> \`-\` Training Request`);

        const infoText = new TextDisplayBuilder().setContent(
            `<:ILSRP_bullet_point:1536764442589532382> **Requested By:** ${interaction.user}\n` +
            `<:ILSRP_bullet_point:1536764442589532382> **Training Type:** ${trainingType}\n` +
            `<:ILSRP_bullet_point:1536764442589532382> **Availability:** ${availability}`
        );

        const container = new ContainerBuilder()
            .addTextDisplayComponents(pingText)
            .addSeparatorComponents(new SeparatorBuilder().setSpacing(SeparatorSpacingSize.Small))
            .addTextDisplayComponents(titleText)
            .addSeparatorComponents(new SeparatorBuilder().setSpacing(SeparatorSpacingSize.Small))
            .addTextDisplayComponents(infoText)
            .addSeparatorComponents(new SeparatorBuilder().setSpacing(SeparatorSpacingSize.Small))
            .addMediaGalleryComponents(
                new MediaGalleryBuilder().addItems({ media: { url: BOTTOM_BAR_URL } })
            );

        const message = await channel.send({
            flags: MessageFlags.IsComponentsV2,
            allowedMentions: { parse: ['users', 'roles'] },
            components: [container],
        });

        await message.startThread({
            name: `Training Discussion - ${interaction.user.username}`,
            autoArchiveDuration: 1440,
        }).catch((err) => {
            console.error('Could not create training request thread:', err.message);
        });
    },
};