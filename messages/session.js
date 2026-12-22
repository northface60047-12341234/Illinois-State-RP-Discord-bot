const { MessageFlags } = require("discord.js");
const Session = require("../models/sessionSchema");
const { getServerData } = require("../utils/ErlcApi");
const { buildSessionContainer, buildSessionButtons } = require("../utils/SessionUpdater");

module.exports = {
    name: "session",
    async execute(message, args, client) {
        const requiredRoleId = "1482846581731496029"; // role id

        if (!message.guild.roles.cache.get(requiredRoleId)) {
            return message.reply({
                content: "The role set is currently invalid.",
            });
        }
        if (!message.member.roles.cache.has(requiredRoleId)) {
            return;
        }

        try {
            let session = await Session.findOne({});
            if (!session) {
                session = new Session();
            }
            session.status = "offline";
            await session.save();

            const { name, ownerUsername, ownerId, joinKey, currentPlayers, maxPlayers, staffCount, queueCount } = await getServerData();

            const container = buildSessionContainer({ name, ownerUsername, joinKey, currentPlayers, maxPlayers, staffCount, queueCount });
            const row = buildSessionButtons(session.status);

            const embedMessage = await message.channel.send({
                flags: MessageFlags.IsComponentsV2,
                components: [container, row],
            });

            session.messageId = embedMessage.id;
            session.channelId = message.channel.id;
            await session.save();
        } catch (error) {
            console.error(error.response?.data || error.message);
            await message.channel.send("There was an error sending this embed");
        }
    },
};