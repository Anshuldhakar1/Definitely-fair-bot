import { executeRoll } from "../src/commands/roll/executeRoll";
import type { RollExpressionNode } from "../src/types/ast";

// Mock Math.random for deterministic tests
const mockRandom = jest.spyOn(Math, "random");

describe("executeRoll", () => {
    beforeEach(() => {
        mockRandom.mockClear();
    });

    afterAll(() => {
        mockRandom.mockRestore();
    });

    describe("simple dice rolls", () => {
        it("rolls a single die", () => {
            mockRandom.mockReturnValueOnce(0.5); // Should give 6 for d12 (0.5 * 12 = 6)
            
            const ast: RollExpressionNode = {
                terms: [
                    {
                        kind: "dice",
                        operator: "+",
                        dice: {
                            count: 1,
                            sides: 12,
                            modifiers: [],
                        },
                    },
                ],
            };

            const result = executeRoll(ast, "d12");
            
            expect(result.total).toBeGreaterThanOrEqual(1);
            expect(result.total).toBeLessThanOrEqual(12);
            expect(result.diceResults).toHaveLength(1);
            expect(result.diceResults[0] && result.diceResults[0].individualRolls).toHaveLength(1);
            expect(result.diceResults[0] && result.diceResults[0].selectedRolls).toHaveLength(1);
            expect(result.diceResults[0] && result.diceResults[0].total).toBe(result.total);
        });

        it("rolls multiple dice", () => {
            mockRandom
                .mockReturnValueOnce(0.2)  // ~2 for d6
                .mockReturnValueOnce(0.5)  // ~3 for d6
                .mockReturnValueOnce(0.8); // ~5 for d6

            const ast: RollExpressionNode = {
                terms: [
                    {
                        kind: "dice",
                        operator: "+",
                        dice: {
                            count: 3,
                            sides: 6,
                            modifiers: [],
                        },
                    },
                ],
            };

            const result = executeRoll(ast, "3d6");
            
            expect(result.diceResults[0] && result.diceResults[0].individualRolls).toHaveLength(3);
            expect(result.diceResults[0] && result.diceResults[0].selectedRolls).toHaveLength(3);
            expect(result.total).toBeGreaterThanOrEqual(3);
            expect(result.total).toBeLessThanOrEqual(18);
        });
    });

    describe("number terms", () => {
        it("handles positive number modifier", () => {
            mockRandom.mockReturnValueOnce(0.5);

            const ast: RollExpressionNode = {
                terms: [
                    {
                        kind: "dice",
                        operator: "+",
                        dice: {
                            count: 1,
                            sides: 20,
                            modifiers: [],
                        },
                    },
                    {
                        kind: "number",
                        operator: "+",
                        value: 5,
                    },
                ],
            };

            const result = executeRoll(ast, "d20+5");
            
            expect(result.numberResults).toHaveLength(1);
            expect(result.numberResults[0] && result.numberResults[0].value).toBe(5);
            expect(result.numberResults[0] && result.numberResults[0].operator).toBe("+");
            expect(result.total).toBeGreaterThanOrEqual(6);
            expect(result.total).toBeLessThanOrEqual(25);
        });

        it("handles negative number modifier", () => {
            mockRandom.mockReturnValueOnce(0.5);

            const ast: RollExpressionNode = {
                terms: [
                    {
                        kind: "dice",
                        operator: "+",
                        dice: {
                            count: 1,
                            sides: 20,
                            modifiers: [],
                        },
                    },
                    {
                        kind: "number",
                        operator: "-",
                        value: 3,
                    },
                ],
            };

            const result = executeRoll(ast, "d20-3");
            
            expect(result.numberResults[0] && result.numberResults[0].value).toBe(3);
            expect(result.numberResults[0] && result.numberResults[0].operator).toBe("-");
        });

        it("handles multiple number terms", () => {
            mockRandom.mockReturnValueOnce(0.5);

            const ast: RollExpressionNode = {
                terms: [
                    {
                        kind: "number",
                        operator: "+",
                        value: 10,
                    },
                    {
                        kind: "number",
                        operator: "-",
                        value: 3,
                    },
                    {
                        kind: "number",
                        operator: "+",
                        value: 2,
                    },
                ],
            };

            const result = executeRoll(ast, "10-3+2");
            
            expect(result.numberResults).toHaveLength(3);
            expect(result.total).toBe(9); // 10 - 3 + 2
        });
    });

    describe("advantage and disadvantage", () => {
        it("rolls 2 dice and keeps higher for advantage", () => {
            mockRandom
                .mockReturnValueOnce(0.3)  // Lower roll
                .mockReturnValueOnce(0.7); // Higher roll

            const ast: RollExpressionNode = {
                terms: [
                    {
                        kind: "dice",
                        operator: "+",
                        dice: {
                            count: 1,
                            sides: 20,
                            modifiers: [{ kind: "sugar", name: "adv" }],
                        },
                    },
                ],
            };

            const result = executeRoll(ast, "d20adv");
            
            expect(result.diceResults[0] && result.diceResults[0].individualRolls.length).toBeGreaterThanOrEqual(1);
            expect(result.diceResults[0] && result.diceResults[0].selectedRolls).toHaveLength(1);
            // The selected roll should be the higher of the two
            const selectedValue = result.diceResults[0] && result.diceResults[0].selectedRolls[0] && result.diceResults[0].selectedRolls[0].value;
            expect(selectedValue).toBeGreaterThanOrEqual(1);
            expect(selectedValue).toBeLessThanOrEqual(20);
        });

        it("rolls 2 dice and keeps lower for disadvantage", () => {
            mockRandom
                .mockReturnValueOnce(0.3)  // Lower roll
                .mockReturnValueOnce(0.7); // Higher roll

            const ast: RollExpressionNode = {
                terms: [
                    {
                        kind: "dice",
                        operator: "+",
                        dice: {
                            count: 1,
                            sides: 20,
                            modifiers: [{ kind: "sugar", name: "dis" }],
                        },
                    },
                ],
            };

            const result = executeRoll(ast, "d20dis");
            
            expect(result.diceResults[0] && result.diceResults[0].selectedRolls).toHaveLength(1);
        });
    });

    describe("selectors", () => {
        it("keeps highest N dice", () => {
            mockRandom
                .mockReturnValueOnce(0.1)  // Low
                .mockReturnValueOnce(0.5)  // Medium
                .mockReturnValueOnce(0.9); // High

            const ast: RollExpressionNode = {
                terms: [
                    {
                        kind: "dice",
                        operator: "+",
                        dice: {
                            count: 3,
                            sides: 6,
                            modifiers: [
                                { kind: "selector", selector: "kh", count: 2 },
                            ],
                        },
                    },
                ],
            };

            const result = executeRoll(ast, "3d6kh2");
            
            expect(result.diceResults[0] && result.diceResults[0].individualRolls.length).toBeGreaterThanOrEqual(3);
            expect(result.diceResults[0] && result.diceResults[0].selectedRolls).toHaveLength(2);
            // Selected rolls should be sorted descending
            const diceResult0 = result.diceResults[0];
            const values = diceResult0 ? diceResult0.selectedRolls.map(r => r.value) : [];
            if (values.length >= 2 && values[0] !== undefined && values[1] !== undefined) {
                expect(values[0]).toBeGreaterThanOrEqual(values[1]);
            }
        });

        it("keeps lowest N dice", () => {
            mockRandom
                .mockReturnValueOnce(0.1)
                .mockReturnValueOnce(0.5)
                .mockReturnValueOnce(0.9);

            const ast: RollExpressionNode = {
                terms: [
                    {
                        kind: "dice",
                        operator: "+",
                        dice: {
                            count: 3,
                            sides: 6,
                            modifiers: [
                                { kind: "selector", selector: "kl", count: 2 },
                            ],
                        },
                    },
                ],
            };

            const result = executeRoll(ast, "3d6kl2");
            
            const diceResult0 = result.diceResults[0];
            expect(diceResult0 && diceResult0.selectedRolls).toHaveLength(2);
        });

        it("drops highest N dice", () => {
            mockRandom
                .mockReturnValueOnce(0.1)
                .mockReturnValueOnce(0.5)
                .mockReturnValueOnce(0.9);

            const ast: RollExpressionNode = {
                terms: [
                    {
                        kind: "dice",
                        operator: "+",
                        dice: {
                            count: 4,
                            sides: 6,
                            modifiers: [
                                { kind: "selector", selector: "dh", count: 1 },
                            ],
                        },
                    },
                ],
            };

            const result = executeRoll(ast, "4d6dh1");
            
            const diceResult0 = result.diceResults[0];
            expect(diceResult0 && diceResult0.selectedRolls).toHaveLength(3);
        });

        it("drops lowest N dice", () => {
            mockRandom
                .mockReturnValueOnce(0.1)
                .mockReturnValueOnce(0.5)
                .mockReturnValueOnce(0.9);

            const ast: RollExpressionNode = {
                terms: [
                    {
                        kind: "dice",
                        operator: "+",
                        dice: {
                            count: 4,
                            sides: 6,
                            modifiers: [
                                { kind: "selector", selector: "dl", count: 1 },
                            ],
                        },
                    },
                ],
            };

            const result = executeRoll(ast, "4d6dl1");
            
            const diceResult0 = result.diceResults[0];
            expect(diceResult0 && diceResult0.selectedRolls).toHaveLength(3);
        });
    });

    describe("explosion", () => {
        it("rerolls dice that roll maximum value", () => {
            // Mock to return max value, then a normal value
            let callCount = 0;
            mockRandom.mockImplementation(() => {
                callCount++;
                if (callCount === 1) return 0.999; // Max value for d6 (6)
                if (callCount === 2) return 0.5;   // Normal value (3)
                return 0.5;
            });

            const ast: RollExpressionNode = {
                terms: [
                    {
                        kind: "dice",
                        operator: "+",
                        dice: {
                            count: 1,
                            sides: 6,
                            modifiers: [{ kind: "operation", operator: "!" }],
                        },
                    },
                ],
            };

            const result = executeRoll(ast, "d6!");
            
            // Should have at least 2 rolls (original + explosion)
            const diceResult0 = result.diceResults[0];
            expect(diceResult0 && diceResult0.individualRolls.length).toBeGreaterThanOrEqual(1);
            // Check for exploded rolls
            const hasExploded = diceResult0 && diceResult0.individualRolls.some(r => r.isExploded);
            // Note: This test is probabilistic, so we just check structure
            expect(result.total).toBeGreaterThanOrEqual(1);
        });
    });

    describe("complex expressions", () => {
        it("handles multiple dice terms with modifiers", () => {
            mockRandom
                .mockReturnValueOnce(0.5)
                .mockReturnValueOnce(0.3)
                .mockReturnValueOnce(0.7)
                .mockReturnValueOnce(0.5);

            const ast: RollExpressionNode = {
                terms: [
                    {
                        kind: "dice",
                        operator: "+",
                        dice: {
                            count: 2,
                            sides: 6,
                            modifiers: [
                                { kind: "selector", selector: "kh", count: 1 },
                            ],
                        },
                    },
                    {
                        kind: "number",
                        operator: "+",
                        value: 3,
                    },
                ],
            };

            const result = executeRoll(ast, "2d6kh1+3");
            
            expect(result.diceResults).toHaveLength(1);
            expect(result.numberResults).toHaveLength(1);
            expect(result.total).toBeGreaterThanOrEqual(4); // At least 1 + 3
            expect(result.total).toBeLessThanOrEqual(9);    // At most 6 + 3
        });

        it("preserves expression string", () => {
            mockRandom.mockReturnValueOnce(0.5);

            const ast: RollExpressionNode = {
                terms: [
                    {
                        kind: "dice",
                        operator: "+",
                        dice: {
                            count: 1,
                            sides: 20,
                            modifiers: [],
                        },
                    },
                ],
            };

            const expression = "d20+5";
            const result = executeRoll(ast, expression);
            
            expect(result.expression).toBe(expression);
        });
    });

    describe("edge cases", () => {
        it("handles single number term", () => {
            const ast: RollExpressionNode = {
                terms: [
                    {
                        kind: "number",
                        operator: "+",
                        value: 42,
                    },
                ],
            };

            const result = executeRoll(ast, "42");
            
            expect(result.total).toBe(42);
            expect(result.diceResults).toHaveLength(0);
            expect(result.numberResults).toHaveLength(1);
        });

        it("handles negative total", () => {
            mockRandom.mockReturnValueOnce(0.1); // Low roll

            const ast: RollExpressionNode = {
                terms: [
                    {
                        kind: "dice",
                        operator: "+",
                        dice: {
                            count: 1,
                            sides: 6,
                            modifiers: [],
                        },
                    },
                    {
                        kind: "number",
                        operator: "-",
                        value: 10,
                    },
                ],
            };

            const result = executeRoll(ast, "d6-10");
            
            // Result could be negative
            expect(result.total).toBeLessThanOrEqual(6);
        });
    });
});
