const {
    SlashCommandBuilder,
    ContainerBuilder,
    MediaGalleryBuilder,
    SeparatorBuilder,
    SeparatorSpacingSize,
    TextDisplayBuilder,
    MessageFlags,
} = require('discord.js');

const requiredRoleId = '1493783244984942783'; // only members with this role can run /applicationresult
const APPLICATION_RESULTS_CHANNEL_ID = '1476768681932357840'; // results always post here, regardless of where the command is run
const REAPPLY_DAYS = 3; // how many days a denied applicant has to wait before reapplying

// Must be a Discord CDN link - upload your "APPLICATIONS" banner to a channel,
// right click the image -> Copy Link, and paste it here.
const BANNER_URL = 'https://cdn.discordapp.com/attachments/1477738551633514708/1541059016745025557/image.png?ex=6a8c368d&is=6a8ae50d&hm=a4505480608c5464d9c9299dbe54a36721c10e0e80cb49b9c441bdd195e80dd4';
// Same bottom bar used across the rest of the bot's Components V2 panels.
const BOTTOM_BAR_URL = 'https://cdn.discordapp.com/attachments/1477738551633514708/1530684211076399175/Screenshot_2026-07-24_081657.png?ex=6a8c0b02&is=6a8ab982&hm=e1252e69f199f9b7ae7624ad501abf032b6c9444f1be88d1537c4fb62e9aceca';

module.exports = {
    data: new SlashCommandBuilder()
        .setName('results')
        .setDescription('Submit a staff application result for a user')
        .addUserOption(option =>
            option.setName('user').setDescription('The applicant').setRequired(true)
        )
        .addStringOption(option =>
            option
                .setName('type')
                .setDescription('What kind of application is this?')
                .setRequired(true)
                .addChoices(
                    { name: 'Staff Application', value: 'Staff Application' },
                    { name: 'High Rank Application', value: 'High Rank Application' },
                    { name: 'Ban Appeal', value: 'Ban Appeal' }
                )
        )
        .addStringOption(option =>
            option
                .setName('result')
                .setDescription('Approve or deny the application')
                .setRequired(true)
                .addChoices(
                    { name: 'Approved', value: 'Approved' },
                    { name: 'Denied', value: 'Denied' }
                )
        )
        .addStringOption(option =>
            option
                .setName('reason')
                .setDescription('Reason for this decision (sent to the applicant via DM)')
                .setRequired(true)
        ),

    async execute(interaction) {
        if (!interaction.member.roles.cache.has(requiredRoleId)) {
            return interaction.reply({
                content: 'You do not have permission to use this command.',
                flags: MessageFlags.Ephemeral,
            });
        }

        const user = interaction.options.getUser('user');
        const type = interaction.options.getString('type');
        const result = interaction.options.getString('result');
        const reason = interaction.options.getString('reason');
        const approved = result === 'Approved';

        const channel = await interaction.guild.channels.fetch(APPLICATION_RESULTS_CHANNEL_ID).catch(() => null);
        if (!channel) {
            return interaction.reply({
                content: `Could not find the application results channel (ID: ${APPLICATION_RESULTS_CHANNEL_ID}). Please check APPLICATION_RESULTS_CHANNEL_ID in this file.`,
                flags: MessageFlags.Ephemeral,
            });
        }

        await interaction.reply({
            content: `${type} result for ${user} has been submitted in ${channel}.`,
            flags: MessageFlags.Ephemeral,
        });

        // DM the applicant with the actual reason.
        const dmTitle = new TextDisplayBuilder().setContent(`# ${type} Result`);
        const dmBody = new TextDisplayBuilder().setContent(
            approved
                ? `Congratulations! Your ${type} at **${interaction.guild.name}** has been **approved**.\n\n**Reviewer notes:** ${reason}`
                : `Your ${type} at **${interaction.guild.name}** has been **denied**.\n\n**Reason:** ${reason}\n\nYou may try again in ${REAPPLY_DAYS} days.`
        );
        const dmContainer = new ContainerBuilder()
            .addTextDisplayComponents(dmTitle)
            .addTextDisplayComponents(dmBody);

        await user.send({
            flags: MessageFlags.IsComponentsV2,
            components: [dmContainer],
        }).catch(() => {});

        // Public result panel.
        const titleText = new TextDisplayBuilder().setContent(`# ${type} Result`);

        let approvedExtraLine = `Welcome back to ${interaction.guild.name}!`;
        if (type === 'Staff Application') {
            approvedExtraLine = `Congratulations on becoming an official staff member here at ${interaction.guild.name}!`;
        } else if (type === 'High Rank Application') {
            approvedExtraLine = `Congratulations on your promotion to High Rank here at ${interaction.guild.name}!`;
        }

        const bodyText = approved
            ? new TextDisplayBuilder().setContent(
                `Your ${type} has been **approved** by our application reviewers, you have been sent a direct message that includes the reason for acceptance.\n\n` +
                approvedExtraLine
            )
            : new TextDisplayBuilder().setContent(
                `Your ${type} has been **denied** by our application reviewers, you have been sent a direct message that includes the reason for denial.\n\n` +
                `You may try again in ${REAPPLY_DAYS} days and resubmit your ${type.toLowerCase()}, good luck!`
            );

        const container = new ContainerBuilder()
            .addMediaGalleryComponents(
                new MediaGalleryBuilder().addItems({ media: { url: BANNER_URL } })
            )
            .addSeparatorComponents(new SeparatorBuilder().setSpacing(SeparatorSpacingSize.Small))
            .addTextDisplayComponents(titleText)
            .addTextDisplayComponents(bodyText)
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
