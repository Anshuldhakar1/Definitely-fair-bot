import type {
    RollExpressionNode,
    TermNode,
    DiceNode,
    DiceTermNode,
    NumberTermNode,
    DiceModifierNode,
    SelectorNode,
    OperationNode,
    SugarNode,
} from "../../types/ast";
import { RollError } from "../../errors/RollError";


export const parseArg = (argString: string): RollExpressionNode => {
    let input = argString.trim();

    const terms: TermNode[] = [];

    // Track current operator (default +)
    let currentOperator: "+" | "-" = "+";

    // Split by + / - while keeping operators
    const parts = input.split(/(?=[+-])|(?<=[+-])/g).filter(Boolean);

    for (const part of parts) {
        if (part === "+" || part === "-") {
            currentOperator = part as "+" | "-";
            continue;
        }

        // ---------- Numeric term ----------
        if (/^\d+$/.test(part)) {
            terms.push({
                kind: "number",
                operator: currentOperator,
                value: Number(part),
            });
            continue;
        }

        // ---------- Dice term ----------
        const diceMatch = part.match(/^(\d*)d(\d+)(.*)$/);
        if (diceMatch) {
            // const [, rawCount, rawSides, rest] = diceMatch;
            const rawCount = diceMatch[1] ?? "";
            const rawSides = diceMatch[2] ?? "";
            const rest = diceMatch[3] ?? "";


            const diceNode: DiceNode = {
                count: rawCount ? Number(rawCount) : 1,
                sides: Number(rawSides),
                modifiers: [],
            };

            // Parse modifiers (syntax only)
            let remaining = rest;

            while (remaining.length > 0) {
                // Sugar
                if (remaining.startsWith("adv")) {
                    diceNode.modifiers.push({ kind: "sugar", name: "adv" });
                    remaining = remaining.slice(3);
                    continue;
                }

                if (remaining.startsWith("dis")) {
                    diceNode.modifiers.push({ kind: "sugar", name: "dis" });
                    remaining = remaining.slice(3);
                    continue;
                }

                // Selector (kh, kl, dh, dl)
                const selectorMatch = remaining.match(/^(kh|kl|dh|dl)(\d+)/);
                if (selectorMatch) {
                    const [, selector, count] = selectorMatch;
                    diceNode.modifiers.push({
                        kind: "selector",
                        selector: selector as "kh" | "kl" | "dh" | "dl",
                        count: Number(count),
                    });
                    remaining = remaining.slice(selectorMatch[0].length);
                    continue;
                }

                // Reroll / Explode
                const operationMatch = remaining.match(/^(ro|r|!)(.*)/);
                if (operationMatch) {
                    const [, operator = ""] = operationMatch;
                    diceNode.modifiers.push({
                        kind: "operation",
                        operator: operator as "r" | "ro" | "!",
                    });
                    remaining = remaining.slice(operator.length);
                    continue;
                }

                // If nothing matches, stop parsing modifiers
                break;
            }

            terms.push({
                kind: "dice",
                operator: currentOperator,
                dice: diceNode,
            });

            continue;
        }

        // Unknown token — throw error
        throw new RollError(`Invalid token in dice expression: "${part}"`);
    }

    return { terms };
};


// .roll d4+3
// .roll d20 +2 adv
// .roll d8+ d2 dis 
// .roll 2d20dl1
// .roll 4d6!kh2
// .roll 4d6! kh1
// .roll 4d6 !kl1