const mongoose = require('mongoose');

const honeypotSchema = new mongoose.Schema({
    guildId: { type: String, required: true, unique: true },
    channelId: { type: String, default: null }, // where the panel was posted
    messageId: { type: String, default: null }, // the panel message, so the trip counter can be edited
    trips: { type: Number, default: 0 },        // total bans triggered, kept across panel re-posts
});

module.exports = mongoose.model('Honeypot', honeypotSchema);