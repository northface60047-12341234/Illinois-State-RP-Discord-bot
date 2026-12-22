const SsuVote = require('../models/ssuvoteSchema');
const {
    ContainerBuilder,
    TextDisplayBuilder,
    SeparatorBuilder,
    MessageFlags,
} = require('discord.js');

module.exports = {
    customID: 'votes',
    async execute(interaction) {
        const voteData = await SsuVote.findOne({});
        if (!voteData) {
            return interaction.reply({ content: 'No active session vote found.', flags: MessageFlags.Ephemeral });
        }

        if (interaction.message.id !== voteData.messageId) {
            return interaction.reply({ content: 'This session vote is no longer active.', flags: MessageFlags.Ephemeral });
        }

        if (voteData.voters.length === 0) {
            return interaction.reply({ content: 'No one has voted yet.', flags: MessageFlags.Ephemeral });
        }

        let voterList = voteData.voters
            .map(id => {
                const member = interaction.guild.members.cache.get(id);
                return `**@${member?.user.tag || 'Unknown'} (${id})**`;
            })
            .join('\n');

        // Text displays are capped at 4000 characters, so trim very long lists
        if (voterList.length > 3500) {
            voterList = voterList.slice(0, 3500).split('\n').slice(0, -1).join('\n') + '\n*...and more*';
        }

        const container = new ContainerBuilder()
            .setAccentColor(0x87CEEB)
            .addTextDisplayComponents(
                new TextDisplayBuilder().setContent(`# Current Voters (${voteData.voters.length})`)
            )
            .addSeparatorComponents(new SeparatorBuilder())
            .addTextDisplayComponents(new TextDisplayBuilder().setContent(voterList))
            .addSeparatorComponents(new SeparatorBuilder())
            .addTextDisplayComponents(
                new TextDisplayBuilder().setContent(`-# Updated <t:${Math.floor(Date.now() / 1000)}:R>`)
            );

        return interaction.reply({
            flags: MessageFlags.Ephemeral | MessageFlags.IsComponentsV2,
            components: [container],
        });
    },
};