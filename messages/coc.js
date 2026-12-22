// Role IDs grouped by rank tier, highest first. Each inner array becomes one
// block, with a blank line between blocks. Add/remove/reorder IDs here.
const CHAIN_OF_COMMAND = [
    ['1476762486379253772', '1477091086680719440', '1476762894287900753'],
    ['1482850694128996362', '1482850605859868693', '1482850453036208169', '1482850200866390046'],
    ['1482849147957543133', '1482849090072219860', '1482849030860963981', '1482848843665117276', '1476926014150938625'],
    ['1482848628216299750', '1482848566224359625', '1482848513938423991', '1482848424930967715'],
    ['1482848123213713528', '1482848022059552909', '1482847212286251018', '1476925919309463572'],
    ['1482847118443024394', '1482847013631426621', '1482846913970573363', '1482846665961636103', '1476925833359790101'],
    ['1510818480222507029', '1482846499162554398', '1482846420129157267', '1476925687863709809'],
];

function buildChainOfCommand() {
    const blocks = CHAIN_OF_COMMAND.map((tier) => tier.map((id) => `<@&${id}>`).join('\n'));

    return (
        '## Chain of Command\n' +
        'Please follow this chain of command.\n' +
        blocks.join('\n\n')
    );
}

module.exports = {
    name: 'coc',
    description: 'Display the chain of command.',
    cooldown: 5,
    async execute(message) {
        try {
            await message.channel.send({
                content: buildChainOfCommand(),
                allowedMentions: { parse: [] }, // shows the roles but does NOT ping any of them
            });
        } catch (err) {
            console.error('Error sending chain of command:', err);
        }
    },
};