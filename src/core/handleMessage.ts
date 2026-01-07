import { Embed, EmbedBuilder, type Message } from "discord.js";
import { RollError } from "../errors/RollError";
import { CharacterError } from "../errors/CharacterError";

const BOT_PREFIX = ".";

export const handleMessage = async (message: Message, commands: Map<string, any>): Promise<void> => { 
    if (message.author.bot || !message.content || !message.content.startsWith(BOT_PREFIX)) {
        return;
    }
    const withoutPrefix = message.content.slice(BOT_PREFIX.length).trim();
    if (!withoutPrefix) return;

    const parts = withoutPrefix.split(/\s+/);
    const trigger = parts[0];
    const args = parts.slice(1);

    if (!trigger) return;

    const command = commands.get(trigger);
    if (!command) {
        try {
            const embed = new EmbedBuilder()
                .setTitle('Error')
                .setDescription('This command does not exist.')
                .setColor(0xef4444);
            await message.reply({ embeds: [embed] });
        } catch (e) {
            console.error('Failed to send error reply:', e);
        }
        return;
    }

    // actual command execution

    try {

        await command.execute(message, args);
    } catch (err) {

        if (err instanceof RollError) {
            console.error("Roll Error:", err.variable);
            const embed = new EmbedBuilder()
                .setTitle('RollError')
                .setDescription(err.variable)
                .setColor(0xef4444);
            await message.reply({ embeds: [embed] });

            return;
        }

        if (err instanceof CharacterError) {
            console.error("Character Error:", err.message);
            const embed = new EmbedBuilder()
                .setTitle('Character Error')
                .setDescription(err.message)
                .setColor(0xef4444);
            await message.reply({ embeds: [embed] });

            return;
        }   

        console.error('Command execution error (message):', err);
        try {
            const embed = new EmbedBuilder()
                .setTitle('Error')
                .setDescription('There was an error while executing this command.')
                .setColor(0xef4444);
            await message.reply({ embeds: [embed] });
        } catch (e) {
            console.error('Failed to send error reply:', e);
        }
    }

};
