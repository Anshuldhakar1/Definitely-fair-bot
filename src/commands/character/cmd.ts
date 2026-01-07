import type { Message } from "discord.js";
import type { CommandExport, helpExport } from "../../types/commandTypes";
// import { ingestCharacter } from "./ingest";
import { importFromDiceCloud } from "./dicecloudImport";
import { CharacterError } from "../../errors/CharacterError";

const characterHelp: helpExport = {
    trigger: "character",
    summary: "Manage D&D 5e characters - ingest from PDF, import/export JSON, view, and list",
    description: [
        "Manage your D&D 5e characters stored in the bot.",
        "",
        "**Subcommands:**",
        "- `ingest <pdf_url>` - Download and process a PDF character sheet",
        "- `dicecloud <url_or_id>` - Import a character from DiceCloud",
        "- `import` - Import a character from a JSON file attachment",
        "- `export <name>` - Export a character as a JSON file",
        "- `view <name>` - View character details",
        "- `list` - List all your characters",
        "- `delete <name>` - Delete a character"
    ],
    examples: [
        ".character ingest https://example.com/character.pdf",
        ".character dicecloud https://dicecloud.com/character/qwZXT9Gw25ge6LvrC",
        ".character view Aragorn",
        ".character list",
        ".character export Aragorn"
    ],
    notes: "PDF ingestion requires a valid PDF URL. The bot will download and process the PDF automatically.",
    usage: [
        ".character ingest <pdf_url>",
        ".character dicecloud <url_or_id>",
        ".character view <name>",
        ".character list",
        ".character export <name>",
        ".character import",
        ".character delete <name>"
    ],
    arguments: [
        {
            name: "subcommand",
            description: "The action to perform: ingest, dicecloud, view, list, export, import, or delete"
        },
        {
            name: "pdf_url or name",
            description: "For ingest: URL to PDF file. For other commands: character name"
        }
    ]
};

const executeCharacter = async (message: Message, args: string[]): Promise<void> => {
    if (!args || args.length === 0) {
        throw new CharacterError("No subcommand provided. Use `.character help` for usage information.");
    }

    const subcommand = args[0]?.toLowerCase();
    if (!subcommand) {
        throw new CharacterError("No subcommand provided. Use `.character help` for usage information.");
    }

    try {
        switch (subcommand) {
            case 'ingest':
                // await ingestCharacter(message, args.slice(1));
                // break;
                 // TODO: Implement export
                throw new CharacterError("Ingest command not yet implemented.");
            case 'dicecloud':
            case 'dc':
                await importFromDiceCloud(message, args.slice(1));
                break;
            case 'import':
                // TODO: Implement import
                throw new CharacterError("Import command not yet implemented. Use `.character ingest <pdf_url>` for now.");
            case 'export':
                // TODO: Implement export
                throw new CharacterError("Export command not yet implemented.");
            case 'view':
                // TODO: Implement view
                throw new CharacterError("View command not yet implemented.");
            case 'list':
                // TODO: Implement list
                throw new CharacterError("List command not yet implemented.");
            case 'delete':
                // TODO: Implement delete
                throw new CharacterError("Delete command not yet implemented.");
            case 'help':
                // Help is handled by the help command system
                throw new CharacterError("Use `.help character` for detailed help.");
            default:
                throw new CharacterError(`Unknown subcommand: ${subcommand}. Use \`.character help\` for usage information.`);
        }
    } catch (error) {
        if (error instanceof CharacterError) {
            // throw error;
        }
        throw new CharacterError(`Error executing character command: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
};

export default {
    name: "character",
    live: true,
    prefix: "character",
    alt_prefixes: ["char", "c"],
    execute: executeCharacter,
    help: characterHelp,
} as CommandExport;
