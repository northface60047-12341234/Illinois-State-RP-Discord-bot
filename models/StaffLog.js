const mongoose = require('mongoose');

const staffLogSchema = new mongoose.Schema({
    guildId: { type: String, required: true },
    userId: { type: String, required: true },

    discordUsername: { type: String, required: true },
    robloxUsername: { type: String, default: null },
    robloxId: { type: String, default: null },

    threadId: { type: String, default: null }, // the forum post created for this staff member

    loggedBy: { type: String, required: true },
    loggedAt: { type: Date, default: Date.now },
});

module.exports = mongoose.model('StaffLog', staffLogSchema);