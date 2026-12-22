const {
  ModalBuilder,
  TextInputBuilder,
  TextInputStyle,
  ActionRowBuilder,
} = require('discord.js');

module.exports = {
  customID: 'closeTicket',

  async execute(interaction) {
    const requiredRoleId = '1476763126077849812';

    if (!interaction.member.roles.cache.has(requiredRoleId)) {
      return interaction.reply({
        content: 'You do not have permission to close tickets.',
        ephemeral: true,
      });
    }

    const modal = new ModalBuilder()
      .setCustomId('closeTicketModal')
      .setTitle('Close Ticket');

    const reasonInput = new TextInputBuilder()
      .setCustomId('closeReason')
      .setLabel('Reason for closing the ticket')
      .setStyle(TextInputStyle.Paragraph)
      .setPlaceholder('Enter the reason here...')
      .setRequired(false);

    modal.addComponents(
      new ActionRowBuilder().addComponents(reasonInput)
    );

    await interaction.showModal(modal);
  },
};