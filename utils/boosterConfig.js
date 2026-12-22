// Channel where the "Thank you for boosting!" message gets posted.
const BOOST_CHANNEL_ID = '1476769975694790737';

// Shown by -perks and listed in the boost message. Edit freely.
const BOOSTER_PERKS = [
  'External Emojis',
  'Bypass Slowmode',
  'Exclusive Chat',
  'Booster-only vehicles',
  'GIF & Image Permissions',
  'Soundboard',
  'Self-Refresh In-Game Command', 
];

// Same bottom bar used across the rest of the bot's Components V2 panels
// (see messages/ticket.js) - swap for a dedicated boost graphic if you have one.
const BOTTOM_BAR_URL = 'https://cdn.discordapp.com/attachments/1477738551633514708/1530684211076399175/Screenshot_2026-07-24_081657.png?ex=6a7e3342&is=6a7ce1c2&hm=2cd046c01b65bee8d0d04331ca076869e7cc15fc6f29ab3562a062c0b09389ae';

module.exports = { BOOST_CHANNEL_ID, BOOSTER_PERKS, BOTTOM_BAR_URL };