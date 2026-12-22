const cron = require('node-cron');
const Giveaway = require('../models/giveawaySchema');
const { endGiveaway } = require('../utils/giveawayUtils');

module.exports = {
    name: "clientReady",
    async execute(client) {
        cron.schedule('* * * * *', async () => {
            try {
                const expired = await Giveaway.find({
                    ended: false,
                    endsAt: { $lte: new Date() },
                });

                for (const giveaway of expired) {
                    await endGiveaway(client, giveaway);
                }
            } catch (error) {
                console.error('Error checking for expired giveaways:', error);
            }
        });

        console.log('Giveaway checker started.');
    }
};