const {
    ContainerBuilder,
    SeparatorBuilder,
    TextDisplayBuilder,
    MediaGalleryBuilder,
    MediaGalleryItemBuilder,
    AttachmentBuilder,
    MessageFlags,
} = require('discord.js');
const { findPlayer, runCommand, renderMap, ensureMap } = require('../utils/erlcPlayer');

// Buttons on the /erlc player card. customId format: erlcplayer_<action>_<robloxUserId>
const requiredRoleId = '1476763126077849812';       // can use load / wanted / jail / map
const dangerRoleId = '1479883903811719258';         // can use kick / ban - SET THIS TO A HIGHER ROLE (e.g. admin)
const ACCENT_COLOR = 0xF39C12;

const COMMANDS = {
    load: name => `:load ${name}`,
    wanted: name => `:wanted ${name}`,
    jail: name => `:jail ${name}`,
    kick: name => `:kick ${name}`,
    ban: name => `:ban ${name}`,
};

module.exports = {
    customID: 'erlcplayer',

    async execute(interaction, client, args) {
        const [action, userId] = args;
        const isDanger = action === 'kick' || action === 'ban';

        const roleNeeded = isDanger ? dangerRoleId : requiredRoleId;
        if (!interaction.member.roles.cache.has(roleNeeded)) {
            return interaction.reply({
                content: 'You do not have permission to use this button.',
                flags: MessageFlags.Ephemeral,
            });
        }

        if (!userId || (action !== 'map' && !COMMANDS[action])) {
            return interaction.reply({ content: 'Invalid button.', flags: MessageFlags.Ephemeral });
        }

        await interaction.deferReply();

        let result;
        try {
            result = await findPlayer({ id: userId });
        } catch (err) {
            return interaction.editReply({ content: err.message });
        }
        const { player } = result;
        if (!player) {
            return interaction.editReply({ content: 'That player is no longer in the ER:LC server.' });
        }

        if (action === 'map') {
            if (player.Location?.LocationX === undefined || player.Location?.LocationZ === undefined) {
                return interaction.editReply({ content: 'No location data is available for that player right now.' });
            }
            if (!(await ensureMap())) {
                return interaction.editReply({
                    content: `Map image missing - add it at \`assets/erlc-map.png\`.\n**${player.name}** is at X: ${Math.round(player.Location.LocationX)} | Z: ${Math.round(player.Location.LocationZ)}`,
                });
            }

            const { buffer, px, pz, x, z } = await renderMap(player);
            const file = new AttachmentBuilder(buffer, { name: 'player_map.png' });
            const container = new ContainerBuilder()
                .setAccentColor(ACCENT_COLOR)
                .addTextDisplayComponents(new TextDisplayBuilder().setContent(`# ${player.name}'s Map Location`))
                .addMediaGalleryComponents(
                    new MediaGalleryBuilder().addItems(new MediaGalleryItemBuilder().setURL('attachment://player_map.png'))
                )
                .addSeparatorComponents(new SeparatorBuilder())
                .addTextDisplayComponents(
                    new TextDisplayBuilder().setContent(
                        `-# X: ${Math.round(x)} | Z: ${Math.round(z)} | Dot: ${Math.round(px * 100)}% across, ${Math.round(pz * 100)}% down`
                    )
                );

            return interaction.editReply({
                flags: MessageFlags.IsComponentsV2,
                components: [container],
                files: [file],
            });
        }

        // load / wanted / jail / kick / ban
        const command = COMMANDS[action](player.name);
        try {
            await runCommand(command);
        } catch (err) {
            return interaction.editReply({ content: `Failed to run \`${command}\`: ${err.message}` });
        }

        return interaction.editReply({
            content: `✅ ${interaction.user} ran \`${command}\``,
            allowedMentions: { parse: [] },
        });
    },
};