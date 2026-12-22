const { Events, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');

const GENERAL_CHAT_CHANNEL_ID = '1477079146847801375'; // channel id
const KEYWORDS = ['staff', 'mod', 'staff application'];
const APPLY_FORM_URL = 'https://melonly.xyz/forms/7440003739479445504';

// Cooldown so the bot doesn't spam-reply if someone says multiple keywords in
// quick succession - one reply per user every 30 seconds.
const cooldowns = new Map();
const COOLDOWN_MS = 30 * 1000;

module.exports = {
    name: Events.MessageCreate,
    async execute(client, message) {
        if (message.author.bot) return;
        if (message.channel.id !== GENERAL_CHAT_CHANNEL_ID) return;

        const content = message.content.toLowerCase();
        const matched = KEYWORDS.some(keyword => {
            const escaped = keyword.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
            const regex = new RegExp(`\\b${escaped}\\b`, 'i');
            return regex.test(content);
        });

        if (!matched) return;

        const lastReply = cooldowns.get(message.author.id);
        if (lastReply && Date.now() - lastReply < COOLDOWN_MS) return;

        cooldowns.set(message.author.id, Date.now());

        const embed = new EmbedBuilder()
            .setColor('#242429')
            .setDescription(
                `## Staff Application\n` +
                `**Apply:** ${APPLY_FORM_URL}\n\n` +
                `**How to apply**\n\n` +
                `* Fill the form honestly + detail\n` +
                `- Watch results in <#1476768681932357840>\n\n` +
                `**Also in:** <#1476768010638463116> → Select **Applications & Forms**\n\n` +
                `-# **Need help? Ask staff.**`
            );

        const applyButton = new ButtonBuilder()
            .setLabel('Apply Now')
            .setStyle(ButtonStyle.Link)
            .setURL(APPLY_FORM_URL);

        const row = new ActionRowBuilder().addComponents(applyButton);

        await message.reply({ embeds: [embed], components: [row] }).catch(() => {});
    }
};