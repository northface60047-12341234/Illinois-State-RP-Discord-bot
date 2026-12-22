const {
  ContainerBuilder,
  TextDisplayBuilder,
  MessageFlags,
} = require('discord.js');

const ALLOWED_ROLE_ID = '1476763126077849812';
const ALLOWED_CATEGORIES = ['1537279031978758214', '1537279132491194480', '1537279206806003712', '1537279334841061456', '1537279426809831474']; // Replace with actual allowed category IDs

module.exports = {
  name: 'remove',
  description: 'Remove a user or role from a ticket channel',
  async execute(message, args) {
    // Check if user has the required role
    if (!message.member?.roles.cache.has(ALLOWED_ROLE_ID)) {
      return message.reply('You do not have permission to use this command.').catch(() => null);
    }

    // Check if the command is used in an allowed category
    const channel = message.channel;
    if (!channel.parent || !ALLOWED_CATEGORIES.includes(channel.parentId)) {
      return message.reply('This command can only be used in specific ticket categories.').catch(() => null);
    }

    // Check if a target was provided
    const targetInput = args[0];
    if (!targetInput) {
      return message.reply('The correct usage is `-remove [user/role]`.').catch(() => null); // If `-` is not the prefix, adjust the usage message accordingly.
    }

    try {
      let targetId = null;
      let targetName = null;
      let targetType = null; // 'user' or 'role'

      // Check if it's a user mention
      if (message.mentions.users.size > 0) {
        const user = message.mentions.users.first();
        targetId = user.id;
        targetName = user.username;
        targetType = 'user';
      }
      // Check if it's a role mention
      else if (message.mentions.roles.size > 0) {
        const role = message.mentions.roles.first();
        targetId = role.id;
        targetName = role.name;
        targetType = 'role';
      }
      // Check if it's a numeric ID
      else if (/^\d+$/.test(targetInput)) {
        try {
          // Try to fetch as user first
          const user = await message.client.users.fetch(targetInput);
          targetId = user.id;
          targetName = user.username;
          targetType = 'user';
        } catch (err) {
          // If not a user, try to fetch as role
          const role = message.guild.roles.cache.get(targetInput);
          if (role) {
            targetId = role.id;
            targetName = role.name;
            targetType = 'role';
          } else {
            return message.reply('Invalid user or role ID.').catch(() => null);
          }
        }
      } else {
        return message.reply('Invalid user or role mention/ID.').catch(() => null);
      }

      // Set deny permissions for the channel
      await channel.permissionOverwrites.edit(targetId, {
        ViewChannel: false,
      });

      // If removing a role, also deny access for all members with that role
      if (targetType === 'role') {
        const role = message.guild.roles.cache.get(targetId);
        if (role) {
          const membersWithRole = role.members;
          for (const [memberId, member] of membersWithRole) {
            try {
              await channel.permissionOverwrites.edit(memberId, {
                ViewChannel: false,
              });
            } catch (err) {
              console.error(`Failed to deny access for member ${memberId}:`, err);
            }
          }
        }
      }

      // Create success message with v2 components
      const components = [
        new ContainerBuilder().addTextDisplayComponents(
          new TextDisplayBuilder().setContent(`Successfully removed ${targetType === 'user' ? `<@${targetId}>` : `<@&${targetId}>`} from <#${channel.id}>.`)
        ),
      ];

      await message.reply({
        flags: MessageFlags.IsComponentsV2,
        components,
      }).catch(() => null);
    } catch (error) {
      console.error('Error removing from channel:', error);
      return message.reply('Failed to remove the user or role from the channel. Make sure I have the proper permissions.').catch(() => null);
    }
  },
};