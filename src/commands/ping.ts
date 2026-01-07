import { EmbedBuilder, type Message } from "discord.js";
import type { helpExport, CommandExport } from "../types/commandTypes";

const calcPing = async (message: Message, args: string[]) => {
    const inProgress = new EmbedBuilder()
        .setTitle('Pinging...')
        .setDescription('Calculating latency…')
        .setColor(0xf59e0b);

    const sent = await message.reply({ embeds: [inProgress] });

    const latency = typeof (sent as any).createdTimestamp === 'number'
        ? Math.abs((sent as any).createdTimestamp - message.createdTimestamp)
        : message.client.ws.ping;

    const result = new EmbedBuilder()
        .setTitle('🏓 Ching!')
        .setDescription(`Latency: ${latency}ms`)
        .setColor(0x10b981);

    try {
        await (sent as any).edit({ embeds: [result] });
    } catch (e) {
        try { await message.reply({ embeds: [result] }); } catch {}
    }
};

const pingHelp: helpExport = {
    trigger: "ping",
    summary: "Check if the bot is online and responsive.",
    description:[
        "Measures message latency by comparing Discord timestamps, giving a quick indication of the bot's responsiveness."
    ],
    examples: [
        ".ping",
    ],
    notes:
        "Latency may vary depending on Discord server load and network conditions.",

};

export default {

    name: "ping",
    live: true,
    prefix: "ping",
    alt_prefixes: [],
    execute: calcPing,
    help: pingHelp,

} as CommandExport;