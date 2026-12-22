const { ButtonBuilder, ActionRowBuilder, ButtonStyle, EmbedBuilder } = require('discord.js');
const Giveaway = require('../models/giveawaySchema');

module.exports = {
    customID: 'giveawayJoin',

    async execute(interaction, client, args) {
        const giveawayId = args[0];

        const giveaway = await Giveaway.findOne({
            giveawayId,
            guildId: interaction.guild.id,
        });

        if (!giveaway || giveaway.ended) {
            return interaction.reply({
                content: 'This giveaway has ended.',
                flags: 64,
            });
        }

        const alreadyEntered = giveaway.entrants.includes(interaction.user.id);

        if (alreadyEntered) {
            giveaway.entrants = giveaway.entrants.filter(id => id !== interaction.user.id);
        } else {
            giveaway.entrants.push(interaction.user.id);
        }
        await giveaway.save();

        const joinButton = new ButtonBuilder()
            .setCustomId(`giveawayJoin_${giveawayId}`)
            .setLabel('Join')
            .setStyle(ButtonStyle.Primary);

        const entriesButton = new ButtonBuilder()
            .setCustomId(`giveawayEntries_${giveawayId}`)
            .setLabel(`${giveaway.entrants.length}`)
            .setStyle(ButtonStyle.Secondary)
            .setDisabled(true);

        const row = new ActionRowBuilder().addComponents(joinButton, entriesButton);

        // Rebuild the embed with the live entry count. We clone the message's
        // existing embed rather than reconstructing it from scratch, so the
        // ping text / title / everything else stays exactly as it was posted -
        // only the "Entries" line gets swapped out.
        const existingEmbed = interaction.message.embeds[0];
        let updatedEmbeds = interaction.message.embeds;

        if (existingEmbed) {
            const newDescription = existingEmbed.description.replace(
                /\*\*Entries:\*\* \d+/,
                `**Entries:** ${giveaway.entrants.length}`
            );

            const rebuiltEmbed = EmbedBuilder.from(existingEmbed).setDescription(newDescription);
            updatedEmbeds = [rebuiltEmbed];
        }

        await interaction.update({ embeds: updatedEmbeds, components: [row] });

        await interaction.followUp({
            content: alreadyEntered
                ? 'You have left the giveaway.'
                : 'You have entered the giveaway! Good luck!',
            flags: 64,
        });
    },
};