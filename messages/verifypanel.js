const {
  ButtonBuilder,
  ButtonStyle,
  ActionRowBuilder,
  ContainerBuilder,
  MediaGalleryBuilder,
  SeparatorBuilder,
  SeparatorSpacingSize,
  TextDisplayBuilder,
  MessageFlags,
} = require("discord.js");

// Reuse the same top/bottom bars used elsewhere in the bot (see
// messages/ticket.js) so every Components V2 panel looks consistent.
// Swap these for a dedicated "Verification" banner if you have one.
const BANNER_URL = 'https://cdn.discordapp.com/attachments/1477738551633514708/1540695006203871312/Screenshot_2026-07-05_204211.png?ex=6a8ae38a&is=6a89920a&hm=9f952969f5ed1f1fb28d587083f1c9a389b0f2e566efd0f594ca6e0b43678bdf';
const BOTTOM_BAR_URL = 'https://cdn.discordapp.com/attachments/1477738551633514708/1530684211076399175/Screenshot_2026-07-24_081657.png?ex=6a8ab982&is=6a896802&hm=d799b84f115df85260eb99f38668fb2d793483323c9be79c46ff9c868ba2935c';

module.exports = {
  name: "verifypanel",
  cooldown: 5,
  async execute(message) {
    await message.delete().catch(() => {});
    const requiredRoleId = "1476762894287900753"; // staff role id - change if needed

    if (!message.member.roles.cache.has(requiredRoleId)) {
      return;
    }

    const titleText = new TextDisplayBuilder().setContent(`# Verification`);

    const infoText = new TextDisplayBuilder().setContent(
      `To ensure a seamless experience and allow our systems to properly integrate with your account, all members must complete our verification process before accessing our full resources and services.`
    );

    const verifyLabel = new TextDisplayBuilder().setContent(
      `Verify using the button here:`
    );

    const verifyButton = new ButtonBuilder()
      .setCustomId("beginVerification")
      .setLabel("Begin Verification")
      .setStyle(ButtonStyle.Secondary);

    const row = new ActionRowBuilder().addComponents(verifyButton);

    const container = new ContainerBuilder()
      .addMediaGalleryComponents(
        new MediaGalleryBuilder().addItems({ media: { url: BANNER_URL } })
      )
      .addSeparatorComponents(new SeparatorBuilder().setSpacing(SeparatorSpacingSize.Small))
      .addTextDisplayComponents(titleText)
      .addTextDisplayComponents(infoText)
      .addSeparatorComponents(new SeparatorBuilder().setSpacing(SeparatorSpacingSize.Small))
      .addTextDisplayComponents(verifyLabel)
      .addActionRowComponents(row)
      .addSeparatorComponents(new SeparatorBuilder().setSpacing(SeparatorSpacingSize.Small))
      .addMediaGalleryComponents(
        new MediaGalleryBuilder().addItems({ media: { url: BOTTOM_BAR_URL } })
      );

    try {
      await message.channel.send({
        flags: MessageFlags.IsComponentsV2,
        components: [container],
      });
    } catch (error) {
      console.error("Error sending verification panel", error);
    }
  },
};