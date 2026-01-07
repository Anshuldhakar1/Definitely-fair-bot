import { formatRollResult, formatRollError } from "../src/commands/roll/formatResult";
import type { RollResult } from "../src/commands/roll/executeRoll";

describe("formatRollResult", () => {
    describe("simple rolls", () => {
        it("formats a single die roll", () => {
            const result: RollResult = {
                expression: "d20",
                diceResults: [
                    {
                        dice: {
                            count: 1,
                            sides: 20,
                            modifiers: [],
                        },
                        operator: "+",
                        individualRolls: [{ value: 15 }],
                        selectedRolls: [{ value: 15 }],
                        total: 15,
                    },
                ],
                numberResults: [],
                total: 15,
            };

            const embed = formatRollResult(result, false);
            const data = embed.toJSON();

            expect(data.title).toBe("🎲 Dice Roll");
            expect(data.color).toBe(0x3b82f6);
            expect(data.description).toContain("**Expression:** `d20`");
            expect(data.description).toContain("**Total:** `15`");
            expect(data.description).toContain("Dice Results:");
            expect(data.description).toContain("1d20");
            expect(data.description).toContain("[15]");
        });

        it("formats multiple dice", () => {
            const result: RollResult = {
                expression: "3d6",
                diceResults: [
                    {
                        dice: {
                            count: 3,
                            sides: 6,
                            modifiers: [],
                        },
                        operator: "+",
                        individualRolls: [
                            { value: 2 },
                            { value: 4 },
                            { value: 6 },
                        ],
                        selectedRolls: [
                            { value: 2 },
                            { value: 4 },
                            { value: 6 },
                        ],
                        total: 12,
                    },
                ],
                numberResults: [],
                total: 12,
            };

            const embed = formatRollResult(result, false);
            const data = embed.toJSON();

            expect(data.description).toContain("3d6");
            expect(data.description).toContain("[2, 4, 6]");
            expect(data.description).toContain("= **12**");
        });
    });

    describe("modifiers", () => {
        it("formats dice with numeric modifier", () => {
            const result: RollResult = {
                expression: "d20+5",
                diceResults: [
                    {
                        dice: {
                            count: 1,
                            sides: 20,
                            modifiers: [],
                        },
                        operator: "+",
                        individualRolls: [{ value: 12 }],
                        selectedRolls: [{ value: 12 }],
                        total: 12,
                    },
                ],
                numberResults: [
                    {
                        operator: "+",
                        value: 5,
                    },
                ],
                total: 17,
            };

            const embed = formatRollResult(result, false);
            const data = embed.toJSON();

            expect(data.description).toContain("Modifiers:");
            expect(data.description).toContain("+ 5");
            expect(data.description).toContain("**Total:** `17`");
        });

        it("formats negative modifiers", () => {
            const result: RollResult = {
                expression: "2d6-2",
                diceResults: [
                    {
                        dice: {
                            count: 2,
                            sides: 6,
                            modifiers: [],
                        },
                        operator: "+",
                        individualRolls: [
                            { value: 3 },
                            { value: 4 },
                        ],
                        selectedRolls: [
                            { value: 3 },
                            { value: 4 },
                        ],
                        total: 7,
                    },
                ],
                numberResults: [
                    {
                        operator: "-",
                        value: 2,
                    },
                ],
                total: 5,
            };

            const embed = formatRollResult(result, false);
            const data = embed.toJSON();

            expect(data.description).toContain("- 2");
        });
    });

    describe("selectors", () => {
        it("formats keep highest with dropped rolls", () => {
            const result: RollResult = {
                expression: "4d6kh2",
                diceResults: [
                    {
                        dice: {
                            count: 4,
                            sides: 6,
                            modifiers: [
                                { kind: "selector", selector: "kh", count: 2 },
                            ],
                        },
                        operator: "+",
                        individualRolls: [
                            { value: 1 },
                            { value: 3 },
                            { value: 5 },
                            { value: 6 },
                        ],
                        selectedRolls: [
                            { value: 6 },
                            { value: 5 },
                        ],
                        total: 11,
                    },
                ],
                numberResults: [],
                total: 11,
            };

            const embed = formatRollResult(result, false);
            const data = embed.toJSON();

            expect(data.description).toContain("4d6kh2");
            expect(data.description).toContain("[6, 5]");
            // Should show dropped rolls (strikethrough)
            expect(data.description).toMatch(/~~\[.*\]~~/);
        });

        it("formats keep lowest", () => {
            const result: RollResult = {
                expression: "3d6kl1",
                diceResults: [
                    {
                        dice: {
                            count: 3,
                            sides: 6,
                            modifiers: [
                                { kind: "selector", selector: "kl", count: 1 },
                            ],
                        },
                        operator: "+",
                        individualRolls: [
                            { value: 1 },
                            { value: 4 },
                            { value: 6 },
                        ],
                        selectedRolls: [{ value: 1 }],
                        total: 1,
                    },
                ],
                numberResults: [],
                total: 1,
            };

            const embed = formatRollResult(result, false);
            const data = embed.toJSON();

            expect(data.description).toContain("3d6kl1");
            expect(data.description).toContain("[1]");
        });
    });

    describe("explosions and rerolls", () => {
        it("marks exploded dice", () => {
            const result: RollResult = {
                expression: "d6!",
                diceResults: [
                    {
                        dice: {
                            count: 1,
                            sides: 6,
                            modifiers: [
                                { kind: "operation", operator: "!" },
                            ],
                        },
                        operator: "+",
                        individualRolls: [
                            { value: 6, isExploded: false },
                            { value: 4, isExploded: true },
                        ],
                        selectedRolls: [
                            { value: 6, isExploded: false },
                            { value: 4, isExploded: true },
                        ],
                        total: 10,
                    },
                ],
                numberResults: [],
                total: 10,
            };

            const embed = formatRollResult(result, false);
            const data = embed.toJSON();

            expect(data.description).toContain("6!");
            expect(data.description).toContain("4!");
        });

        it("marks rerolled dice", () => {
            const result: RollResult = {
                expression: "d20r",
                diceResults: [
                    {
                        dice: {
                            count: 1,
                            sides: 20,
                            modifiers: [
                                { kind: "operation", operator: "r" },
                            ],
                        },
                        operator: "+",
                        individualRolls: [{ value: 15, isRerolled: true }],
                        selectedRolls: [{ value: 15, isRerolled: true }],
                        total: 15,
                    },
                ],
                numberResults: [],
                total: 15,
            };

            const embed = formatRollResult(result, false);
            const data = embed.toJSON();

            expect(data.description).toContain("15r");
        });
    });

    describe("advantage/disadvantage", () => {
        it("formats advantage rolls", () => {
            const result: RollResult = {
                expression: "d20adv",
                diceResults: [
                    {
                        dice: {
                            count: 1,
                            sides: 20,
                            modifiers: [
                                { kind: "sugar", name: "adv" },
                            ],
                        },
                        operator: "+",
                        individualRolls: [
                            { value: 12 },
                            { value: 18 },
                        ],
                        selectedRolls: [{ value: 18 }],
                        total: 18,
                    },
                ],
                numberResults: [],
                total: 18,
            };

            const embed = formatRollResult(result, false);
            const data = embed.toJSON();

            expect(data.description).toContain("1d20adv");
            expect(data.description).toContain("[18]");
        });
    });

    describe("hidden rolls", () => {
        it("adds footer for hidden rolls", () => {
            const result: RollResult = {
                expression: "d20",
                diceResults: [
                    {
                        dice: {
                            count: 1,
                            sides: 20,
                            modifiers: [],
                        },
                        operator: "+",
                        individualRolls: [{ value: 15 }],
                        selectedRolls: [{ value: 15 }],
                        total: 15,
                    },
                ],
                numberResults: [],
                total: 15,
            };

            const embed = formatRollResult(result, true);
            const data = embed.toJSON();

            expect(data.footer?.text).toContain("hidden roll");
        });

        it("does not add footer for public rolls", () => {
            const result: RollResult = {
                expression: "d20",
                diceResults: [
                    {
                        dice: {
                            count: 1,
                            sides: 20,
                            modifiers: [],
                        },
                        operator: "+",
                        individualRolls: [{ value: 15 }],
                        selectedRolls: [{ value: 15 }],
                        total: 15,
                    },
                ],
                numberResults: [],
                total: 15,
            };

            const embed = formatRollResult(result, false);
            const data = embed.toJSON();

            expect(data.footer).toBeUndefined();
        });
    });

    describe("complex expressions", () => {
        it("formats multiple dice terms", () => {
            const result: RollResult = {
                expression: "2d6+1d4+3",
                diceResults: [
                    {
                        dice: {
                            count: 2,
                            sides: 6,
                            modifiers: [],
                        },
                        operator: "+",
                        individualRolls: [
                            { value: 3 },
                            { value: 5 },
                        ],
                        selectedRolls: [
                            { value: 3 },
                            { value: 5 },
                        ],
                        total: 8,
                    },
                    {
                        dice: {
                            count: 1,
                            sides: 4,
                            modifiers: [],
                        },
                        operator: "+",
                        individualRolls: [{ value: 2 }],
                        selectedRolls: [{ value: 2 }],
                        total: 2,
                    },
                ],
                numberResults: [
                    {
                        operator: "+",
                        value: 3,
                    },
                ],
                total: 13,
            };

            const embed = formatRollResult(result, false);
            const data = embed.toJSON();

            expect(data.description).toContain("2d6");
            expect(data.description).toContain("1d4");
            expect(data.description).toContain("**Total:** `13`");
        });
    });
});

describe("formatRollError", () => {
    it("formats error message", () => {
        const error = "Invalid dice expression";
        const embed = formatRollError(error);
        const data = embed.toJSON();

        expect(data.title).toBe("❌ Roll Error");
        expect(data.description).toBe(error);
        expect(data.color).toBe(0xef4444);
    });
});
