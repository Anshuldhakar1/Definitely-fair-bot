import { Client, GatewayIntentBits, Events, Partials } from 'discord.js';
import { DISCORD_BOT_TOKEN } from "./env.ts";
import { handleMessage } from "./core/handleMessage.ts";
import { loadCommands } from './core/loadCommands.ts';
// import { readdir } from 'fs/promises';

console.log("Starting Bot ...")
const commands = await loadCommands();

const client = new Client({
    intents: [
        GatewayIntentBits.Guilds,
        GatewayIntentBits.GuildMessages,
        GatewayIntentBits.DirectMessages,
        GatewayIntentBits.MessageContent
    ],
    partials: [Partials.Channel]
});

client.once(Events.ClientReady, (c) => {
    console.log(`Ready! Logged in as ${c.user.tag}`);
});

client.on(Events.MessageCreate, (message) => {
    handleMessage(message, commands);
});

// Graceful shutdown handler
async function shutdown(signal: string) {
    console.log(`\n${signal} received. Shutting down gracefully...`);
    try {
        client.destroy();
        console.log('Bot disconnected successfully.');
        process.exit(0);
    } catch (error) {
        console.error('Error during shutdown:', error);
        process.exit(1);
    }
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));

client.login(DISCORD_BOT_TOKEN);
