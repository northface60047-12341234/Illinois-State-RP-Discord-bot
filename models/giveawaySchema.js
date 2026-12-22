const mongoose = require('mongoose');

const giveawaySchema = new mongoose.Schema({
    giveawayId: { type: String, required: true, unique: true },
    guildId: { type: String, required: true },
    channelId: { type: String, required: true },
    messageId: { type: String, required: true },

    prize: { type: String, required: true },
    winnerCount: { type: Number, default: 1 },
    hostedBy: { type: String, required: true },

    endsAt: { type: Date, required: true },
    ended: { type: Boolean, default: false },

    entrants: { type: [String], default: [] },
    winners: { type: [String], default: [] },
});

module.exports = mongoose.model('giveaway', giveawaySchema);