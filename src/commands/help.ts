import { ChannelType, EmbedBuilder, Message } from "discord.js";
import type { CommandExport, helpExport, notLiveCommandExport } from "../types/commandTypes";
import { loadCommands } from "../core/loadCommands";

const helpExec = async (message: Message, args: string[]) => {

    const commands = await loadCommands();

    // `.help`
    if (!args || args.length === 0) {
        sendHelp(message, buildHelpMessage(helpHelp));
        return;
    }

    const query = args[0]!;

    // `.help commands`
    if (query === "commands") {

        // Deduplicate commands (because aliases map to same object)
        const uniqueCommands = Array.from(
            new Set(commands.values())
        );

        if (uniqueCommands.length === 0) {
            await message.reply("No commands available.");
            return;
        }

        const lines = uniqueCommands
            .sort((a, b) => a.prefix.localeCompare(b.prefix))
            .map(cmd =>
                `**${cmd.prefix}** — ${cmd.help?.summary ?? ""}`
            );

        sendHelp(
            message,
            new EmbedBuilder()
                .setTitle("Available Commands")
                .setDescription(lines.join("\n"))
                .setColor(0x3b82f6)
                .setFooter({
                    text: "To view full help for a command, use .help <command>",
                })
        );

        return;
    }

    // `.help <command>`
    const command = commands.get(query);

    if (!command || !command.help) {
        sendHelp(
            message,
            new EmbedBuilder()
                .setTitle("Error")
                .setDescription(
                    "This command does not exist.\nUse `.help commands` to see all available commands."
                )
                .setColor(0xef4444)
        );
        return;
    }

    sendHelp(message, buildHelpMessage(command.help));
};


const buildHelpMessage = (help: helpExport): EmbedBuilder => {
    const embed = new EmbedBuilder()
        .setTitle(`.${help.trigger}`)
        .setColor(0x3b82f6);


    if (help.description?.length) {
        embed.addFields({
            name: "",
            value: help.description.join("\n")
        });
    }

    const argBlock = formatArguments(help.arguments);
    if (argBlock) {
        embed.addFields({
            name: "Arguments",
            value: argBlock
        });
    }

    if (help.usage?.length) {
        embed.addFields({
            name: "Usage",
            value: help.usage.map(u => `\`${u}\``).join("\n")
        });
    }

    if (help.examples?.length) {
        embed.addFields({
            name: "Examples",
            value: help.examples.map(e => `\`${e}\``).join("\n")
        });
    }

    if (help.notes) {
        embed.setFooter({
            text: `Note: ${help.notes}`
        })
    }

    return embed;
};

const formatArguments = (args?: { name: string; description: string }[]) => {
    if (!args || args.length === 0) return null;

    return args
        .map(arg => `• **${arg.name}** — ${arg.description}`)
        .join("\n");
};


const sendHelp = async (msg: Message, embed: EmbedBuilder) => {
    try {
        if (msg.channel.type !== ChannelType.DM) {
            await msg.reply({ content: 'I sent you help via DM.' });
        }
        await msg.author.send({ embeds: [embed] });
    } catch (e) {
        await msg.reply({ embeds: [embed] });
    }
}

const helpHelp: helpExport = {
    trigger: "help",
    summary: "Show help for the bot or a specific command.",
    description:[
        "Displays a list of all available commands or detailed help information for a specific command when a command name is provided.",
    ],
    examples: [
        ".help",
        ".help commands",
        ".help ping",
    ],

    notes:
        "Help is sent via direct messages when possible; if DMs are disabled, it will be sent in the current channel.",
};

export default {
    live: true,
    name: "help",
    prefix: "help",
    alt_prefixes: [],
    execute: helpExec,
    help: helpHelp

} as CommandExport;

// export default {
//     live: false
// } as notLiveCommandExport;