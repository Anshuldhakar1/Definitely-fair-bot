import type { Message } from "discord.js";
import type { CommandExport, helpExport } from "../../types/commandTypes";
import { RollError } from "../../errors/RollError";
import { parseArg } from "./parseArg";
import { validateRoll } from "./validateRoll";
import { executeRoll } from "./executeRoll";
import { formatRollResult, formatRollError } from "./formatResult";
import { DUNGEON_MASTER_ROLE } from "../../env";

const doRoll = async (message: Message, args: string[]) => {
    if (!args || args.length === 0) {
        throw new RollError("No arguments provided for the roll command.");
    }

    // Detect and extract space-separated adv/dis modifiers
    let spaceSeparatedAdv: "adv" | null = null;
    let spaceSeparatedDis: "dis" | null = null;
    
    const filteredArgs = args.filter(arg => {
        const lowerArg = arg.toLowerCase().trim();
        if (lowerArg === "adv") {
            spaceSeparatedAdv = "adv";
            return false;
        }
        if (lowerArg === "dis") {
            spaceSeparatedDis = "dis";
            return false;
        }
        return true;
    });

    if (spaceSeparatedAdv && spaceSeparatedDis) {
        throw new RollError("Cannot use both advantage and disadvantage.");
    }

    let argStringCombined = filteredArgs.join("").trim();
    const isHidden = argStringCombined.includes("-h");

    if (isHidden) {
        // Check if user has the Dungeon Master role
        const member = message.member;
        if (!member) {
            throw new RollError("Hidden rolls can only be used in a server, not in direct messages.");
        }

        const hasDMRole = member.roles.cache.has(DUNGEON_MASTER_ROLE);
        if (!hasDMRole) {
            throw new RollError("Only users with the Dungeon Master role can use hidden rolls (-h).");
        }

        argStringCombined = argStringCombined.replace(/-h/g, "").trim();
    }

    if (!argStringCombined) {
        throw new RollError("No dice expression provided after removing flags.");
    }

    try {
        // Parse the dice expression into an AST
        const ast = parseArg(argStringCombined);

        // Apply space-separated adv/dis modifiers to the first dice term
        const modifierToApply = spaceSeparatedAdv || spaceSeparatedDis;
        if (modifierToApply) {
            const firstDiceTerm = ast.terms.find(term => term.kind === "dice");
            if (firstDiceTerm && firstDiceTerm.kind === "dice") {
                // Check if modifier already exists
                const hasAdv = firstDiceTerm.dice.modifiers.some(
                    m => m.kind === "sugar" && m.name === "adv"
                );
                const hasDis = firstDiceTerm.dice.modifiers.some(
                    m => m.kind === "sugar" && m.name === "dis"
                );
                
                if (!hasAdv && !hasDis) {
                    firstDiceTerm.dice.modifiers.push({
                        kind: "sugar",
                        name: modifierToApply,
                    });
                } else if ((modifierToApply === "adv" && hasDis) || (modifierToApply === "dis" && hasAdv)) {
                    throw new RollError("Cannot use both advantage and disadvantage on the same dice.");
                }
            } else {
                throw new RollError("Advantage and disadvantage can only be applied to dice terms.");
            }
        }

        // Validate the AST
        validateRoll(ast);

        // Execute the roll
        const result = executeRoll(ast, argStringCombined);

        // Format and send the result
        const embed = formatRollResult(result, isHidden);

        if (isHidden) {
            // For hidden rolls, send as ephemeral reply (only visible to the user)
            // await message.reply({ embeds: [embed], ephemeral: true });
            // ephemeral messages are not supported in this format, instead we will send these to the user in private messages.
            await message.author.send({ embeds: [embed] });
        } else {
            await message.reply({ embeds: [embed] });
        }
    } catch (error) {
        // Handle parsing/validation errors
        if (error instanceof RollError) {
            throw error; // Re-throw to be handled by handleMessage
        }

        // Handle unexpected errors
        const errorMessage =
            error instanceof Error
                ? error.message
                : "An unexpected error occurred while rolling dice.";
        throw new RollError(errorMessage);
    }
};

const rollHelp: helpExport = {
    summary: "Roll dice using standard dice notation with advanced modifiers.",
    usage: [
        "roll <dice>",
        "roll <dice> <modifier>",
        "roll <dice> -h"
    ],
    examples: [
        ".roll 3d6+5",
        ".roll d20+3 adv",
        ".roll 4d6!kh2+5",
        ".roll d20+5 -h"
    ],
    description: [
        "Rolls dice using common tabletop dice notation.",
        "Supports multiple dice, numeric modifiers, and advanced features:",
        "",
        "**Modifiers:** `adv`, `dis` (d20 only), `kh`, `kl`, `dh`, `dl` (with count), `!` (explode)",
        "",
        "**Note:** `adv` and `dis` can be space-separated (e.g., `.roll d20+3 adv`) or attached to dice (e.g., `d20adv+3`)."
    ],
    arguments: [
        {
            name: "dice",
            description: "Dice notation such as 1d20, 2d6, or d100. Supports modifiers: adv, dis, kh, kl, dh, dl, and !"
        },
        {
            name: "modifier",
            description: "Optional numeric modifier added to the roll (e.g., +3, -2). Can be combined with dice modifiers."
        },
        {
            name: "-h",
            description: "Optional flag to make the roll hidden (sent via direct message, only visible to you). Requires Dungeon Master role."
        }
    ],
    notes: "Whitespace is optional. Maximum 100 dice per term, 1000 sides per die, 50 terms per expression. Advantage/disadvantage requires 1 die (rolls 2, keeps highest/lowest). Hidden rolls (-h) require the Dungeon Master role.",
    trigger: "roll"
};

export default {
    
    name: "roll",
    live: true,
    prefix: "roll",
    alt_prefixes: ["r"],
    // alt_prefixes: [],
    execute: doRoll,
    help: rollHelp,

} as CommandExport;