const axios = require('axios');

const BASE_URL = 'https://apis.roblox.com/cloud/v2';

// Pages through a group's pending join requests to find the one belonging to
// a specific Roblox user. Returns the join request's numeric ID, or null if
// that user doesn't have a pending request.
async function findJoinRequestId(groupId, robloxUserId, apiKey) {
    let pageToken = undefined;

    do {
        const res = await axios.get(`${BASE_URL}/groups/${groupId}/join-requests`, {
            headers: { 'x-api-key': apiKey },
            params: {
                maxPageSize: 100,
                pageToken,
            },
        });

        const match = (res.data.groupJoinRequests || []).find(
            (req) => req.user === `users/${robloxUserId}`
        );

        if (match) {
            // path looks like "groups/{groupId}/join-requests/{joinRequestId}"
            const parts = match.path.split('/');
            return parts[parts.length - 1];
        }

        pageToken = res.data.nextPageToken || undefined;
    } while (pageToken);

    return null;
}

async function acceptJoinRequest(groupId, joinRequestId, apiKey) {
    await axios.post(
        `${BASE_URL}/groups/${groupId}/join-requests/${joinRequestId}:accept`,
        {},
        { headers: { 'x-api-key': apiKey } }
    );
}

module.exports = { findJoinRequestId, acceptJoinRequest };