const { EmbedBuilder } = require('discord.js');
const melonly = require('../utils/melonly');
const { findJoinRequestId, acceptJoinRequest } = require('../utils/robloxGroup');

const WHITELISTED_ROLE_ID = '1491541111133704202';
const STAFF_ROLE_ID = '1476763126077849812';
const ROBLOX_GROUP_ID = '522521782';

module.exports = {
    customID: 'acceptGroupRequest',

    async execute(interaction) {
        const apiKey = process.env.ROBLOX_GROUP_API_KEY;

        const hasAccess =
            interaction.member.roles.cache.has(WHITELISTED_ROLE_ID) ||
            interaction.member.roles.cache.has(STAFF_ROLE_ID);

        if (!hasAccess) {
            return interaction.reply({
                content: 'You must have the Whitelisted Member or Staff Team role to use this.',
                flags: 64,
            });
        }

        if (!apiKey) {
            return interaction.reply({
                content: 'ROBLOX_GROUP_API_KEY is not set in the .env - this feature is not configured yet.',
                flags: 64,
            });
        }

        await interaction.deferReply({ flags: 64 });

        const robloxResult = await melonly.getRobloxInfo(interaction.user.id, interaction.client);
        const robloxId = robloxResult.robloxId ?? null;

        if (!robloxId) {
            return interaction.editReply({
                content: 'You do not have a linked Roblox account. Please verify with Melonly first.',
            });
        }

        try {
            const joinRequestId = await findJoinRequestId(ROBLOX_GROUP_ID, robloxId, apiKey);

            if (!joinRequestId) {
                const embed = new EmbedBuilder()
                    .setColor('#ED4245')
                    .setTitle('Roblox Group Acceptance')
                    .setDescription(
                        '❌ **Status:** I could not find a pending join request for your Roblox account. Make sure you requested to join the group first.'
                    )
                    .addFields(
                        { name: 'Roblox Account', value: `${robloxResult.username} (${robloxId})`, inline: true }
                    );

                return interaction.editReply({ embeds: [embed] });
            }

            await acceptJoinRequest(ROBLOX_GROUP_ID, joinRequestId, apiKey);

            const embed = new EmbedBuilder()
                .setColor('#57F287')
                .setTitle('Roblox Group Acceptance')
                .setDescription('✅ **Status:** You have been accepted into the Roblox group!')
                .addFields(
                    { name: 'Roblox Account', value: `${robloxResult.username} (${robloxId})`, inline: true }
                );

            return interaction.editReply({ embeds: [embed] });
        } catch (error) {
            console.error('Error accepting Roblox group join request:', error.response?.data || error.message);
            return interaction.editReply({
                content: 'Something went wrong trying to accept your join request. Please contact staff.',
            });
        }
    }
};