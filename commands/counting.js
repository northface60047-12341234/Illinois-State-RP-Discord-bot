const { SlashCommandBuilder, PermissionFlagsBits } = require('discord.js');
const counting = require('../models/countingSchema');
const { COUNTING_CHANNEL_ID } = require('../utils/countingConfig');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('counting')
        .setDescription('Counting management')
        .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
        .addSubcommand(sub =>
            sub
                .setName('set-count')
                .setDescription('Counting Management')
                .addIntegerOption(option =>
                    option
                        .setName('score')
                        .setDescription('The new score you want to set for the counting (Ex: 500 = next number will be 501)')
                        .setRequired(true)
                        .setMinValue(0)
                )
        ),

    async execute(interaction) {
        const sub = interaction.options.getSubcommand();
        if (sub !== 'set-count') return;

        await interaction.deferReply({ flags: 64 });

        const number = interaction.options.getInteger('score');
        const nextNumber = number + 1;

        let data = await counting.findOne({
            guild: interaction.guild.id,
            channel: COUNTING_CHANNEL_ID,
        });
        if (!data) {
            data = await counting.create({
                guild: interaction.guild.id,
                channel: COUNTING_CHANNEL_ID,
            });
        }

        data.nextNumber = nextNumber;
        data.lastUser = null;
        await data.save();

        const channel = await interaction.guild.channels.fetch(COUNTING_CHANNEL_ID).catch(() => null);
        if (channel) {
            await channel.send({
                content: `**The next number is ${nextNumber}!** An administrator updated the score..`,
            });
        }

        return interaction.editReply({
            content: `Count updated successfully!`,
        });
    },
};