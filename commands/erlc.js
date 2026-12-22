const {
    SlashCommandBuilder,
    ContainerBuilder,
    SeparatorBuilder,
    TextDisplayBuilder,
    ActionRowBuilder,
    ButtonBuilder,
    ButtonStyle,
    MessageFlags,
} = require('discord.js');
const { findPlayer, runCommand } = require('../utils/erlcPlayer');

const STAFF_ROLE_ID = '1476763126077849812';    // staff: can use /erlc player
const ADMIN_ROLE_ID = '1479883903811719258'; // admin: can also use /erlc player and /erlc command (replace with your admin role ID)
const ACCENT_COLOR = 0xF39C12;

module.exports = {
    data: new SlashCommandBuilder()
        .setName('erlc')
        .setDescription('ER:LC in-game tools.')
        .addSubcommand(sub =>
            sub
                .setName('player')
                .setDescription('Look up a player who is currently in the ER:LC server.')
                .addStringOption(opt =>
                    opt.setName('username').setDescription('Roblox username of the player').setRequired(true)
                )
        )
        .addSubcommand(sub =>
            sub
                .setName('command')
                .setDescription('Run an in-game ER:LC command.')
                .addStringOption(opt =>
                    opt
                        .setName('command')
                        .setDescription('The command to run. (":" is optional)')
                        .setRequired(true)
                        .setMaxLength(200)
                )
        ),

    async execute(interaction) {
        const subcommand = interaction.options.getSubcommand();
        const roles = interaction.member.roles.cache;
        const isAdmin = roles.has(ADMIN_ROLE_ID);

        if (subcommand === 'command') {
            if (!isAdmin) {
                return interaction.reply({
                    content: '<:crossmark:1501351422485336124> You do not have permission to run this command.',
                    flags: MessageFlags.Ephemeral,
                });
            }

            let command = interaction.options.getString('command').trim();
            if (!command) {
                return interaction.reply({ content: 'Please enter a command.', flags: MessageFlags.Ephemeral });
            }
            if (!command.startsWith(':')) command = `:${command}`;

            await interaction.deferReply();
            try {
                await runCommand(command);
            } catch (err) {
                return interaction.editReply({ content: `Failed to run \`${command}\`: ${err.message}` });
            }
            return interaction.editReply({
                content: `<:checkmark:1501324765556637806> ${interaction.user} ran \`${command}\``,
                allowedMentions: { parse: [] },
            });
        }

        // /erlc player - staff or admin
        if (!isAdmin && !roles.has(STAFF_ROLE_ID)) {
            return interaction.reply({
                content: '<:crossmark:1501351422485336124> You do not have permission to use this command.',
                flags: MessageFlags.Ephemeral,
            });
        }

        if (subcommand !== 'player') return;

        const username = interaction.options.getString('username').trim();
        await interaction.deferReply();

        let result;
        try {
            result = await findPlayer({ name: username });
        } catch (err) {
            return interaction.editReply({ content: err.message });
        }

        const { player, vehicles } = result;
        if (!player) {
            return interaction.editReply({
                content: `Could not find **${username}** in the ER:LC server. Make sure they are in-game and the name is spelled correctly.`,
            });
        }

        const lines = [
            `# Player Found -- ${player.name}`,
            `**UserID:** \`${player.id ?? 'Unknown'}\``,
            `**Permissions:** ${player.Permission ?? 'Unknown'}`,
            `**Team:** ${player.Team ?? 'Unknown'}`,
            `**Postal:** ${player.Location?.PostalCode ?? 'Unknown'}`,
        ];
        if (player.Callsign) lines.push(`**Callsign:** ${player.Callsign}`);
        if (player.WantedStars) lines.push(`**Wanted Stars:** ${player.WantedStars}`);
        if (player.Location?.StreetName) lines.push(`**Street:** ${player.Location.StreetName}`);

        const vehicleLines = ['## Vehicles:'];
        if (vehicles.length === 0) {
            vehicleLines.push('No vehicles found.');
        } else {
            for (const v of vehicles.slice(0, 3)) {
                const title = v.Texture && v.Texture !== 'Standard' ? `${v.Name} (${v.Texture})` : v.Name;
                vehicleLines.push(`__${title}__`);
                if (v.Plate) vehicleLines.push(`**Plate:** \`${v.Plate}\``);
                vehicleLines.push(`**Color:** ${v.ColorName ?? 'Unknown'}`);
                vehicleLines.push('');
            }
            if (vehicles.length > 3) vehicleLines.push(`-# +${vehicles.length - 3} more`);
        }

        const id = player.id;
        const row1 = new ActionRowBuilder().addComponents(
            new ButtonBuilder().setCustomId(`erlcplayer_map_${id}`).setLabel('Show on Map').setStyle(ButtonStyle.Secondary),
            new ButtonBuilder().setCustomId(`erlcplayer_load_${id}`).setLabel('Load').setStyle(ButtonStyle.Secondary),
            new ButtonBuilder().setCustomId(`erlcplayer_wanted_${id}`).setLabel('Wanted').setStyle(ButtonStyle.Secondary),
            new ButtonBuilder().setCustomId(`erlcplayer_jail_${id}`).setLabel('Jail').setStyle(ButtonStyle.Secondary)
        );
        const row2 = new ActionRowBuilder().addComponents(
            new ButtonBuilder().setCustomId(`erlcplayer_kick_${id}`).setLabel('Kick').setStyle(ButtonStyle.Danger),
            new ButtonBuilder().setCustomId(`erlcplayer_ban_${id}`).setLabel('Ban').setStyle(ButtonStyle.Danger)
        );

        const container = new ContainerBuilder()
            .setAccentColor(ACCENT_COLOR)
            .addTextDisplayComponents(new TextDisplayBuilder().setContent(lines.join('\n')))
            .addSeparatorComponents(new SeparatorBuilder())
            .addTextDisplayComponents(new TextDisplayBuilder().setContent(vehicleLines.join('\n')))
            .addSeparatorComponents(new SeparatorBuilder())
            .addTextDisplayComponents(new TextDisplayBuilder().setContent('## Actions'))
            .addActionRowComponents(row1, row2);

        await interaction.editReply({
            flags: MessageFlags.IsComponentsV2,
            components: [container],
        });
    },
};