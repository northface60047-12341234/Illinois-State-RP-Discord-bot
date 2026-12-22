const {
  ModalBuilder,
  TextInputBuilder,
  TextInputStyle,
  ActionRowBuilder,
} = require('discord.js');

module.exports = {
  customID: 'ticketDropdown',

  async execute(interaction) {
    const category = interaction.values[0]; // e.g. "general", "internal_affairs", etc.

    const modal = new ModalBuilder()
      .setCustomId(`ticketModal_${category}`)
      .setTitle('Support Ticket Inquiry');

    const inquiryInput = new TextInputBuilder()
      .setCustomId('inquiry')
      .setLabel('Inquiry')
      .setPlaceholder('Please describe what issue you need help with.')
      .setStyle(TextInputStyle.Paragraph)
      .setRequired(true);

    const row = new ActionRowBuilder().addComponents(inquiryInput);
    modal.addComponents(row);

    await interaction.showModal(modal);
  },
};