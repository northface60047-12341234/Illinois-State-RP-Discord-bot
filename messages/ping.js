const {
  ContainerBuilder,
  TextDisplayBuilder,
  SeparatorBuilder,
  MessageFlags,
} = require("discord.js");
const mongoose = require("mongoose");

module.exports = {
  name: "ping",
  description: "Check bot latency and uptime",
  usage: "-ping",

  async execute(message, args) {
    try {
      const uptime = process.uptime();
      const days = Math.floor(uptime / 86400);
      const hours = Math.floor((uptime % 86400) / 3600);
      const minutes = Math.floor((uptime % 3600) / 60);
      const seconds = Math.floor(uptime % 60);

      let uptimeString = "";
      if (days > 0) uptimeString += `${days}d `;
      if (hours > 0) uptimeString += `${hours}h `;
      if (minutes > 0) uptimeString += `${minutes}m `;
      uptimeString += `${seconds}s`;

      const dbStatus =
        mongoose.connection.readyState === 1 ? "Connected" : "Disconnected";

      let dbPing = "N/A";
      try {
        const dbPingStart = Date.now();
        await mongoose.connection.db.admin().ping();
        dbPing = `${Date.now() - dbPingStart}ms`;
      } catch (error) {
        dbPing = "Error";
      }

      const sent = await message.reply("Pinging...");
      const roundtrip = sent.createdTimestamp - message.createdTimestamp;

      const latencyText = new TextDisplayBuilder().setContent(
        `**Latency**\n* Roundtrip: \`${roundtrip}ms\`\n* Websocket: \`${message.client.ws.ping}ms\``,
      );

      const databaseText = new TextDisplayBuilder().setContent(
        `**Database**\n* Status: \`${dbStatus}\`\n* DB Ping: \`${dbPing}\``,
      );

      const uptimeText = new TextDisplayBuilder().setContent(
        `**Uptime**\n* Online for: \`${uptimeString}\``,
      );

      const separator = new SeparatorBuilder().setSpacing(2);

      const container = new ContainerBuilder()
        .addTextDisplayComponents(latencyText)
        .addSeparatorComponents(separator)
        .addTextDisplayComponents(databaseText)
        .addSeparatorComponents(separator)
        .addTextDisplayComponents(uptimeText);

      await sent.edit({
        content: null,
        components: [container],
        flags: MessageFlags.IsComponentsV2,
      });
    } catch (error) {
      console.error("Message:ping", error);
      await message.reply("Something went wrong running that command.").catch(() => null);
    }
  },
};
