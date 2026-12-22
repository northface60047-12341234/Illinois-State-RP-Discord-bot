const { EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle, ChannelType } = require('discord.js');

module.exports = {
    customID: 'reportModal',

    async execute(interaction) {
        const REPORTS_CHANNEL_ID = '1476771310280376451'; // channel id

        const reportedPlayer = interaction.fields.getTextInputValue('reportedPlayer');
        const reportReason = interaction.fields.getTextInputValue('reportReason');
        const reportEvidence = interaction.fields.getTextInputValue('reportEvidence');

        const channel = await interaction.guild.channels.fetch(REPORTS_CHANNEL_ID).catch(() => null);
        if (!channel) {
            return interaction.reply({
                content: `Could not find the reports channel (ID: ${REPORTS_CHANNEL_ID}). Please check REPORTS_CHANNEL_ID in this file.`,
                flags: 64,
            });
        }

        if (channel.type !== ChannelType.GuildForum) {
            return interaction.reply({
                content: `The channel set as REPORTS_CHANNEL_ID (${channel.name}) is not a Forum Channel. Please point it at your reports forum instead.`,
                flags: 64,
            });
        }

        const pendingTag = channel.availableTags.find(tag => tag.name === 'Pending Review');
        if (!pendingTag) {
            return interaction.reply({
                content: 'Could not find a "Pending Review" tag on the reports forum. Please create one first.',
                flags: 64,
            });
        }

        await interaction.reply({
            content: 'Your report has been submitted!',
            flags: 64,
        });

        try {
            const embed = new EmbedBuilder()
                .setColor('#242429')
                .addFields(
                    { name: 'Reported Player', value: reportedPlayer, inline: false },
                    { name: 'What They Did', value: reportReason, inline: false },
                    { name: 'Evidence', value: reportEvidence, inline: false }
                )
                .setFooter({ text: `Submitted by ${interaction.user.username}` })
                .setTimestamp();

            const approveButton = new ButtonBuilder()
                .setCustomId(`reportApprove_${interaction.user.id}`)
                .setLabel('Approve')
                .setStyle(ButtonStyle.Success);

            const denyButton = new ButtonBuilder()
                .setCustomId(`reportDeny_${interaction.user.id}`)
                .setLabel('Deny')
                .setStyle(ButtonStyle.Danger);

            const row = new ActionRowBuilder().addComponents(approveButton, denyButton);

            const thread = await channel.threads.create({
                name: `Report - ${reportedPlayer}`,
                appliedTags: [pendingTag.id],
                message: {
                    embeds: [embed],
                    components: [row],
                },
            });
        } catch (error) {
            console.error('Error creating report forum post:', error);
            await interaction.followUp({
                content: 'Your report was received, but something went wrong posting it to the forum. Please tell a staff member.',
                flags: 64,
            }).catch(() => {});
        }
    }
};