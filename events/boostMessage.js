const {
  Events,
  ContainerBuilder,
  MediaGalleryBuilder,
  SeparatorBuilder,
  TextDisplayBuilder,
  MessageFlags,
} = require('discord.js');
const { BOOST_CHANNEL_ID, BOTTOM_BAR_URL } = require('../utils/boosterConfig');

module.exports = {
  name: Events.GuildMemberUpdate,
  async execute(client, oldMember, newMember) {
    try {
      // Only fire the moment someone *starts* boosting, not on every profile update.
      const justStartedBoosting = !oldMember.premiumSince && newMember.premiumSince;
      if (!justStartedBoosting) return;

      const channel = await newMember.guild.channels.fetch(BOOST_CHANNEL_ID).catch(() => null);
      if (!channel) {
        console.error(`Boost message not sent - could not find channel with ID ${BOOST_CHANNEL_ID}`);
        return;
      }

      const prefix = client.config.PREFIX || '-';

      const titleText = new TextDisplayBuilder().setContent('# Thank you for boosting!');

      const bodyText = new TextDisplayBuilder().setContent(
        `Thank you ${newMember} for boosting **${newMember.guild.name}**. Your support helps us unlock perks for our server!`
      );

      const perksHintText = new TextDisplayBuilder().setContent(
        `Use \`${prefix}perks\` to view the current booster perks.`
      );

      const container = new ContainerBuilder()
        .addTextDisplayComponents(titleText)
        .addTextDisplayComponents(bodyText)
        .addSeparatorComponents(new SeparatorBuilder())
        .addTextDisplayComponents(perksHintText)
        .addSeparatorComponents(new SeparatorBuilder())
        .addMediaGalleryComponents(
          new MediaGalleryBuilder().addItems({ media: { url: BOTTOM_BAR_URL } })
        );

      await channel.send({
        flags: MessageFlags.IsComponentsV2,
        components: [container],
      });
    } catch (error) {
      console.error('Error sending boost thank-you message:', error);
    }
  },
};