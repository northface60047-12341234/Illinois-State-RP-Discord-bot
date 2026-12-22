const {
  ButtonBuilder,
  ButtonStyle,
  ActionRowBuilder,
  ContainerBuilder,
  SeparatorBuilder,
  TextDisplayBuilder,
  MessageFlags,
} = require('discord.js');
const melonly = require('../utils/melonly');

// Where the "Change Account" button sends people to (re)link their Roblox
// account through Melonly. Melonly's linking flow lives on their side (web
// dashboard / their own bot's /verify command) - point this at whatever
// your server actually uses, e.g. your Melonly server's verify page.
const MELONLY_VERIFY_URL = 'https://melonly.com/verify/7433123023915323392/7437829895834570752';

module.exports = {
  customID: 'beginVerification',

  async execute(interaction) {
    await interaction.deferReply({ flags: MessageFlags.Ephemeral });

    const robloxResult = await melonly.getRobloxInfo(interaction.user.id, interaction.client);
    const robloxId = robloxResult.robloxId ?? null;
    const username = robloxResult.username ?? null;

    const relinkButton = new ButtonBuilder()
      .setLabel('Change Account')
      .setStyle(ButtonStyle.Link)
      .setURL(MELONLY_VERIFY_URL);

    if (!robloxId) {
      const titleText = new TextDisplayBuilder().setContent('# Roblox Verification');
      const bodyText = new TextDisplayBuilder().setContent(
        `You do not have a Roblox account linked through Melonly yet.\n\n` +
        `Click **Link Account** below to verify with Melonly, then come back and press **Begin Verification** again.`
      );

      const row = new ActionRowBuilder().addComponents(
        new ButtonBuilder()
          .setLabel('Link Account')
          .setStyle(ButtonStyle.Link)
          .setURL(MELONLY_VERIFY_URL)
      );

      const container = new ContainerBuilder()
        .addTextDisplayComponents(titleText)
        .addTextDisplayComponents(bodyText)
        .addSeparatorComponents(new SeparatorBuilder())
        .addActionRowComponents(row);

      return interaction.editReply({
        flags: MessageFlags.IsComponentsV2,
        components: [container],
      });
    }

    const titleText = new TextDisplayBuilder().setContent('# Roblox Verification');
    const bodyText = new TextDisplayBuilder().setContent(
      `You **already** have the Roblox account <:link_logo:1501324834150416417> **${username}** linked through Melonly.`
    );
    const instructionsText = new TextDisplayBuilder().setContent(
      `To switch to a different account, click **Change Account**.\n` +
      `To continue using your current account, click **Continue**.`
    );

    const continueButton = new ButtonBuilder()
      .setCustomId(`confirmVerification_${robloxId}`)
      .setLabel('Continue')
      .setStyle(ButtonStyle.Success);

    const row = new ActionRowBuilder().addComponents(relinkButton, continueButton);

    const container = new ContainerBuilder()
      .addTextDisplayComponents(titleText)
      .addTextDisplayComponents(bodyText)
      .addSeparatorComponents(new SeparatorBuilder())
      .addTextDisplayComponents(instructionsText)
      .addSeparatorComponents(new SeparatorBuilder())
      .addActionRowComponents(row);

    await interaction.editReply({
      flags: MessageFlags.IsComponentsV2,
      components: [container],
    });
  },
};