import type { Message } from "discord.js";
import { EmbedBuilder } from "discord.js";
import { CharacterError } from "../../errors/CharacterError";
import { fetchDiceCloudCharacter, extractCharacterIdFromUrl } from "../../core/dicecloudClient";
import { convertDiceCloudToCharacter } from "../../core/dicecloudConverter";
import { saveCharacter } from "../../core/characterStorage";

/**
 * Handles the character import from DiceCloud
 * Fetches character data from DiceCloud API and imports it
 */
export async function importFromDiceCloud(message: Message, args: string[]): Promise<void> {
    if (!args || args.length === 0) {
        throw new CharacterError("No DiceCloud URL or character ID provided. Usage: `.character dicecloud <url_or_id>`");
    }

    const input = args[0];
    if (!input) {
        throw new CharacterError("No DiceCloud URL or character ID provided. Usage: `.character dicecloud <url_or_id>`");
    }
    const characterName = args[1]; // Optional character name override

    // Send initial response
    const processingEmbed = new EmbedBuilder()
        .setTitle('Importing from DiceCloud')
        .setDescription('Fetching character data from DiceCloud...')
        .setColor(0x3498db);
    
    const processingMessage = await message.reply({ embeds: [processingEmbed] });

    try {
        // Extract character ID from URL or use as-is
        let characterId: string = "";
        try {
            characterId = extractCharacterIdFromUrl(input);
        } catch (error) {
            throw new CharacterError(`Invalid DiceCloud URL or character ID: ${input}`);
        }

        // Update embed
        processingEmbed.setDescription(`Fetching character data from DiceCloud (ID: ${characterId})...`);
        await processingMessage.edit({ embeds: [processingEmbed] });

        // Fetch character from DiceCloud
        const dicecloudData = await fetchDiceCloudCharacter(characterId);

        // Update embed
        processingEmbed.setDescription('Character data fetched. Converting to bot format...');
        await processingMessage.edit({ embeds: [processingEmbed] });

        // Convert to our character schema
        let character = convertDiceCloudToCharacter(dicecloudData, message.author.id);

        // Override character name if provided
        if (characterName) {
            character.metadata.characterName = characterName;
            character.basicInfo.name = characterName;
        }

        // Update metadata
        character.metadata.lastModified = new Date().toISOString();

        // Save character
        await saveCharacter(character);

        // Success embed
        const successEmbed = new EmbedBuilder()
            .setTitle('Character Imported Successfully')
            .setDescription(`Character **${character.basicInfo.name}** has been imported from DiceCloud!`)
            .addFields(
                { name: 'Level', value: character.basicInfo.level.toString(), inline: true },
                { name: 'Class', value: character.classes.map(c => `${c.name} ${c.level}`).join(' / ') || 'Unknown', inline: true },
                { name: 'Race', value: character.race.name || 'Unknown', inline: true },
                { name: 'DiceCloud ID', value: characterId, inline: false }
            )
            .setColor(0x2ecc71) 
            .setFooter({ text: 'Imported from DiceCloud' });

        await processingMessage.edit({ embeds: [successEmbed] });

    } catch (error) {
        // Error embed
        const errorMessage = error instanceof Error ? error.message : 'Unknown error occurred';
        const errorEmbed = new EmbedBuilder()
            .setTitle('Import Failed')
            .setDescription(`Failed to import character from DiceCloud:\n\`${errorMessage}\``)
            .setColor(0xe74c3c);

        await processingMessage.edit({ embeds: [errorEmbed] });

        setTimeout(async () => {
            await processingMessage.delete();
        }, 1000);

        throw new CharacterError(errorMessage);
    }
}
