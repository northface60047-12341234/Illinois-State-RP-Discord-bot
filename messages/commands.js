const { EmbedBuilder } = require('discord.js');

module.exports = {
    name: 'commands',
    description: 'List all available slash and prefix commands.',

    async execute(message, args, client) {
        const prefix = client.config.PREFIX;

        const slashCommands = [...client.commands.values()]
            .map(cmd => cmd.data)
            .filter(Boolean)
            .sort((a, b) => a.name.localeCompare(b.name))
            .map(data => `\`/${data.name}\` — ${data.description || 'No description'}`)
            .join('\n') || 'No slash commands loaded.';

        const prefixCommands = [...client.messages.values()]
            .sort((a, b) => a.name.localeCompare(b.name))
            .map(cmd => `\`${prefix}${cmd.name}\` — ${cmd.description || 'No description'}`)
            .join('\n') || 'No prefix commands loaded.';

        const embed = new EmbedBuilder()
            .setColor('#242429')
            .setTitle('Available Commands')
            .setDescription(
                `**Slash Commands**\n${slashCommands}\n\n` +
                `**Prefix Commands**\n${prefixCommands}`
            )
            .setFooter({ text: `${client.commands.size} slash • ${client.messages.size} prefix` });

        await message.reply({ embeds: [embed] });
    },
};