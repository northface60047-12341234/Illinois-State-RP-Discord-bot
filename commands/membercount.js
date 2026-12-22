const { SlashCommandBuilder, EmbedBuilder } = require("discord.js");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("membercount")
    .setDescription("Sends information on total membercount, online members and server boosts."),

  async execute(interaction) {
    const { guild } = interaction;

    await guild.members.fetch();

    const totalMembers = guild.memberCount;

    const onlineMembers = guild.members.cache.filter(
      (member) => member.presence && member.presence.status !== "offline"
    ).size;

    const boostCount = guild.premiumSubscriptionCount || 0;

    const embed = new EmbedBuilder()
      .setTitle("Member Count")
      .setColor("#4682B4")
      .addFields(
        { name: "<:ILSRP_person:1508138971593445626> Total Members", value: totalMembers.toString(), inline: true },
        { name: "<:ILSRP_online:1563291062661808261> Online Members", value: onlineMembers.toString(), inline: true },
        { name: "<:boost_unanimated:1511375280500117705> Server Boosts", value: boostCount.toString(), inline: true }
      )

    await interaction.reply({ embeds: [embed] });
  },
};