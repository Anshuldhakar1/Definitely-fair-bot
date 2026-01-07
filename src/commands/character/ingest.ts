import type { Message } from "discord.js";
import { EmbedBuilder } from "discord.js";
import { CharacterError } from "../../errors/CharacterError";
import { downloadPdf, processPdf, cleanupTempFile } from "../../core/pdfProcessor";
import { saveCharacter } from "../../core/characterStorage";
import type { Character } from "../../types/characterTypes";

/**
 * Handles the character ingest command
 * Downloads a PDF from URL, processes it, and imports the character
 */
export async function ingestCharacter(message: Message, args: string[]): Promise<void> {
    if (!args || args.length === 0) {
        throw new CharacterError("No PDF URL provided. Usage: `.character ingest <pdf_url>`");
    }

    const pdfUrl = args[0];
    const characterName = args[1]; // Optional character name override

    // Validate URL format
    try {
        new URL(pdfUrl);
    } catch {
        throw new CharacterError("Invalid URL format. Please provide a valid PDF URL.");
    }

    // Send initial response
    const processingEmbed = new EmbedBuilder()
        .setTitle('Processing PDF')
        .setDescription('Downloading and processing PDF character sheet...')
        .setColor(0x3498db);
    
    const processingMessage = await message.reply({ embeds: [processingEmbed] });

    let pdfPath: string | null = null;

    try {
        // Download PDF
        pdfPath = await downloadPdf(pdfUrl);

        // Update embed
        processingEmbed.setDescription('PDF downloaded. Extracting character data...');
        await processingMessage.edit({ embeds: [processingEmbed] });

        // Process PDF
        let character = await processPdf(pdfPath);

        // Override character name if provided
        if (characterName) {
            character.metadata.characterName = characterName;
            character.basicInfo.name = characterName;
        }

        // Set user ID
        character.metadata.userId = message.author.id;
        character.metadata.lastModified = new Date().toISOString();

        // Save character
        await saveCharacter(character);

        // Success embed
        const successEmbed = new EmbedBuilder()
            .setTitle('Character Ingested Successfully')
            .setDescription(`Character **${character.basicInfo.name}** has been imported!`)
            .addFields(
                { name: 'Level', value: character.basicInfo.level.toString(), inline: true },
                { name: 'Class', value: character.classes.map(c => `${c.name} ${c.level}`).join(' / ') || 'Unknown', inline: true },
                { name: 'Race', value: character.race.name || 'Unknown', inline: true }
            )
            .setColor(0x2ecc71);

        await processingMessage.edit({ embeds: [successEmbed] });

    } catch (error) {
        // Error embed
        const errorMessage = error instanceof Error ? error.message : 'Unknown error occurred';
        const errorEmbed = new EmbedBuilder()
            .setTitle('Ingestion Failed')
            .setDescription(`Failed to ingest character from PDF:\n\`${errorMessage}\``)
            .setColor(0xe74c3c);

        await processingMessage.edit({ embeds: [errorEmbed] });

        throw new CharacterError(errorMessage);
    } finally {
        // Clean up temp PDF file
        if (pdfPath) {
            await cleanupTempFile(pdfPath);
        }
    }
}
