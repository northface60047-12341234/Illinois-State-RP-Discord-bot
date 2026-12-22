const {
  ChannelType,
  PermissionFlagsBits,
  ButtonBuilder,
  ButtonStyle,
  ActionRowBuilder,
  ContainerBuilder,
  MediaGalleryBuilder,
  SeparatorBuilder,
  SeparatorSpacingSize,
  TextDisplayBuilder,
  MessageFlags,
} = require('discord.js');
const axios = require('axios');
const Ticket = require('../models/ticketSchema');
const melonly = require('../utils/melonly');

const BANNER_URL = 'https://cdn.discordapp.com/attachments/1477738551633514708/1533442792682946590/image.png?ex=6a82f663&is=6a81a4e3&hm=16ba2def1943d34d2aaf474e0c09614253d6ebbab50526c91ef85846be2b390c';
const BOTTOM_BAR_URL = 'https://cdn.discordapp.com/attachments/1477738551633514708/1530684211076399175/Screenshot_2026-07-24_081657.png?ex=6a82d082&is=6a817f02&hm=721d959439ba4d84fd1184a2778f1b4380d1d91dc6884fb8b6a1f00d9c0b1c72'; // must be a Discord CDN link (media.discordapp.net / cdn.discordapp.com)

// Map each dropdown value to its own ping role, display label, and Discord
// channel category - each ticket type gets created under its own category.
const CATEGORY_CONFIG = {
  general: {
    label: 'General Support',
    roleId: '1476925833359790101',
    categoryId: '1537279031978758214',
  },
  internal_affairs: {
    label: 'Internal Affairs Support',
    roleId: '1476925919309463572',
    categoryId: '1537279132491194480',
  },
  management: {
    label: 'Management Support',
    roleId: '1476926014150938625',
    categoryId: '1537279206806003712',
  },
  board_of_directors: {
    label: 'Board of Directors Support',
    roleId: '1482850200866390046',
    categoryId: '1537279334841061456',
  },
  department: {
    label: 'Department Support',
    roleId: '1491980388749279282',
    categoryId: '1537279426809831474',
  },
};

async function getAccountCreatedDate(robloxId) {
  try {
    const res = await axios.get(`https://users.roblox.com/v1/users/${robloxId}`);
    return res.data.created; // ISO date string
  } catch {
    return null;
  }
}

module.exports = {
  customID: 'ticketModal',

  async execute(interaction) {
    await interaction.deferReply({ ephemeral: true });

    const category = interaction.customId.split('_').slice(1).join('_') || 'general';
    const config = CATEGORY_CONFIG[category] ?? CATEGORY_CONFIG.general;

    const inquiry = interaction.fields.getTextInputValue('inquiry');
    const guild = interaction.guild;
    const user = interaction.user;

    const robloxData = await melonly.getRobloxInfo(user.id, interaction.client);
    const hasRoblox = robloxData && robloxData.robloxId;

    let accountCreated = 'N/A';
    if (hasRoblox) {
      const created = await getAccountCreatedDate(robloxData.robloxId);
      if (created) {
        accountCreated = `<t:${Math.floor(new Date(created).getTime() / 1000)}:D>`;
      }
    }

    if (!config.categoryId || config.categoryId.startsWith('YOUR_')) {
      return interaction.editReply({
        content: `The Discord category for **${config.label}** hasn't been configured yet. Please set categoryId for "${category}" in ticketModal.js.`,
      });
    }

    const channel = await guild.channels.create({
      name: `${user.username}-ticket`,
      type: ChannelType.GuildText,
      parent: config.categoryId,
      permissionOverwrites: [
        {
          id: guild.roles.everyone.id,
          deny: [PermissionFlagsBits.ViewChannel],
        },
        {
          id: user.id,
          allow: [
            PermissionFlagsBits.ViewChannel,
            PermissionFlagsBits.SendMessages,
          ],
        },
        {
          id: config.roleId,
          allow: [
            PermissionFlagsBits.ViewChannel,
            PermissionFlagsBits.SendMessages,
          ],
        },
      ],
    });

    const ticketId = channel.id;

    const titleText = new TextDisplayBuilder().setContent(
      `# Illinois State Roleplay - ${config.label}`
    );

    const greetingText = new TextDisplayBuilder().setContent(
      `> Hey ${user}, thanks for reaching out. Our team has been notified and will assist you shortly - please share any extra details below so we can help faster.`
    );

    const robloxText = new TextDisplayBuilder().setContent(
      `## **<:roblox_logo_white:1501689185503805550> Roblox Info:**\n` +
      `\`-\` Username: ${hasRoblox ? robloxData.username : 'N/A'}\n` +
      `\`-\` Profile: ${hasRoblox ? `[View Profile](https://www.roblox.com/users/${robloxData.robloxId}/profile)` : 'N/A'}\n` +
      `\`-\` User ID: ${hasRoblox ? robloxData.robloxId : 'N/A'}\n` +
      `\`-\` Joined Roblox: ${accountCreated}`
    );

    const ticketInfoText = new TextDisplayBuilder().setContent(
      `### **Ticket Details**\n` +
      `\`Category:\`\n${config.label}\n\n` +
      `\`Inquiry:\`\n${inquiry}`
    );

    const claimButton = new ButtonBuilder()
      .setCustomId('claimTicket')
      .setLabel('Claim')
      .setStyle(ButtonStyle.Secondary);

    const closeButton = new ButtonBuilder()
      .setCustomId('closeTicket')
      .setLabel('Close')
      .setStyle(ButtonStyle.Danger);

    const aiButton = new ButtonBuilder()
      .setCustomId('aiAnswer')
      .setLabel('Answer with AI')
      .setStyle(ButtonStyle.Primary);

    const buttonsRow = new ActionRowBuilder().addComponents(claimButton, closeButton, aiButton);

    const container = new ContainerBuilder()
      .addMediaGalleryComponents(
        new MediaGalleryBuilder().addItems({ media: { url: BANNER_URL } })
      )
      .addSeparatorComponents(new SeparatorBuilder().setSpacing(SeparatorSpacingSize.Small))
      .addTextDisplayComponents(titleText)
      .addTextDisplayComponents(greetingText)
      .addSeparatorComponents(new SeparatorBuilder().setSpacing(SeparatorSpacingSize.Small))
      .addTextDisplayComponents(robloxText)
      .addSeparatorComponents(new SeparatorBuilder().setSpacing(SeparatorSpacingSize.Small))
      .addTextDisplayComponents(ticketInfoText)
      .addSeparatorComponents(new SeparatorBuilder().setSpacing(SeparatorSpacingSize.Small))
      .addMediaGalleryComponents(
        new MediaGalleryBuilder().addItems({ media: { url: BOTTOM_BAR_URL } })
      );

    const ticketMessage = await channel.send({
      content: `<@${user.id}> | <@&${config.roleId}>`,
      allowedMentions: { parse: ['roles', 'users'] },
    });

    const cardMessage = await channel.send({
      flags: MessageFlags.IsComponentsV2,
      components: [container, buttonsRow],
    });

    await Ticket.create({
      userId: user.id,
      username: user.username,
      channelId: channel.id,
      messageId: cardMessage.id,
      status: 'open',
      createdAt: new Date(),
      claimedBy: null,
      claimStatus: 'unclaimed',
      closedBy: null,
      inquiry,
      ticketId,
      type: config.label,
    });

    await interaction.editReply({
      content: `Your **${config.label}** ticket has been created — <#${channel.id}>`,
    });
  },
};