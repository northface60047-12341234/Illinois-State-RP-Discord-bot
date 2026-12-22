const mongoose = require('mongoose');

const promotionSchema = new mongoose.Schema({
    guildId: { type: String, required: true },
    userId: { type: String, required: true },
    staffId: { type: String, required: true },
    recordNumber: { type: Number, required: true },

    roleId: { type: String, required: true },
    reason: { type: String, required: true },
    notes: { type: String, default: null },

    status: { type: String, default: 'Active' }, // 'Active' or 'Rescinded'

    messageId: { type: String, default: null },
    channelId: { type: String, default: null },

    revokedBy: { type: String, default: null },
    revokedAt: { type: Date, default: null },
    revokeReason: { type: String, default: null },

    createdAt: { type: Date, default: Date.now },
});

module.exports = mongoose.model('Promotion', promotionSchema);