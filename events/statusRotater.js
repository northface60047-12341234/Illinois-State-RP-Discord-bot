const { ActivityType } = require('discord.js');
const fs = require('fs');
const path = require('path');

const ROTATE_INTERVAL_MS = 30 * 1000;

let rotateTimer = null;

// Recursively walks through folders to count all lines of JavaScript code
function countTotalLines(dirPath) {
    let totalLines = 0;
    try {
        const files = fs.readdirSync(dirPath);

        for (const file of files) {
            const fullPath = path.join(dirPath, file);
            const stat = fs.statSync(fullPath);

            if (stat.isDirectory()) {
                // Skip node_modules and hidden folders (.git, .npm, .cache...) so we only count YOUR bot's code
                if (file === 'node_modules' || file.startsWith('.')) continue;
                totalLines += countTotalLines(fullPath);
            } else if (stat.isFile() && file.endsWith('.js')) {
                const content = fs.readFileSync(fullPath, 'utf-8');
                totalLines += content.split('\n').length;
            }
        }
    } catch (err) {
        console.warn(`Could not read directory ${dirPath} for line counter:`, err.message);
    }
    return totalLines;
}

function getTotalMemberCount(client) {
    return client.guilds.cache.reduce((total, guild) => total + guild.memberCount, 0);
}

function buildStatuses(client, totalLines) {
    return [
        { state: '🛠️ Managing Illinois State Roleplay' },
        { state: `💻 Running ${totalLines.toLocaleString()} lines of code` },
        { state: '🏙️ Illinois State Roleplay' },
        { state: `🛡️ Watching over ${getTotalMemberCount(client).toLocaleString()} members` },
    ];
}

module.exports = {
    name: 'clientReady',
    async execute(client) {
        if (rotateTimer) clearInterval(rotateTimer); // never stack two rotators

        // Your code only changes when the bot restarts, so count the lines once here
        // instead of re-reading every file every 30 seconds.
        const totalLines = countTotalLines(path.join(__dirname, '..'));
        let index = 0;

        const rotate = () => {
            try {
                const statuses = buildStatuses(client, totalLines);
                const current = statuses[index % statuses.length];

                client.user.setActivity({
                    // discord.js requires a string `name` on every activity. For a
                    // Custom status Discord ignores it and shows `state` instead.
                    name: 'Custom Status',
                    state: current.state,
                    type: ActivityType.Custom,
                });

                index++;
            } catch (err) {
                // A status problem should never take the whole bot down.
                console.error('Status rotator error:', err);
            }
        };

        rotate();
        rotateTimer = setInterval(rotate, ROTATE_INTERVAL_MS);

        console.log(`Status rotator started (${totalLines} lines of code counted).`);
    },
};