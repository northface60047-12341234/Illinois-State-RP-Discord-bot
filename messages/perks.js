const {
  ContainerBuilder,
  MediaGalleryBuilder,
  SeparatorBuilder,
  TextDisplayBuilder,
  MessageFlags,
} = require('discord.js');
const { BOOSTER_PERKS, BOTTOM_BAR_URL } = require('../utils/boosterConfig');

module.exports = {
  name: 'perks',
  cooldown: 5,
  async execute(message) {
    const titleText = new TextDisplayBuilder().setContent('# Booster Perks');

    const introText = new TextDisplayBuilder().setContent(
      `Current booster perks for **${message.guild.name}**:`
    );

    const perksList = new TextDisplayBuilder().setContent(
      BOOSTER_PERKS.map((perk) => `- ${perk}`).join('\n')
    );

    const container = new ContainerBuilder()
      .addTextDisplayComponents(titleText)
      .addTextDisplayComponents(introText)
      .addSeparatorComponents(new SeparatorBuilder())
      .addTextDisplayComponents(perksList)
      .addSeparatorComponents(new SeparatorBuilder())
      .addMediaGalleryComponents(
        new MediaGalleryBuilder().addItems({ media: { url: BOTTOM_BAR_URL } })
      );

    try {
      await message.channel.send({
        flags: MessageFlags.IsComponentsV2,
        components: [container],
      });
    } catch (error) {
      console.error('Error sending booster perks message:', error);
    }
  },
};