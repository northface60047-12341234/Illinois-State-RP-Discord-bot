const {
  ContainerBuilder,
  TextDisplayBuilder,
  MessageFlags,
} = require('discord.js');

const ALLOWED_ROLE_ID = '1476763126077849812'; // Replace with the actual role ID that should have permission to use the rename command
const ALLOWED_CATEGORIES = ['1537279031978758214', '1537279132491194480', '1537279206806003712', '1537279334841061456', '1537279426809831474']; // Replace with the actual category IDs where this command can be used

module.exports = {
  name: 'rename',
  description: 'Rename a ticket channel',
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

    // Check if a new name was provided
    const newName = args.join(' ');
    if (!newName) {
      return message.reply('The correct usage is `-rename [name]`.').catch(() => null); // If `-` is not the prefix, adjust this message accordingly
    }

    try {
      const oldName = channel.name;

      // Rename the channel
      await channel.setName(newName);

      // Create success message with v2 components
      const components = [
        new ContainerBuilder().addTextDisplayComponents(
          new TextDisplayBuilder().setContent(`Successfully renamed <#${channel.id}> from \`${oldName}\` to \`${newName}\`.`)
        ),
      ];

      await message.reply({
        flags: MessageFlags.IsComponentsV2,
        components,
      }).catch(() => null);
    } catch (error) {
      console.error('Error renaming channel:', error);
      return message.reply('Failed to rename the channel. Make sure I have the proper permissions.').catch(() => null);
    }
  },
};