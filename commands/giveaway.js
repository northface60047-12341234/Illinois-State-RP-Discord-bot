const {
    SlashCommandBuilder,
    EmbedBuilder,
    ActionRowBuilder,
    ButtonBuilder,
    ButtonStyle,
} = require('discord.js');
const Giveaway = require('../models/giveawaySchema');
const { ParseDurationString } = require('../utils/ParseDuration');
const { pickWinners, endGiveaway } = require('../utils/giveawayUtils');

const requiredRoleId = '1476763003306381322'; // only members with this role can create/end/reroll giveaways
const GIVEAWAY_ROLE_ID = '1491047785301282876'; // role pinged when "Giveaway Role" is chosen as the ping type
const GIVEAWAY_CHANNEL_ID = '1476776409866178622'; // giveaways always post here, regardless of where the command is run

function generateGiveawayId() {
    return Math.random().toString(36).substring(2, 6).toUpperCase();
}

module.exports = {
    data: new SlashCommandBuilder()
        .setName('giveaway')
        .setDescription('Giveaway commands')
        .addSubcommand(sub =>
            sub
                .setName('create')
                .setDescription('Start a new giveaway')
                .addStringOption(option =>
                    option.setName('prize').setDescription('What are you giving away?').setRequired(true)
                )
                .addStringOption(option =>
                    option
                        .setName('duration')
                        .setDescription('How long the giveaway runs (e.g. 2h 30m, 1d, 45s)')
                        .setRequired(true)
                )
                .addIntegerOption(option =>
                    option
                        .setName('winners')
                        .setDescription('How many winners')
                        .setRequired(true)
                        .setMinValue(1)
                )
                .addStringOption(option =>
                    option
                        .setName('ping_type')
                        .setDescription('Who to ping when the giveaway starts (@everyone and @here are only for SPGW)')
                        .setRequired(true)
                        .addChoices(
                            { name: 'Giveaway Role', value: 'role' },
                            { name: '@everyone', value: 'everyone' },
                            { name: '@here', value: 'here' },
                            { name: 'No Ping', value: 'none' }
                        )
                )
        )
        .addSubcommand(sub =>
            sub
                .setName('end')
                .setDescription('End a giveaway early')
                .addStringOption(option =>
                    option.setName('giveaway_id').setDescription('The giveaway ID').setRequired(true)
                )
        )
        .addSubcommand(sub =>
            sub
                .setName('reroll')
                .setDescription('Reroll the winner(s) of an ended giveaway')
                .addStringOption(option =>
                    option.setName('giveaway_id').setDescription('The giveaway ID').setRequired(true)
                )
        ),

    async execute(interaction) {
        if (!interaction.member.roles.cache.has(requiredRoleId)) {
            return interaction.reply({
                content: 'You do not have permission to use this command.',
                flags: 64,
            });
        }

        const sub = interaction.options.getSubcommand();

        if (sub === 'create') {
            const prize = interaction.options.getString('prize');
            const durationInput = interaction.options.getString('duration');
            const winnerCount = interaction.options.getInteger('winners');
            const pingType = interaction.options.getString('ping_type');

            let durationMs;
            try {
                durationMs = ParseDurationString(durationInput);
            } catch (err) {
                return interaction.reply({
                    content: `Invalid duration: ${err.message}`,
                    flags: 64,
                });
            }

            const giveawayChannel = await interaction.guild.channels.fetch(GIVEAWAY_CHANNEL_ID).catch(() => null);
            if (!giveawayChannel) {
                return interaction.reply({
                    content: `Could not find the giveaway channel (ID: ${GIVEAWAY_CHANNEL_ID}). Please check GIVEAWAY_CHANNEL_ID in this file.`,
                    flags: 64,
                });
            }

            await interaction.reply({
                content: `Giveaway for **${prize}** created in ${giveawayChannel}.`,
                flags: 64,
            });

            const giveawayId = generateGiveawayId();
            const endsAt = new Date(Date.now() + durationMs);
            const endTimestamp = Math.floor(endsAt.getTime() / 1000);

            let pingText = '';
            if (pingType === 'everyone') pingText = '@everyone';
            else if (pingType === 'here') pingText = '@here';
            else if (pingType === 'role') pingText = `<@&${GIVEAWAY_ROLE_ID}>`;

            const embed = new EmbedBuilder()
                .setColor('#242429')
                .setTitle(`<:giveaway:1509562015851741276> ${prize}`)
                .setDescription(
                    `${pingText ? pingText + '\n' : ''}` +
                    `Giveaway ID: ${giveawayId}\n\n` +
                    `**Duration:** ends <t:${endTimestamp}:R> (<t:${endTimestamp}:f>)\n` +
                    `**Entries:** 0\n` +
                    `**Winners:** ${winnerCount}\n` +
                    `**Hosted by:** <@${interaction.user.id}>`
                );

            const joinButton = new ButtonBuilder()
                .setCustomId(`giveawayJoin_${giveawayId}`)
                .setLabel('Join')
                .setStyle(ButtonStyle.Primary);

            const entriesButton = new ButtonBuilder()
                .setCustomId(`giveawayEntries_${giveawayId}`)
                .setLabel('0')
                .setStyle(ButtonStyle.Secondary)
                .setDisabled(true);

            const row = new ActionRowBuilder().addComponents(joinButton, entriesButton);

            const message = await giveawayChannel.send({
                content: pingText || undefined,
                embeds: [embed],
                components: [row],
            });

            await Giveaway.create({
                giveawayId,
                guildId: interaction.guild.id,
                channelId: giveawayChannel.id,
                messageId: message.id,
                prize,
                winnerCount,
                hostedBy: interaction.user.id,
                endsAt,
            });

            return;
        }

        if (sub === 'end') {
            const giveawayId = interaction.options.getString('giveaway_id');

            const giveaway = await Giveaway.findOne({
                giveawayId,
                guildId: interaction.guild.id,
            });

            if (!giveaway) {
                return interaction.reply({
                    content: `No giveaway found with ID \`${giveawayId}\`.`,
                    flags: 64,
                });
            }
            if (giveaway.ended) {
                return interaction.reply({
                    content: `That giveaway has already ended.`,
                    flags: 64,
                });
            }

            await interaction.reply({
                content: `Giveaway for **${giveaway.prize}** ended.`,
                flags: 64,
            });

            await endGiveaway(interaction.client, giveaway);
            return;
        }

        if (sub === 'reroll') {
            const giveawayId = interaction.options.getString('giveaway_id');

            const giveaway = await Giveaway.findOne({
                giveawayId,
                guildId: interaction.guild.id,
            });

            if (!giveaway) {
                return interaction.reply({
                    content: `No giveaway found with ID \`${giveawayId}\`.`,
                    flags: 64,
                });
            }
            if (!giveaway.ended) {
                return interaction.reply({
                    content: `That giveaway hasn't ended yet.`,
                    flags: 64,
                });
            }
            if (giveaway.entrants.length === 0) {
                return interaction.reply({
                    content: `That giveaway had no entrants to reroll from.`,
                    flags: 64,
                });
            }

            await interaction.reply({
                content: `Giveaway for **${giveaway.prize}** rerolled.`,
                flags: 64,
            });

            giveaway.winners = pickWinners(giveaway.entrants, giveaway.winnerCount);
            await giveaway.save();

            const channel = await interaction.guild.channels.fetch(giveaway.channelId).catch(() => null);
            if (channel) {
                const winnerMentions = giveaway.winners.map(id => `<@${id}>`).join(', ');
                await channel.send({
                    content: `Congratulations ${winnerMentions}! You have won **${giveaway.prize}**!`,
                });
            }
            return;
        }
    },
};