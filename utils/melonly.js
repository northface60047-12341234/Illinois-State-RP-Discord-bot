const axios = require('axios');

async function getRobloxInfo(discordId, client) {
    try {
        const apiKey = client.config.MELONLY_API_KEY;
        if (!apiKey) {
            return { error: 'MELONLY_API_KEY is not set in your .env.' };
        }

        const res = await axios.get(
            `https://api.melonly.com/api/v1/verification/discord/${encodeURIComponent(discordId)}/roblox`,
            {
                headers: {
                    Authorization: `Bearer ${apiKey}`,
                    'Content-Type': 'application/json',
                },
            }
        );

        const robloxId = res.data?.robloxId;
        if (!robloxId) {
            return { error: 'No Roblox account linked for this Discord user.' };
        }

        const usernameRes = await axios.get(
            `https://users.roblox.com/v1/users/${robloxId}`
        );

        return { robloxId, username: usernameRes.data.name };
    } catch (err) {
        console.error('Error in Melonly getRobloxInfo:', err.response?.data || err.message);
        return { error: 'Failed to fetch Roblox info from Melonly.' };
    }
}

module.exports = { getRobloxInfo };