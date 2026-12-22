const mongoose = require("mongoose");

const sessionSchema = new mongoose.Schema({
    status: { type: String, required: true, default: "offline" },
    messageId: { type: String },
    channelId: { type: String },
    messageId2: { type: String },
    channelId2: { type: String },
    starterId: { type: String }, // who ran -ssu, so the startup panel can keep showing "Started By" on refresh

    fullMessageId: { type: String },
    fullChannelId: { type: String },
    fullMarkedBy: { type: String }, // who ran -sessionfull, so the refresh can keep showing "Marked By"
    fullSince: { type: Number },

    boostMessageId: { type: String },
    boostChannelId: { type: String },
    boostRequestedBy: { type: String }, // who ran -sessionboost, so the refresh can keep showing "Requested By"
});

module.exports = mongoose.model("Session", sessionSchema);