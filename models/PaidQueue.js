const mongoose = require('mongoose');

const paidQueueSchema = new mongoose.Schema({
    guildId: { type: String, required: true },
    entryId: { type: Number, required: true },

    ownerId: { type: String, required: true },
    serverName: { type: String, required: true },
    serverLink: { type: String, default: null },

    pingType: { type: String, default: 'none' }, // 'everyone' | 'here' | 'role' | 'none'
    pingRoleId: { type: String, default: null },

    type: { type: String, required: true }, // e.g. 'SPGW', 'Paid'
    scheduledAt: { type: Date, required: true },

    createdAt: { type: Date, default: Date.now },
});

module.exports = mongoose.model('PaidQueue', paidQueueSchema);