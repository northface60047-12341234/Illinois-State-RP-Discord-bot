const { SlashCommandBuilder, MessageFlags } = require('discord.js');
const { ensureAccess } = require('../utils/botControlConfig');

const USER_OPTIONS = ['user', 'user2', 'user3', 'user4', 'user5'];

module.exports = {
    data: (() => {
        const builder = new SlashCommandBuilder()
            .setName('dm')
            .setDescription('Send a direct message from the bot to selected members.')
            .addStringOption(option =>
                option
                    .setName('message')
                    .setDescription('The message to send')
                    .setMaxLength(1800)
                    .setRequired(true)
            );

        USER_OPTIONS.forEach((name, index) => {
            builder.addUserOption(option =>
                option
                    .setName(name)
                    .setDescription(index === 0 ? 'Who to DM' : 'Another person to DM (optional)')
                    .setRequired(index === 0)
            );
        });

        return builder;
    })(),

    async execute(interaction) {
        if (!(await ensureAccess(interaction))) return;

        const text = interaction.options.getString('message');

        // Collect every selected user, dropping duplicates.
        const selected = USER_OPTIONS.map((name) => interaction.options.getUser(name)).filter(Boolean);
        const users = [...new Map(selected.map((u) => [u.id, u])).values()];

        await interaction.deferReply({ flags: MessageFlags.Ephemeral });

        const sent = [];
        const failed = [];

        for (const user of users) {
            if (user.bot) {
                failed.push(`${user} (bots can't be DMed)`);
                continue;
            }

            try {
                await user.send({
                    content: `${text}\n\n-# Sent from ${interaction.guild.name}`,
                    allowedMentions: { parse: [] },
                });
                sent.push(`${user}`);
            } catch (err) {
                failed.push(`${user} (${err.code === 50007 ? 'their DMs are closed' : 'could not be sent'})`);
            }
        }

        const lines = [];
        if (sent.length) lines.push(`Sent to ${sent.join(', ')}.`);
        if (failed.length) lines.push(`Couldn't DM: ${failed.join(', ')}.`);

        await interaction.editReply({
            content: lines.join('\n'),
            allowedMentions: { parse: [] },
        });
    },
};