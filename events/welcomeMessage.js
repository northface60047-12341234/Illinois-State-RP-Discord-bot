const { Events, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');

// Fill these in with IDs from YOUR server
const WELCOME_CHANNEL_ID = '1477079146847801375';
const WELCOME_ROLE_ID = 'YOUR_AUTO_ROLE_ID_HERE'; // role given to new members automatically, leave as-is to skip
const DASHBOARD_LINK = 'https://discord.com/channels/1476760554172317776/1476768010638463116';
const MEMBER_COUNT_EMOJI = '1501004348753182781'; // e.g. '1234567890123456789' - your own custom emoji ID, or leave null to skip the emoji

module.exports = {
  name: Events.GuildMemberAdd,
  async execute(client, member) {
    try {
      const guild = member.guild;

      const welcomeChannel = await guild.channels.fetch(WELCOME_CHANNEL_ID).catch(() => null);
      if (!welcomeChannel) {
        console.error(`Welcome message not sent - could not find channel with ID ${WELCOME_CHANNEL_ID}`);
        return;
      }

      if (WELCOME_ROLE_ID && WELCOME_ROLE_ID !== 'YOUR_AUTO_ROLE_ID_HERE') {
        const role = await guild.roles.fetch(WELCOME_ROLE_ID).catch(() => null);
        if (role) {
          await member.roles.add(role).catch((err) => {
            console.error(`Could not assign role ${role.name} to ${member.user.tag}:`, err.message);
          });
        } else {
          console.error(`Welcome role ${WELCOME_ROLE_ID} not found - skipping role assignment.`);
        }
      }

      const memberCountButton = new ButtonBuilder()
        .setCustomId('member_count')
        .setLabel(guild.memberCount.toString())
        .setStyle(ButtonStyle.Secondary)
        .setDisabled(true);

      if (MEMBER_COUNT_EMOJI) {
        memberCountButton.setEmoji(MEMBER_COUNT_EMOJI);
      }

      const infoButton = new ButtonBuilder()
        .setLabel('Information')
        .setStyle(ButtonStyle.Link)
        .setURL(DASHBOARD_LINK);

      const row = new ActionRowBuilder().addComponents(memberCountButton, infoButton);

      await welcomeChannel.send({
        content: `<a:ilsrp_wave:1512427044988911688> \`-\` Welcome to **${guild.name}**, ${member}! Make sure to have fun!`,
        components: [row],
      });
    } catch (error) {
      console.error('Error sending welcome message:', error);
    }
  }
};