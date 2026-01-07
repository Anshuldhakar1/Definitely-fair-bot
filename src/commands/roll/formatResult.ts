import { EmbedBuilder } from "discord.js";
import type { RollResult, DiceTermResult } from "./executeRoll";

/**
 * Formats a roll result into a Discord message
 * @param result - The roll result to format
 * @param isHidden - Whether the roll should be hidden (ephemeral)
 * @returns A Discord embed builder
 */
export const formatRollResult = (
    result: RollResult,
    isHidden: boolean = false
): EmbedBuilder => {
    const embed = new EmbedBuilder()
        .setColor(0x3b82f6);

    // Determine if we should use simple or complex format
    const isComplex = isComplexRoll(result);
    
    let description: string;
    if (isComplex) {
        description = formatComplexRoll(result);
    } else {
        description = formatSimpleRoll(result);
    }

    embed.setDescription(description);

    // Add footer for hidden rolls
    if (isHidden) {
        embed.setFooter({ text: "This is a hidden roll (only you can see this)" });
    }

    return embed;
};

/**
 * Determines if a roll is complex enough to warrant detailed output
 */
const isComplexRoll = (result: RollResult): boolean => {
    // Complex if:
    // - Multiple dice terms with modifiers
    // - Any term has multiple modifiers
    // - Any term has selectors (keep/drop)
    // - Explosions or rerolls
    
    if (result.diceResults.length > 1) return true;
    if (result.diceResults.length === 0) return false;
    
    const diceResult = result.diceResults[0]!;
    const modifiers = diceResult.dice.modifiers;
    
    // Multiple modifiers
    if (modifiers.length > 1) return true;
    
    // Has selectors
    if (modifiers.some(m => m.kind === "selector")) return true;
    
    // Has operations
    if (modifiers.some(m => m.kind === "operation")) return true;
    
    // Has dropped rolls
    if (diceResult.individualRolls.length > diceResult.selectedRolls.length) return true;
    
    return false;
};

/**
 * Gets a random funny phrase
 */
const getRandomPhrase = (): string => {
    const phrases = [
        "Quick Mafs 🎲 ",
        "Rolling Thunder 🎲 ",
        "That's It That's the Roll 🎲 ",
        "No Cap 🎲 ",
    ];
    return phrases[Math.floor(Math.random() * phrases.length)]!;
};

/**
 * Formats a simple roll (2 lines max)
 */
const formatSimpleRoll = (result: RollResult): string => {
    const parts: string[] = [];
    let isFirstTerm = true;
    
    // Build result line
    for (const diceResult of result.diceResults) {
        const operator = diceResult.operator === "+" ? "+" : "-";
        const diceNotation = formatDiceNotation(diceResult.dice);
        
        // Format rolls with dropped dice shown in strikethrough
        const rollParts: string[] = [];
        const selectedValues = diceResult.selectedRolls.map(r => r.value);
        const allValues = diceResult.individualRolls.map(r => r.value);
        
        // Track which values are selected vs dropped
        const selectedCounts = new Map<number, number>();
        for (const val of selectedValues) {
            selectedCounts.set(val, (selectedCounts.get(val) || 0) + 1);
        }
        
        const allCounts = new Map<number, number>();
        for (const val of allValues) {
            allCounts.set(val, (allCounts.get(val) || 0) + 1);
        }
        
        const displayRolls: string[] = [];
        for (const [value, count] of allCounts.entries()) {
            const selected = selectedCounts.get(value) || 0;
            const dropped = count - selected;
            
            // Add selected rolls
            for (let i = 0; i < selected; i++) {
                displayRolls.push(value.toString());
            }
            
            // Add dropped rolls with strikethrough
            for (let i = 0; i < dropped; i++) {
                displayRolls.push(`~~${value}~~`);
            }
        }
        
        const rollStr = displayRolls.length > 0 
            ? `(${displayRolls.join(", ")})` 
            : "()";
        
        // Skip operator for first term
        if (isFirstTerm) {
            parts.push(`${diceNotation}${rollStr}`);
            isFirstTerm = false;
        } else {
            parts.push(`${operator} ${diceNotation}${rollStr}`);
        }
    }
    
    // Add number modifiers
    for (const numResult of result.numberResults) {
        const operator = numResult.operator === "+" ? "+" : "-";
        if (isFirstTerm) {
            parts.push(`${numResult.value}`);
            isFirstTerm = false;
        } else {
            parts.push(`${operator} ${numResult.value}`);
        }
    }
    
    // Build output with random phrase
    const phrase = getRandomPhrase();
    const output = `${phrase}: ${parts.join(" ")}\nTotal: **${result.total}**`;
    
    return output;
};

/**
 * Formats a complex roll with step-by-step details
 */
