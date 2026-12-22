const counting = require('../models/countingSchema');
const { Events } = require('discord.js');

const {
    COUNTING_CHANNEL_ID,
    REACT_WITH_EMOJI,
    DELETE_INVALID_MESSAGES,
    RESET_WHEN_WRONG_NUMBER,
    ALLOW_COUNTING_WITH_MATH,
} = require('../utils/countingConfig');

module.exports = {
    name: Events.MessageCreate,
    async execute(client, message) {
        if (message.author.bot) return;
        if (!message.guild) return;
        if (message.channel.id !== COUNTING_CHANNEL_ID) return;

        const input = message.content.trim();
        let number;
        if (ALLOW_COUNTING_WITH_MATH) {
            if (!/^[0-9+\-*/().\s]+$/.test(input)) return;

            try {
                number = Function(`"use strict"; return (${input})`)();
            } catch {
                return;
            }
        } else {
            number = Number(input);
        }
        if (!Number.isInteger(number)) return;

        let data = await counting.findOne({
            guild: message.guild.id,
            channel: message.channel.id,
        });
        if (!data) {
            data = await counting.create({
                guild: message.guild.id,
                channel: message.channel.id,
            });
        }

        if (data.lastUser === message.author.id) {
            const warns = data.warnings.get(message.author.id) || 0;

            if (DELETE_INVALID_MESSAGES) {
                await message.delete().catch(() => {});
            }

            if (warns < 1) {
                data.warnings.set(message.author.id, warns + 1);
                await data.save();
                return message.channel.send({
                    content: `**HEY!** ${message.author} you can't count twice in a row, please wait for someone else to count before you count again. This will be your only warning!`,
                });
            }

            if (data.nextNumber - 1 >= data.topScore) {
                data.topScore = data.nextNumber - 1;
                data.topScoreRuinedBy = message.author.id;
                data.topScoreDate = new Date();
                await data.save();
            }

            data.nextNumber = 1;
            data.lastUser = null;
            data.warnings.set(message.author.id, warns + 1);
            await data.save();

            return message.channel.send({
                content: `**WHOOPS!** ${message.author} counted twice or more in a row. The score was reset and the next number is now 1!`,
            });
        }

        if (number !== data.nextNumber) {
            if (data.nextNumber - 1 >= data.topScore) {
                data.topScore = data.nextNumber - 1;
                data.topScoreRuinedBy = message.author.id;
                data.topScoreDate = new Date();
                await data.save();
            }

            if (DELETE_INVALID_MESSAGES) {
                await message.delete().catch(() => {});
            }
            if (RESET_WHEN_WRONG_NUMBER) {
                const expected = data.nextNumber;
                data.nextNumber = 1;
                data.lastUser = null;
                await data.save();

                return message.channel.send({
                    content: `**WHOOPS!** ${message.author} counted wrong, the next number was ${expected}. The next number is now 1!`,
                });
            }
            return;
        }

        data.lastUser = message.author.id;
        data.nextNumber += 1;

        if (number > data.topScore) {
            data.topScore = number;
        }

        const contributed = data.contributors.get(message.author.id) || 0;
        data.contributors.set(message.author.id, contributed + 1);
        await data.save();

        await message.react(REACT_WITH_EMOJI).catch(() => {});
    },
};