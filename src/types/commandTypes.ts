import type { Message } from "discord.js";

export interface helpExport {
    trigger: string;   
    summary: string;   
    description: string[];  
    examples: string[];
    notes: string;
    aliases?: string[];
    arguments?: { name: string; description: string }[];
    usage?: string[];
}

export interface CommandExport {
    live: true;
    name: string;
    prefix: string;
    alt_prefixes: string[];
    execute: (message: Message, args: string[]) => void;
    help: helpExport;
}

export interface notLiveCommandExport {
    live: false;
}