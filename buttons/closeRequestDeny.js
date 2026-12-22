const { ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');

module.exports = {
    customID: 'closeRequestDeny',

    async execute(interaction, client, args) {
        const requiredRoleId = '1476763202875428985'; // role id, only staff can accept/deny
        const requesterId = args[0];

        if (!interaction.member.roles.cache.has(requiredRoleId)) {
            return interaction.reply({
                content: 'You do not have permission to deny close requests.',
                flags: 64,
            });
        }

        const disabledRow = new ActionRowBuilder().addComponents(
            new ButtonBuilder().setCustomId(`closeRequestAccept_${requesterId}`).setLabel('Accept').setStyle(ButtonStyle.Success).setDisabled(true),
            new ButtonBuilder().setCustomId(`closeRequestDeny_${requesterId}`).setLabel('Deny').setStyle(ButtonStyle.Danger).setDisabled(true)
        );

        await interaction.update({ components: [disabledRow] });

        await interaction.followUp({
            content: `<@${requesterId}>, ${interaction.user} denied your close request.`,
        });
    }
};