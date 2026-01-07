import type { RollExpressionNode, DiceNode, DiceTermNode } from "../../types/ast";
import { RollError } from "../../errors/RollError";

/**
 * Configuration limits for dice rolling
 */
const DICE_LIMITS = {
    MAX_DICE_COUNT: 100,
    MAX_DICE_SIDES: 1000,
    MAX_TERMS: 50,
} as const;

/**
 * Validates a parsed roll expression AST
 * @param ast - The parsed roll expression
 * @throws {RollError} If validation fails
 */
export const validateRoll = (ast: RollExpressionNode): void => {
    if (!ast.terms || ast.terms.length === 0) {
        throw new RollError("Roll expression must contain at least one term.");
    }

    if (ast.terms.length > DICE_LIMITS.MAX_TERMS) {
        throw new RollError(
            `Too many terms in expression. Maximum ${DICE_LIMITS.MAX_TERMS} terms allowed.`
        );
    }

    for (const term of ast.terms) {
        if (term.kind === "dice") {
            validateDiceTerm(term);
        }
    }
};

/**
 * Validates a single dice term
 * @param term - The dice term to validate
 * @throws {RollError} If validation fails
 */
const validateDiceTerm = (term: DiceTermNode): void => {
    const dice = term.dice;

    // Validate dice count
    if (dice.count < 1) {
        throw new RollError("Dice count must be at least 1.");
    }

    if (dice.count > DICE_LIMITS.MAX_DICE_COUNT) {
        throw new RollError(
            `Dice count (${dice.count}) exceeds maximum of ${DICE_LIMITS.MAX_DICE_COUNT}.`
        );
    }

    // Validate dice sides
    if (dice.sides < 2) {
        throw new RollError("Dice must have at least 2 sides.");
    }

    if (dice.sides > DICE_LIMITS.MAX_DICE_SIDES) {
        throw new RollError(
            `Dice sides (${dice.sides}) exceeds maximum of ${DICE_LIMITS.MAX_DICE_SIDES}.`
        );
    }

    // Validate modifiers
    validateModifiers(dice);
};

/**
 * Validates dice modifiers for conflicts and invalid combinations
 * @param dice - The dice node to validate modifiers for
 * @throws {RollError} If modifier validation fails
 */
const validateModifiers = (dice: DiceNode): void => {
    const modifiers = dice.modifiers;
    const sugarModifiers = modifiers.filter((m) => m.kind === "sugar");
    const selectorModifiers = modifiers.filter((m) => m.kind === "selector");

    // Check for conflicting sugar modifiers (adv and dis)
    const hasAdv = sugarModifiers.some((m) => m.name === "adv");
    const hasDis = sugarModifiers.some((m) => m.name === "dis");

    if (hasAdv && hasDis) {
        throw new RollError("Cannot use both advantage (adv) and disadvantage (dis) on the same dice.");
    }

    // Validate selector counts
    for (const selector of selectorModifiers) {
        if (selector.count < 1) {
            throw new RollError("Selector count must be at least 1.");
        }

        // For keep/drop selectors, count shouldn't exceed dice count
        if (selector.count > dice.count) {
            throw new RollError(
                `Selector count (${selector.count}) cannot exceed dice count (${dice.count}).`
            );
        }
    }

    // Validate that advantage/disadvantage requires exactly 1 dice
    // (it will roll 2 and keep one)
    if ((hasAdv || hasDis) && dice.count !== 1) {
        throw new RollError("Advantage and disadvantage can only be used with 1 die (they roll 2 and keep one).");
    }
};
