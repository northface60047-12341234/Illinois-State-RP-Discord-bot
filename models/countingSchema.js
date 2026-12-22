const mongoose = require('mongoose');

const countingSchema = new mongoose.Schema({
    guild: { type: String, required: true },
    channel: { type: String, required: true },

    nextNumber: { type: Number, default: 1 },
    topScore: { type: Number, default: 0 },
    lastUser: { type: String, default: null },

    topScoreDate: {
        type: Date,
        default: null,
    },
    topScoreRuinedBy: {
        type: String,
        default: null,
    },

    warnings: {
        type: Map,
        of: Number,
        default: {},
    },
    contributors: {
        type: Map,
        of: Number,
        default: {},
    },
});

countingSchema.index({ guild: 1, channel: 1 }, { unique: true });
module.exports = mongoose.model('counting', countingSchema);