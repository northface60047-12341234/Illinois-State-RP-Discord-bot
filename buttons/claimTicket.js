const {
  ButtonBuilder,
  ButtonStyle,
  ActionRowBuilder,
  MessageFlags,
} = require('discord.js');
const Ticket = require('../models/ticketSchema');

module.exports = {
  customID: 'claimTicket',
  async execute(interaction) {
    const requiredRoleId = '1476763126077849812'; // role id
    if (!interaction.guild.roles.cache.get(requiredRoleId)) {
      return interaction.reply({
        content: "The role set is currently invalid.",
      });
    }
    if (!interaction.member.roles.cache.has(requiredRoleId)) {
      return interaction.reply({
        content: 'You do not have permission to use this button.',
      });
    }

    try {
      const user = interaction.user;
      const channel = interaction.channel;

      const ticket = await Ticket.findOneAndUpdate(
        { channelId: channel.id },
        { claimedBy: user.id, claimStatus: 'claimed' },
      );

      if (!ticket) {
        return await interaction.reply({
          content: 'Ticket not found in the database.',
          ephemeral: true,
        });
      }

      const unclaimButton = new ButtonBuilder()
        .setCustomId('unclaimTicket')
        .setLabel('Unclaim')
        .setStyle(ButtonStyle.Secondary);

      const closeButton = new ButtonBuilder()
        .setCustomId('closeTicket')
        .setLabel('Close')
        .setStyle(ButtonStyle.Danger);

      const aiButton = new ButtonBuilder()
        .setCustomId('aiAnswer')
        .setLabel('Answer with AI')
        .setStyle(ButtonStyle.Primary);

      const newButtonsRow = new ActionRowBuilder().addComponents(unclaimButton, closeButton, aiButton);

      // The ticket card is Components V2 - the whole card (banner, text,
      // everything) lives in one big container that we did NOT build here.
      // Rather than reconstruct it from scratch, we reuse the existing
      // container exactly as Discord already has it, and only swap out the
      // second top-level component (the buttons row) for the new one.
      const existingContainer = interaction.message.components[0];

      await interaction.update({
        flags: MessageFlags.IsComponentsV2,
        components: [existingContainer, newButtonsRow],
      });

      await channel.send({
        content: `This ticket has been claimed by ${user}.`,
      });
    } catch (error) {
      console.error('Error claiming ticket:', error);
      if (!interaction.replied) {
        await interaction.reply({
          content: 'An error occurred while claiming the ticket.',
          ephemeral: true,
        });
      }
    }
  },
};