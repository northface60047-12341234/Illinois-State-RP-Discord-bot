const {
  ButtonBuilder,
  ButtonStyle,
  ActionRowBuilder,
  ContainerBuilder,
  TextDisplayBuilder,
  EmbedBuilder,
  MessageFlags,
} = require('discord.js');
const axios = require('axios');

const VERIFICATION_LOG_CHANNEL_ID = '1540696191648407582'; // change this to your verification log channel
const VERIFIED_ROLE_ID = `1477282154751721568`; // set a role id here to auto-assign it on verification, or leave null to skip
const UNVERIFIED_ROLE_ID = `1477283525354066030`; // set a role id here to auto-remove it on verification, or leave null to skip

const BOTTOM_BAR_URL = 'https://cdn.discordapp.com/attachments/1477738551633514708/1530684211076399175/Screenshot_2026-07-24_081657.png?ex=6a8c0b02&is=6a8ab982&hm=e1252e69f199f9b7ae7624ad501abf032b6c9444f1be88d1537c4fb62e9aceca';

// Note: this intentionally does NOT use utils/roblox.js - that file's
// `require("node-fetch")` throws at load time because node-fetch v3 is
// ESM-only, which was silently crashing this button's registration
// (check your console on boot for "[BUTTONS] Failed to load
// ./buttons/confirmVerification.js"). axios is CommonJS-safe and is
// already used everywhere else in this bot, so we use that instead.
async function fetchRobloxUser(robloxId) {
  try {
    const res = await axios.get(`https://users.roblox.com/v1/users/${robloxId}`);
    return {
      username: res.data?.name ?? null,
      created: res.data?.created ?? null,
    };
  } catch (err) {
    console.error('Failed to fetch Roblox user info:', err.response?.data || err.message);
    return { username: null, created: null };
  }
}

module.exports = {
  customID: 'confirmVerification',

  // args come from the customId `confirmVerification_<robloxId>`
  async execute(interaction, client, args) {
    const [robloxId] = args;

    if (!robloxId) {
      return interaction.reply({
        content: 'This verification button is invalid.',
        flags: MessageFlags.Ephemeral,
      });
    }

    await interaction.deferUpdate();

    const profile = await fetchRobloxUser(robloxId);
    const username = profile.username ?? 'Unknown';

    // Assign the verified role, remove the unverified role, and sync their
    // nickname to their Roblox username (if configured / possible).
    const member = await interaction.guild?.members.fetch(interaction.user.id).catch(() => null);

    if (member) {
      if (VERIFIED_ROLE_ID && !member.roles.cache.has(VERIFIED_ROLE_ID)) {
        await member.roles.add(VERIFIED_ROLE_ID).catch((err) => {
          console.error('Failed to assign verified role:', err);
        });
      }

      if (UNVERIFIED_ROLE_ID && member.roles.cache.has(UNVERIFIED_ROLE_ID)) {
        await member.roles.remove(UNVERIFIED_ROLE_ID).catch((err) => {
          console.error('Failed to remove unverified role:', err);
        });
      }

      if (profile.username && member.nickname !== profile.username) {
        await member.setNickname(profile.username).catch((err) => {
          // Fails silently for the server owner or if the bot's role isn't
          // above the member's highest role - that's expected, not a bug.
          console.error('Failed to set nickname on verification:', err.message);
        });
      }
    }

    // Update the ephemeral card to show success.
    const titleText = new TextDisplayBuilder().setContent('# Verification Successful');
    const bodyText = new TextDisplayBuilder().setContent(
      `You have been verified under the account of <:link_logo:1501324834150416417> **${username}**.`
    );

    const successContainer = new ContainerBuilder()
      .addTextDisplayComponents(titleText)
      .addTextDisplayComponents(bodyText);

    try {
      await interaction.editReply({
        flags: MessageFlags.IsComponentsV2,
        components: [successContainer],
      });
    } catch (err) {
      console.error('Failed to edit verification reply:', err);
    }

    // Post the public verification log.
    try {
      const logChannel = await client.channels.fetch(VERIFICATION_LOG_CHANNEL_ID).catch(() => null);
      if (!logChannel) return;

      const verifiedAt = Math.floor(Date.now() / 1000);
      const joinedAt = profile.created
        ? Math.floor(new Date(profile.created).getTime() / 1000)
        : null;

      const logEmbed = new EmbedBuilder()
        .setColor('#242429')
        .setTitle('New Verification')
        .setDescription(
          `<:link_logo:1501324834150416417> **${username}** has **successfully** completed the verification process and is now officially verified.`
        )
        .addFields(
          { name: 'Joined At', value: joinedAt ? `<t:${joinedAt}:D>` : 'Unknown', inline: true },
          { name: 'Verified At', value: `<t:${verifiedAt}:D>`, inline: true },
          { name: 'Roblox Username', value: username, inline: true },
          { name: 'Roblox ID', value: `${robloxId}`, inline: true },
          { name: 'Discord ID', value: interaction.user.id, inline: true },
          { name: 'Discord Username', value: `<@${interaction.user.id}>`, inline: true },
        )
        .setImage(BOTTOM_BAR_URL);

      const visitProfileButton = new ButtonBuilder()
        .setLabel('Visit Profile')
        .setStyle(ButtonStyle.Link)
        .setURL(`https://www.roblox.com/users/${robloxId}/profile`);

      const row = new ActionRowBuilder().addComponents(visitProfileButton);

      await logChannel.send({
        embeds: [logEmbed],
        components: [row],
      });
    } catch (err) {
      console.error('Failed to log verification:', err);
    }
  },
};