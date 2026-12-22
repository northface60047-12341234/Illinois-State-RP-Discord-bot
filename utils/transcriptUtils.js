// Fetches every message in a channel (Discord only returns 100 per request,
// so we page backwards with `before` until there's nothing left) and returns
// them oldest-first.
async function fetchAllMessages(channel) {
  let allMessages = [];
  let lastId;

  while (true) {
    const options = { limit: 100 };
    if (lastId) options.before = lastId;

    const batch = await channel.messages.fetch(options);
    if (batch.size === 0) break;

    allMessages = allMessages.concat(Array.from(batch.values()));
    lastId = batch.last().id;

    if (batch.size < 100) break;
  }

  return allMessages.reverse(); // oldest first
}

function formatTranscript(messages) {
  return messages
    .map((msg) => {
      const timestamp = msg.createdAt.toLocaleString('en-US', {
        month: 'numeric',
        day: 'numeric',
        year: 'numeric',
        hour: 'numeric',
        minute: '2-digit',
        second: '2-digit',
        hour12: true,
      });

      const author = msg.author?.tag ?? msg.author?.username ?? 'Unknown';
      let content = msg.content || '';

      if (msg.embeds.length > 0) {
        content += content ? ' [embed]' : '[embed]';
      }
      if (msg.attachments.size > 0) {
        const links = msg.attachments.map((a) => a.url).join(' ');
        content += content ? ` ${links}` : links;
      }
      if (!content) content = '[no content]';

      return `[${timestamp}] ${author}: ${content}`;
    })
    .join('\n');
}

module.exports = { fetchAllMessages, formatTranscript };