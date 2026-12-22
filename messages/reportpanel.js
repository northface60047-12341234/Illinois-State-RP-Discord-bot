const { EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');

module.exports = {
    name: "reportpanel",

    async execute(message) {
        const requiredRoleId = '1476762894287900753'; // role id

        if (!message.member.roles.cache.has(requiredRoleId)) {
            return;
        }

        const embed = new EmbedBuilder()
            .setColor('#242429')
            .setDescription(
                "## How can I report a player?\n\n" +
                "In our community, we're committed to maintaining a fair and enjoyable experience for everyone, and we take player reports seriously. Please review the guidelines below before submitting a report.\n\n" +
                "**🚩 Reports we accept:**\n" +
                "- Rule-breaking behavior (RDM, VDM, FRP, exploiting, etc.)\n" +
                "- Harassment, toxicity, or targeted abuse\n" +
                "- Impersonating staff or other players\n\n" +
                "**🚫 Do not report the following:**\n" +
                "- Minor disagreements or personal disputes\n" +
                "- Honest mistakes with no rule-breaking intent\n" +
                "- Reports with no evidence attached\n\n" +
                "Reports marked with ✅ **Handled** have been reviewed by our team."
            );

        const reportButton = new ButtonBuilder()
            .setCustomId('reportSubmit')
            .setLabel('Report')
            .setStyle(ButtonStyle.Danger);

        const row = new ActionRowBuilder().addComponents(reportButton);

        await message.channel.send({
            embeds: [embed],
            components: [row],
        });

        await message.delete().catch(() => {});
    }
};