const formatComplexRoll = (result: RollResult): string => {
    let output = "";
    let isFirstTerm = true;
    
    // Add random phrase
    const phrase = getRandomPhrase();
    output += `${phrase}: `;
    
    // Format each dice term with step-by-step
    for (const diceResult of result.diceResults) {
        const operator = diceResult.operator === "+" ? "+" : "-";
        const dice = diceResult.dice;
        
        // Skip operator for first term
        if (isFirstTerm) {
            output += `\`${dice.count}d${dice.sides}:\``;
            isFirstTerm = false;
        } else {
            output += `\`${operator}\` \`${dice.count}d${dice.sides}:\``;
        }
        
        // Show initial rolls
        const initialRolls = diceResult.individualRolls.map(r => r.value);
        output += `(${initialRolls.join(",")}) `;
        
        // Show each modifier step
        let currentRolls = [...diceResult.individualRolls];
        const modifiers = dice.modifiers;
        
        for (const modifier of modifiers) {
            if (modifier.kind === "sugar") {
                if (modifier.name === "adv") {
                    // Show which was kept (higher)
                    const sorted = [...currentRolls].sort((a, b) => b.value - a.value);
                    const kept = sorted[0]!;
                    const dropped = sorted[1]!;
                    output += `\`adv:\`(${kept.value},~~${dropped.value}~~) `;
                    currentRolls = [kept];
                } else if (modifier.name === "dis") {
                    // Show which was kept (lower)
                    const sorted = [...currentRolls].sort((a, b) => a.value - b.value);
                    const kept = sorted[0]!;
                    const dropped = sorted[1]!;
                    output += `\`dis:\`(${kept.value},~~${dropped.value}~~) `;
                    currentRolls = [kept];
                }
            } else if (modifier.kind === "operation") {
                if (modifier.operator === "!") {
                    // Show exploded rolls
                    const exploded = currentRolls.filter(r => r.isExploded);
                    const normal = currentRolls.filter(r => !r.isExploded);
                    if (exploded.length > 0) {
                        const explodedVals = exploded.map(r => r.value).join(",");
                        const normalVals = normal.map(r => r.value).join(",");
                        output += `\`!:\`(${normalVals}${normalVals ? "," : ""}${explodedVals}!) `;
                    }
                } else if (modifier.operator === "r" || modifier.operator === "ro") {
                    const rerolled = currentRolls.filter(r => r.isRerolled);
                    if (rerolled.length > 0) {
                        output += `\`rr:\`(${currentRolls.map(r => r.value).join(",")}) `;
                    }
                }
            } else if (modifier.kind === "selector") {
                // Show selection with dropped dice
                const sorted = [...currentRolls].sort((a, b) => b.value - a.value);
                let selected: typeof currentRolls;
                let dropped: typeof currentRolls;
                
                switch (modifier.selector) {
                    case "kh": // Keep highest
                        selected = sorted.slice(0, modifier.count);
                        dropped = sorted.slice(modifier.count);
                        break;
                    case "kl": // Keep lowest
                        selected = sorted.slice(-modifier.count);
                        dropped = sorted.slice(0, sorted.length - modifier.count);
                        break;
                    case "dh": // Drop highest
                        selected = sorted.slice(modifier.count);
                        dropped = sorted.slice(0, modifier.count);
                        break;
                    case "dl": // Drop lowest
                        selected = sorted.slice(0, sorted.length - modifier.count);
                        dropped = sorted.slice(-modifier.count);
                        break;
                    default:
                        selected = currentRolls;
                        dropped = [];
                }
                
                const selectedVals = selected.map(r => r.value).join(",");
                const droppedVals = dropped.map(r => `~~${r.value}~~`).join(",");
                output += `\`${modifier.selector}${modifier.count}:\`(${selectedVals}${droppedVals ? "," + droppedVals : ""}) `;
                currentRolls = selected;
            }
        }
        
        output += `\`=\` ${diceResult.total}\n`;
    }
    
    // Add number modifiers
    for (const numResult of result.numberResults) {
        const operator = numResult.operator === "+" ? "+" : "-";
        if (isFirstTerm) {
            output += `${numResult.value}\n`;
            isFirstTerm = false;
        } else {
            output += `\`${operator}\` ${numResult.value}\n`;
        }
    }
    
    output += `Total: **${result.total}**`;
    
    return output;
};

/**
 * Formats a dice node into notation string
 */
const formatDiceNotation = (dice: {
    count: number;
    sides: number;
    modifiers: Array<{ kind: string; [key: string]: any }>;
}): string => {
    let notation = `${dice.count}d${dice.sides}`;

    // Add modifiers in a readable format
    for (const modifier of dice.modifiers) {
        if (modifier.kind === "sugar") {
            notation += modifier.name;
        } else if (modifier.kind === "selector") {
            notation += `${modifier.selector}${modifier.count}`;
        } else if (modifier.kind === "operation") {
            notation += modifier.operator;
        }
    }

    return notation;
};

/**
 * Formats an error into a Discord embed
 * @param error - The error message
 * @returns A Discord embed builder
 */
export const formatRollError = (error: string): EmbedBuilder => {
    return new EmbedBuilder()
        .setTitle("❌ Roll Error")
        .setDescription(error)
        .setColor(0xef4444);
};
