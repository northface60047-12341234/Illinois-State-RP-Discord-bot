const { MessageFlags } = require('discord.js');

// Role allowed to use /joinvc, /leavevc and /dm. Edit it here, nowhere else.
const BOT_CONTROL_ROLE_ID = '1476762894287900753';

// Shared permission check. Replies to the user and returns false if they
// aren't allowed, so each command can just do: if (!(await ensureAccess(interaction))) return;
async function ensureAccess(interaction) {
    if (!interaction.guild.roles.cache.has(BOT_CONTROL_ROLE_ID)) {
        await interaction.reply({
            content: 'The role for this command is not configured. Set `BOT_CONTROL_ROLE_ID` in `utils/botControlConfig.js`.',
            flags: MessageFlags.Ephemeral,
        });
        return false;
    }

    if (!interaction.member.roles.cache.has(BOT_CONTROL_ROLE_ID)) {
        await interaction.reply({
            content: 'You do not have permission to use this command.',
            flags: MessageFlags.Ephemeral,
        });
        return false;
    }

    return true;
}

module.exports = { BOT_CONTROL_ROLE_ID, ensureAccess };