const { EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');

module.exports = {
    customID: 'reportApprove',

    async execute(interaction, client, args) {
        const requiredRoleId = '1476763003306381322'; // role id, only staff can approve/deny
        const submitterId = args[0];

        if (!interaction.member.roles.cache.has(requiredRoleId)) {
            return interaction.reply({
                content: 'You do not have permission to approve reports.',
                flags: 64,
            });
        }

        const thread = interaction.channel; // the forum post itself
        const forumChannel = thread.parent;

        const handledTag = forumChannel.availableTags.find(tag => tag.name === 'Handled');
        if (!handledTag) {
            return interaction.reply({
                content: 'Could not find a "Handled" tag on the reports forum. Please create one first.',
                flags: 64,
            });
        }

        const existingEmbed = interaction.message.embeds[0];
        const updatedEmbed = EmbedBuilder.from(existingEmbed).setColor('#57F287');

        const disabledRow = new ActionRowBuilder().addComponents(
            new ButtonBuilder().setCustomId(`reportApprove_${submitterId}`).setLabel('Approve').setStyle(ButtonStyle.Success).setDisabled(true),
            new ButtonBuilder().setCustomId(`reportDeny_${submitterId}`).setLabel('Deny').setStyle(ButtonStyle.Danger).setDisabled(true)
        );

        await interaction.update({ embeds: [updatedEmbed], components: [disabledRow] });

        await interaction.followUp({
            content: `<@${submitterId}>, your report was approved by ${interaction.user}.`,
        });

        await thread.setAppliedTags([handledTag.id]).catch(() => {});
        await thread.setLocked(true).catch(() => {});
        await thread.setArchived(true).catch(() => {});
    }
};