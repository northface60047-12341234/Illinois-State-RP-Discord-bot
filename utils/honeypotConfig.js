// Shared settings for the honeypot system - edit these three values here
// and nowhere else.

// The one channel that acts as the honeypot. Anyone (who isn't staff)
// sending a message here gets banned, and -honeypot only works here.
const HONEYPOT_CHANNEL_ID = '1559179110813663292';

// Members with this role can run -honeypot, and are never banned for
// talking in the honeypot channel (so staff can post the panel safely).
const STAFF_ROLE_ID = '1476762894287900753';

// Optional: a staff channel where each ban gets logged (so false positives
// can be spotted and unbanned). Leave as null to turn logging off.
const LOG_CHANNEL_ID = `1559266601478390001`;

module.exports = { HONEYPOT_CHANNEL_ID, STAFF_ROLE_ID, LOG_CHANNEL_ID };