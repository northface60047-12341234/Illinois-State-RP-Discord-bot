const { EmbedBuilder } = require("discord.js");
const { getServerData } = require("../utils/ErlcApi");

module.exports = {
    name: "serverinfo",
    async execute(message, args, client) {
        try {
            const guild = message.guild;
            const owner = await guild.fetchOwner();

            let ercName = "Unknown", ercOwner = "Unknown", joinKey = "N/A";
            try {
                const data = await getServerData();
                ercName = data.name;
                ercOwner = data.ownerUsername;
                joinKey = data.joinKey;
            } catch (err) {
                console.warn("Could not fetch ERLC server data for serverinfo:", err.message);
            }

            const embed = new EmbedBuilder()
                .setColor("#87CEEB")
                .setTitle("Server Information")
                .setAuthor({
                    name: message.author.tag,
                    iconURL: message.author.displayAvatarURL(),
                })
                .setDescription(
                    `Illinois State Roleplay is a professional ER:LC server focused on realistic, structured roleplay. All members are expected to follow server rules, remain active during sessions, and comply with staff instructions at all times.\n\n` +
                    `**Discord Server**\n` +
                    `- **Server Name:** ${guild.name}\n` +
                    `- **Owner:** ${owner.user.tag}\n` +
                    `- **Members:** ${guild.memberCount}\n` +
                    `- **Boosts:** ${guild.premiumSubscriptionCount || 0} (Level ${guild.premiumTier})\n` +
                    `- **Created:** <t:${Math.floor(guild.createdTimestamp / 1000)}:D>\n\n` +
                    `**ER:LC Server**\n` +
                    `- **Server Name:** ${ercName}\n` +
                    `- **Server Code:** ${joinKey}\n` +
                    `- **Server Owner:** ${ercOwner}`
                )
                .setImage('https://cdn.discordapp.com/attachments/1476769359790739517/1529547786591277106/image.png?ex=6a6255e1&is=6a610461&hm=56f68855f7252409105e71c97d5a94fad36dc60aef6bffc4379500d404241216')
                .setTimestamp();

            await message.channel.send({ embeds: [embed] });
        } catch (err) {
            console.error("Error sending serverinfo:", err);
            await message.reply({
                content: `There was an error sending server info.`,
            });
        }
    },
};