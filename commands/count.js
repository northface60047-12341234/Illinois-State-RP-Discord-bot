const {
    SlashCommandBuilder,
    EmbedBuilder,
    MessageFlags,
    TextDisplayBuilder,
    ContainerBuilder,
    SeparatorBuilder,
    SeparatorSpacingSize,
} = require('discord.js');
const counting = require('../models/countingSchema');
const { COUNTING_CHANNEL_ID, LEADERBOARD_MAX_USERS } = require('../utils/countingConfig');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('count')
        .setDescription('Counting commands')
        .addSubcommand(sub =>
            sub.setName('highscore').setDescription('Counting Highscore')
        )
        .addSubcommand(sub =>
            sub.setName('leaderboard').setDescription('Counting Leaderboard')
        ),

    async execute(interaction) {
        const sub = interaction.options.getSubcommand();

        if (sub === 'highscore') {
            await interaction.deferReply({ flags: 64 });

            const data = await counting.findOne({
                guild: interaction.guild.id,
                channel: COUNTING_CHANNEL_ID,
            });
            if (!data) {
                return interaction.editReply({
                    content: 'Whoops! Looks like noone has counted yet!',
                });
            }

            const embed = new EmbedBuilder()
                .setDescription('## 🔢  Counting Highscore')
                .setColor('#393A41')
                .addFields(
                    { name: 'Highscore', value: `${data.topScore || 0}`, inline: true },
                    {
                        name: 'Reached On',
                        value: data.topScoreDate
                            ? `<t:${Math.floor(new Date(data.topScoreDate).getTime() / 1000)}:D>`
                            : 'Unknown',
                        inline: true,
                    },
                    {
                        name: 'Ruined By',
                        value: data.topScoreRuinedBy ? `<@${data.topScoreRuinedBy}>` : 'Unknown',
                        inline: true,
                    }
                );

            return interaction.editReply({ embeds: [embed] });
        }

        if (sub === 'leaderboard') {
            await interaction.deferReply({ flags: 64 });

            const data = await counting.findOne({
                guild: interaction.guild.id,
                channel: COUNTING_CHANNEL_ID,
            });
            if (!data) {
                return interaction.editReply({
                    content: 'Whoops! Looks like noone has counted yet!',
                });
            }

            const contributors = [...data.contributors.entries()]
                .sort((a, b) => b[1] - a[1])
                .slice(0, LEADERBOARD_MAX_USERS);
            const leaderboard = contributors.length
                ? contributors
                      .map((user, index) => `**Nr. ${index + 1}!** <@${user[0]}> → ${user[1]} Counts`)
                      .join('\n')
                : 'Whoops! Looks like noone has counted yet!';

            const embed = [
                new ContainerBuilder()
                    .addTextDisplayComponents(new TextDisplayBuilder().setContent('## 🔢  Top Counters'))
                    .addSeparatorComponents(
                        new SeparatorBuilder().setSpacing(SeparatorSpacingSize.Large).setDivider(true)
                    )
                    .addTextDisplayComponents(new TextDisplayBuilder().setContent(leaderboard)),
            ];

            return interaction.editReply({
                components: embed,
                flags: [64, MessageFlags.IsComponentsV2],
            });
        }
    },
};