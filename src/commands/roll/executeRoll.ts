import type {
    RollExpressionNode,
    DiceTermNode,
    NumberTermNode,
    DiceNode,
    DiceModifierNode,
    SelectorNode,
    OperationNode,
    SugarNode,
} from "../../types/ast";

/**
 * Result of rolling a single die
 */
export interface DieResult {
    value: number;
    isExploded?: boolean;
    isRerolled?: boolean;
}

/**
 * Result of rolling a dice term
 */
export interface DiceTermResult {
    dice: DiceNode;
    operator: "+" | "-";
    individualRolls: DieResult[];
    selectedRolls: DieResult[];
    total: number;
}

/**
 * Result of evaluating a number term
 */
export interface NumberTermResult {
    operator: "+" | "-";
    value: number;
}

/**
 * Complete result of evaluating a roll expression
 */
export interface RollResult {
    expression: string;
    diceResults: DiceTermResult[];
    numberResults: NumberTermResult[];
    total: number;
}

/**
 * Generates a random integer between min and max (inclusive)
 */
const randomInt = (min: number, max: number): number => {
    return Math.floor(Math.random() * (max - min + 1)) + min;
};

/**
 * Rolls a single die
 */
const rollDie = (sides: number): number => {
    return randomInt(1, sides);
};

/**
 * Evaluates a roll expression and returns the results
 * @param ast - The parsed and validated roll expression
 * @param originalExpression - The original expression string for display
 * @returns The complete roll result
 */
export const executeRoll = (
    ast: RollExpressionNode,
    originalExpression: string
): RollResult => {
    const diceResults: DiceTermResult[] = [];
    const numberResults: NumberTermResult[] = [];

    for (const term of ast.terms) {
        if (term.kind === "dice") {
            diceResults.push(evaluateDiceTerm(term));
        } else {
            numberResults.push({
                operator: term.operator,
                value: term.value,
            });
        }
    }

    // Calculate total
    let total = 0;
    for (const diceResult of diceResults) {
        if (diceResult.operator === "+") {
            total += diceResult.total;
        } else {
            total -= diceResult.total;
        }
    }

    for (const numberResult of numberResults) {
        if (numberResult.operator === "+") {
            total += numberResult.value;
        } else {
            total -= numberResult.value;
        }
    }

    return {
        expression: originalExpression,
        diceResults,
        numberResults,
        total,
    };
};

/**
 * Evaluates a dice term with all its modifiers
 */
const evaluateDiceTerm = (term: DiceTermNode): DiceTermResult => {
    const dice = term.dice;
    let individualRolls: DieResult[] = [];

    // Check for advantage/disadvantage sugar
    const hasAdv = dice.modifiers.some(
        (m) => m.kind === "sugar" && m.name === "adv"
    );
    const hasDis = dice.modifiers.some(
        (m) => m.kind === "sugar" && m.name === "dis"
    );

    // Roll initial dice
    const diceToRoll = hasAdv || hasDis ? 2 : dice.count;
    for (let i = 0; i < diceToRoll; i++) {
        individualRolls.push({ value: rollDie(dice.sides) });
    }

    // Apply advantage/disadvantage (roll 2, keep highest/lowest)
    // Store original rolls for display purposes
    const originalRollsForAdvDis = hasAdv || hasDis ? [...individualRolls] : [];
    
    if (hasAdv) {
        // Keep the higher roll (advantage = roll twice, keep highest)
        if (individualRolls[0]!.value >= individualRolls[1]!.value) {
            individualRolls = [individualRolls[0]!];
        } else {
            individualRolls = [individualRolls[1]!];
        }
    } else if (hasDis) {
        // Keep the lower roll (disadvantage = roll twice, keep lowest)
        if (individualRolls[0]!.value <= individualRolls[1]!.value) {
            individualRolls = [individualRolls[0]!];
        } else {
            individualRolls = [individualRolls[1]!];
        }
    }

    // Apply operations (explode, reroll) before selectors
    individualRolls = applyOperations(individualRolls, dice.sides, dice.modifiers);

    // Apply selectors (keep/drop highest/lowest)
    const selectedRolls = applySelectors(individualRolls, dice.modifiers);

    // Calculate total
    const total = selectedRolls.reduce((sum, roll) => sum + roll.value, 0);

    return {
        dice,
        operator: term.operator,
        individualRolls,
        selectedRolls,
        total,
    };
};

/**
 * Applies operation modifiers (explode, reroll) to dice rolls
 */
const applyOperations = (
    rolls: DieResult[],
    sides: number,
    modifiers: DiceModifierNode[]
): DieResult[] => {
    let result = [...rolls];

    for (const modifier of modifiers) {
        if (modifier.kind !== "operation") continue;

        if (modifier.operator === "!") {
            // Explode: reroll dice that roll maximum value
            result = result.flatMap((roll) => {
                const rolls: DieResult[] = [{ ...roll, isExploded: false }];
                let currentRoll = roll.value;

                while (currentRoll === sides) {
                    const newRoll = rollDie(sides);
                    rolls.push({ value: newRoll, isExploded: true });
                    currentRoll = newRoll;
                }

                return rolls;
            });
        } else if (modifier.operator === "r" || modifier.operator === "ro") {
            // Reroll: reroll dice that roll 1 (or condition if specified)
            const rerollValue = modifier.condition?.value ?? 1;
            result = result.map((roll) => {
                if (roll.value === rerollValue) {
                    return { value: rollDie(sides), isRerolled: true };
                }
                return roll;
            });
        }
    }

    return result;
};

/**
 * Applies selector modifiers (keep/drop highest/lowest) to dice rolls
 */
const applySelectors = (
    rolls: DieResult[],
    modifiers: DiceModifierNode[]
): DieResult[] => {
    let result = [...rolls];

    // Sort rolls by value for selection
    const sortedRolls = [...rolls].sort((a, b) => b.value - a.value);

    for (const modifier of modifiers) {
        if (modifier.kind !== "selector") continue;

        const selector = modifier as SelectorNode;
        const count = selector.count;

        switch (selector.selector) {
            case "kh": // Keep highest
                result = sortedRolls.slice(0, count);
                break;
            case "kl": // Keep lowest
                result = sortedRolls.slice(-count);
                break;
            case "dh": // Drop highest
                result = sortedRolls.slice(count);
                break;
            case "dl": // Drop lowest
                result = sortedRolls.slice(0, sortedRolls.length - count);
                break;
        }
    }

    return result;
};
