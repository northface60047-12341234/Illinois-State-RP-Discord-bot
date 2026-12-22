const { EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');
const Ticket = require('../models/ticketSchema');

module.exports = {
    name: "closerequest",
    async execute(message, args) {
        const ALLOWED_CATEGORY_ID = ['1537279031978758214', '1537279132491194480', '1537279206806003712', '1537279334841061456', '1537279426809831474']; // category ids

        if (!ALLOWED_CATEGORY_ID.includes(message.channel.parentId)) {
            return message.reply({
                content: 'This command can only be used inside a ticket channel.',
            });
        }

        const ticket = await Ticket.findOne({ channelId: message.channel.id });
        if (!ticket) {
            return message.reply({
                content: 'Could not find this ticket in the database.',
            });
        }

        if (args.length === 0) {
            return message.reply({
                content: 'You need to provide a reason. Usage: `-closerequest [reason]`',
            });
        }

        const reason = args.join(' ');

        const embed = new EmbedBuilder()
            .setColor('#FEE75C')
            .setTitle('Close Request')
            .setDescription(
                `${message.author} has requested to close this ticket.\n\n` +
                `**Reason:** ${reason}\n\n` +
                `Do you want to accept or deny this request?`
            );

        const acceptButton = new ButtonBuilder()
            .setCustomId(`closeRequestAccept_${message.author.id}`)
            .setLabel('Accept')
            .setStyle(ButtonStyle.Success);

        const denyButton = new ButtonBuilder()
            .setCustomId(`closeRequestDeny_${message.author.id}`)
            .setLabel('Deny')
            .setStyle(ButtonStyle.Danger);

        const row = new ActionRowBuilder().addComponents(acceptButton, denyButton);

        await message.channel.send({
            content: `<@${ticket.userId}>`,
            embeds: [embed],
            components: [row],
        });

        await message.delete().catch(() => {});
    }
};