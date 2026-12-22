const {
  ButtonStyle,
  ActionRowBuilder,
  StringSelectMenuBuilder,
  ContainerBuilder,
  MediaGalleryBuilder,
  SeparatorBuilder,
  SeparatorSpacingSize,
  TextDisplayBuilder,
  MessageFlags,
} = require("discord.js");

const BANNER_URL = 'https://cdn.discordapp.com/attachments/1477738551633514708/1533442792682946590/image.png?ex=6a7e5923&is=6a7d07a3&hm=10e9685816250a0f30b69f6e12b7aa06179a8b2565678004c46bb35c4a0e53de';
const BOTTOM_BAR_URL = 'https://cdn.discordapp.com/attachments/1477738551633514708/1530684211076399175/Screenshot_2026-07-24_081657.png?ex=6a7e3342&is=6a7ce1c2&hm=2cd046c01b65bee8d0d04331ca076869e7cc15fc6f29ab3562a062c0b09389ae'; // must be a Discord CDN link (media.discordapp.net / cdn.discordapp.com)

module.exports = {
  name: "ticket",
  cooldown: 5,
  async execute(message) {
    await message.delete();
    const requiredRoleId = "1476762894287900753"; // role id

    if (!message.guild.roles.cache.get(requiredRoleId)) {
      return message.reply({
        content: "The role set is currently invalid.",
      });
    }
    if (!message.member.roles.cache.has(requiredRoleId)) {
      return;
    }

    const titleText = new TextDisplayBuilder().setContent(`# Support`);

    const infoText = new TextDisplayBuilder().setContent(
      `To create a support ticket, please use the buttons below. When selecting a ticket type, it is important to select the correct type for your needs. Below you can see a list of reasons to open each ticket type.\n\n` +
      `**General Tickets:**\n` +
      `- General questions\n` +
      `- Member Reports\n\n` +
      `**Internal Affairs Tickets:**\n` +
      `- Reporting Staff\n` +
      `- Reporting High Ranks\n` +
      `- Appeal Infractions/Punishments\n` +
      `- Staff Transfers\n\n` +
      `**Management Tickets:**\n` +
      `- Partnerships (100+ Members)\n` +
      `- Merges (Into Illinois)\n` +
      `- Claiming shop items\n` +
      `- Claiming prizes\n\n` +
      `**Board of Directors Support:**\n` +
      `- Management Reports\n` +
      `- Department Head Reports\n` +
      `- Board of Directors Matters\n\n` +
      `**Department Support:**\n` +
      `- Department Questions\n` +
      `- Department Reports\n` +
      `- Issues with Command`
    );

    const dropdownMenu = new StringSelectMenuBuilder()
      .setCustomId("ticketDropdown")
      .setPlaceholder("Request Assistance")
      .addOptions([
        {
          label: "General Support",
          description: 'Get general support.',
          value: 'general'
        },
        {
          label: "Internal Affairs Support",
          description: 'Get Internal Affairs support.',
          value: 'internal_affairs'
        },
        {
          label: "Management Support",
          description: 'Get Management support.',
          value: 'management'
        },
        {
          label: "Board of Directors Support",
          description: 'Get BoD support.',
          value: 'board_of_directors'
        },
        {
          label: "Department Support",
          description: 'Get Department support.',
          value: 'department'
        }
      ]);

    const row = new ActionRowBuilder().addComponents(dropdownMenu);

    const container = new ContainerBuilder()
      .addMediaGalleryComponents(
        new MediaGalleryBuilder().addItems({ media: { url: BANNER_URL } })
      )
      .addSeparatorComponents(new SeparatorBuilder().setSpacing(SeparatorSpacingSize.Small))
      .addTextDisplayComponents(titleText)
      .addTextDisplayComponents(infoText)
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
      console.error("Error sending ticket embed", error);
    }
  },
};