import { readdir } from "fs/promises";
import path from "path";
import type { CommandExport, notLiveCommandExport } from "../types/commandTypes";

export const loadCommands = async (): Promise<Map<string, CommandExport>> => {
    const commands = new Map<string, CommandExport>();
    const commandsFolderPath = path.resolve("./src/commands");

    const entries = await readdir(commandsFolderPath, { withFileTypes: true });

    for (const entry of entries) {
        let modulePath: string | null = null;

        // Case 1: ./commands/foo.ts
        if (entry.isFile() && entry.name.endsWith(".ts")) {
            modulePath = path.join(commandsFolderPath, entry.name);
        }

        // Case 2: ./commands/foo/cmd.ts
        if (entry.isDirectory()) {
            const candidate = path.join(commandsFolderPath, entry.name, "cmd.ts");
            try {
                await readdir(path.dirname(candidate));
                modulePath = candidate;
            } catch {
                // folder exists but no cmd.ts → ignore
            }
        }

        if (!modulePath) continue;

        const imported = await import(modulePath);
        const command: CommandExport | notLiveCommandExport = imported.default;

        if (!command?.live) continue;

        // primary prefix
        commands.set(command.prefix, command);

        // alternate prefixes
        if (Array.isArray(command.alt_prefixes)) {
            for (const alt of command.alt_prefixes) {
                commands.set(alt, command);
            }
        }
    }

    return commands;
};
