const { SlashCommandBuilder } = require('discord.js');
const PaidQueue = require('../models/PaidQueue');
const { parseScheduledDate } = require('../utils/scheduleUtils');

const requiredRoleId = 'YOUR_ROLE_ID_HERE'; // only members with this role can manage the paid queue

module.exports = {
    data: new SlashCommandBuilder()
        .setName('paid-queue-edit')
        .setDescription('Edit an existing paid/sponsored queue entry')
        .addIntegerOption(option =>
            option.setName('id').setDescription('The ID of the queue entry to edit').setRequired(true).setMinValue(1)
        )
        .addUserOption(option =>
            option.setName('owner').setDescription('The owner of the advertised server').setRequired(false)
        )
        .addStringOption(option =>
            option.setName('server_name').setDescription('The name of the server being advertised').setRequired(false)
        )
        .addStringOption(option =>
            option
                .setName('type')
                .setDescription('The type of advertisement')
                .setRequired(false)
                .addChoices(
                    { name: 'SPGW', value: 'SPGW' },
                    { name: 'Paid Ad', value: 'Paid Ad' }
                )
        )
        .addStringOption(option =>
            option
                .setName('scheduled')
                .setDescription('Format: YYYY-MM-DD HH:MM, e.g. 2026-08-05 21:19 (24-hour time)')
                .setRequired(false)
        )
        .addStringOption(option =>
            option
                .setName('ping_type')
                .setDescription('Who to ping when this ad goes out')
                .setRequired(false)
                .addChoices(
                    { name: '@everyone', value: 'everyone' },
                    { name: '@here', value: 'here' },
                    { name: 'Role', value: 'role' },
                    { name: 'No Ping', value: 'none' }
                )
        )
        .addRoleOption(option =>
            option.setName('ping_role').setDescription('Role to ping (only used if ping type is "Role")').setRequired(false)
        )
        .addStringOption(option =>
            option.setName('server_link').setDescription('Optional link for the server name').setRequired(false)
        ),

    async execute(interaction) {
        if (!interaction.member.roles.cache.has(requiredRoleId)) {
            return interaction.reply({
                content: 'You do not have permission to use this command.',
                flags: 64,
            });
        }

        const entryId = interaction.options.getInteger('id');

        const entry = await PaidQueue.findOne({
            guildId: interaction.guild.id,
            entryId,
        });

        if (!entry) {
            return interaction.reply({
                content: `No queue entry found with ID #${entryId}.`,
                flags: 64,
            });
        }

        const owner = interaction.options.getUser('owner');
        const serverName = interaction.options.getString('server_name');
        const type = interaction.options.getString('type');
        const scheduledInput = interaction.options.getString('scheduled');
        const pingType = interaction.options.getString('ping_type');
        const pingRole = interaction.options.getRole('ping_role');
        const serverLink = interaction.options.getString('server_link');

        if (owner) entry.ownerId = owner.id;
        if (serverName) entry.serverName = serverName;
        if (type) entry.type = type;
        if (serverLink) entry.serverLink = serverLink;

        if (scheduledInput) {
            const scheduledAt = parseScheduledDate(scheduledInput);
            if (!scheduledAt) {
                return interaction.reply({
                    content: 'Invalid date format for `scheduled`. Use exactly `YYYY-MM-DD HH:MM` (24-hour time), e.g. `2026-08-05 21:19`.',
                    flags: 64,
                });
            }
            entry.scheduledAt = scheduledAt;
        }

        if (pingType) {
            if (pingType === 'role' && !pingRole) {
                return interaction.reply({
                    content: 'You chose "Role" as the ping type, so you also need to pick a role using the `ping_role` option.',
                    flags: 64,
                });
            }
            entry.pingType = pingType;
            entry.pingRoleId = pingType === 'role' ? pingRole.id : null;
        }

        await entry.save();

        return interaction.reply({
            content: `Updated queue entry #${entryId} (**${entry.serverName}**).`,
            flags: 64,
        });
    },
};