require('dotenv').config();

const { Client, ActivityType } = require('discord.js');
const mongoose = require('mongoose');

const client = new Client({
    intents: [
        "Guilds",
        "GuildMembers",
        "GuildMessages",
        "GuildPresences",
        "DirectMessages",
        "MessageContent",
        "GuildVoiceStates"
    ]
});

client.config = {
    TOKEN: process.env.TOKEN,
    APP_ID: process.env.APP_ID,
    MONGOURL: process.env.MONGOURL || '',
    GUILD_ID: process.env.GUILD_ID,
    DEV_GUILD_ID: process.env.DEV_GUILD_ID || '',
    PREFIX: process.env.PREFIX || '-',
    DOCK_API: process.env.DOCK_API || '',
    PRC_KEY: process.env.PRC_KEY || '',
	MELONLY_API_KEY: process.env.MELONLY_API_KEY || '',
};

if (!client.config.TOKEN) {
    console.error('Missing TOKEN in your .env file. The bot cannot start without it.');
    process.exit(1);
}

// Prints the public IP this bot connects out from (use it for the ER:LC / MongoDB allowlists).
// You can delete this block once you have the IP.
require('axios')
    .get('https://api.ipify.org')
    .then(r => console.log('Public IP:', r.data))
    .catch(() => console.log('Could not look up public IP.'));

client.messages = new Map();
client.terminalLogs = [];

const originalLog = console.log;
const originalError = console.error;

console.log = (...args) => {
    const line = args.join(' ');
    client.terminalLogs.push(line);
    if (client.terminalLogs.length > 1000) client.terminalLogs.shift();
    originalLog.apply(console, args);
};

console.error = (...args) => {
    const line = args.join(' ');
    client.terminalLogs.push(`ERROR: ${line}`);
    if (client.terminalLogs.length > 1000) client.terminalLogs.shift();
    originalError.apply(console, args);
};

function formatTimestamp() {
    const d = new Date();
    const pad = n => n.toString().padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
}

function logUserUsage(user, log) {
    const timestamp = formatTimestamp();
    const plainLog = `${timestamp} | ${user.username}#${user.discriminator}(${user.id}) | ${log}`;
    client.terminalLogs.push(plainLog);
    if (client.terminalLogs.length > 1000) client.terminalLogs.shift();

    originalLog(plainLog);
}

require('./utils/ComponentLoader.js')(client);
require('./utils/EventLoader.js')(client);
require('./utils/RegisterCommands.js')(client);

client.login(client.config.TOKEN);

client.once('clientReady', async () => {
    try {
        client.user.setActivity({
            name: 'Illinois State Roleplay',
            type: ActivityType.Watching,
        });

        if (client.config.MONGOURL) {
            await mongoose.connect(client.config.MONGOURL);
            console.log('I have connected to the database successfully.');
        } else {
            console.log('No MONGOURL set - skipping database connection.');
        }

        console.log(`Logged in as ${client.user.tag}!`)

    } catch (err) {
        console.error('Error during ready event:', err);
    }
});

client.on('messageCreate', async (message) => {
    const prefix = client.config.PREFIX;
    if (message.author.bot || !message.content.startsWith(prefix)) return;

    const args = message.content.slice(1).trim().split(/\s+/);
    const commandName = args.shift()?.toLowerCase();

    let command = client.messages.get(commandName);
    if (!command) {
        command = [...client.messages.values()].find(
            cmd => cmd.aliases && cmd.aliases.includes(commandName)
        );
    }

    if (!command) return;

    try {
        logUserUsage(message.author, `-${commandName}${args.length ? ' ' + args.join(' ') : ''}`);
        await command.execute(message, args, client);
    } catch (error) {
        console.error(error);
        message.reply('There was an error executing that command.').catch(() => null);
    }
});

// Handles slash commands, buttons, dropdowns, and modals.
async function InteractionHandler(interaction, interactionType, interactionName) {
    if (!client[interactionName]) return;

    const user = interaction.user;
    const fullName = interaction.commandName ?? interaction.customId;

    let component = client[interactionName].get(fullName);
    let args = [];

    if (!component && !interaction.isCommand()) {
        const parts = fullName.split('_');
        const baseName = parts[0]; // 👈 Fixed variable assignment here
        if (client[interactionName].has(baseName)) {
            component = client[interactionName].get(baseName);
            args = parts.slice(1);
        }
    }

    if (!component) return;

    try {
        if (interaction.isCommand()) {
            const options = interaction.options?.data?.map(opt => {
                if ('value' in opt) return opt.value;
                if ('options' in opt) return opt.options.map(o => o.value).join(',');
                return '';
            }).filter(Boolean).join(' ');
            logUserUsage(user, `/${interaction.commandName}${options ? ' ' + options : ''}`);
        } else if (interaction.isButton()) {
            logUserUsage(user, `[${interaction.component.label || 'Button'}](${interaction.customId})`);
        } else if (interaction.isStringSelectMenu()) {
            logUserUsage(user, `[${interaction.component.placeholder || 'Dropdown'}](${interaction.customId})`);
        } else if (interaction.isModalSubmit()) {
            logUserUsage(user, `[${interaction.customId}](${interaction.customId})`);
        }

        await component.execute(interaction, client, args);
    } catch (error) {
        console.error(`Interaction failed: ${fullName} - ${error}`);
        await interaction.deferReply({ ephemeral: true }).catch(() => {});
        await interaction.editReply({
            content: `${error}`,
            embeds: [],
            components: [],
            files: []
        }).catch(() => {});
    }
}

client.on('interactionCreate', async function(interaction) {
    if (interaction.isMessageContextMenuCommand())
        await InteractionHandler(interaction, 'Message Context Menu', 'context');
    else if (interaction.isUserContextMenuCommand())
        await InteractionHandler(interaction, 'User Context Menu', 'context');
    else if (interaction.isChatInputCommand())
        await InteractionHandler(interaction, 'Slash Command', 'commands');
    else if (interaction.isButton())
        await InteractionHandler(interaction, 'Button', 'buttons');
    else if (interaction.isStringSelectMenu())
        await InteractionHandler(interaction, 'Dropdown', 'dropdowns');
    else if (interaction.isModalSubmit())
        await InteractionHandler(interaction, 'Modal', 'modals');
});