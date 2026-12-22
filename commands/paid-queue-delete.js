const { SlashCommandBuilder } = require('discord.js');
const PaidQueue = require('../models/PaidQueue');

const requiredRoleId = '1476763003306381322'; // only members with this role can manage the paid queue

module.exports = {
    data: new SlashCommandBuilder()
        .setName('paid-queue-delete')
        .setDescription('Delete a paid/sponsored queue entry by ID')
        .addIntegerOption(option =>
            option.setName('id').setDescription('The ID of the queue entry to delete').setRequired(true).setMinValue(1)
        ),

    async execute(interaction) {
        if (!interaction.member.roles.cache.has(requiredRoleId)) {
            return interaction.reply({
                content: 'You do not have permission to use this command.',
                flags: 64,
            });
        }

        const entryId = interaction.options.getInteger('id');

        const entry = await PaidQueue.findOneAndDelete({
            guildId: interaction.guild.id,
            entryId,
        });

        if (!entry) {
            return interaction.reply({
                content: `No queue entry found with ID #${entryId}.`,
                flags: 64,
            });
        }

        return interaction.reply({
            content: `Deleted queue entry #${entryId} (**${entry.serverName}**).`,
            flags: 64,
        });
    },
};