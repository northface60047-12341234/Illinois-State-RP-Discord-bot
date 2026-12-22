const { ModalBuilder, TextInputBuilder, TextInputStyle, ActionRowBuilder } = require('discord.js');

module.exports = {
    customID: 'reportSubmit',

    async execute(interaction) {
        const modal = new ModalBuilder()
            .setCustomId('reportModal')
            .setTitle('Submit Player Report');

        const playerInput = new TextInputBuilder()
            .setCustomId('reportedPlayer')
            .setLabel('Reported Player (username)')
            .setPlaceholder('Enter the username of the player you are reporting.')
            .setStyle(TextInputStyle.Short)
            .setRequired(true);

        const reasonInput = new TextInputBuilder()
            .setCustomId('reportReason')
            .setLabel('What did they do?')
            .setPlaceholder('Describe what happened in detail.')
            .setStyle(TextInputStyle.Paragraph)
            .setRequired(true);

        const evidenceInput = new TextInputBuilder()
            .setCustomId('reportEvidence')
            .setLabel('Evidence (video link)')
            .setPlaceholder('Paste a link to a video clip (Medal, Streamable, YouTube, etc.)')
            .setStyle(TextInputStyle.Short)
            .setRequired(true);

        const row1 = new ActionRowBuilder().addComponents(playerInput);
        const row2 = new ActionRowBuilder().addComponents(reasonInput);
        const row3 = new ActionRowBuilder().addComponents(evidenceInput);

        modal.addComponents(row1, row2, row3);

        await interaction.showModal(modal);
    }
};