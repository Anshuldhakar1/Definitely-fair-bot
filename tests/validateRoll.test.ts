import { validateRoll } from "../src/commands/roll/validateRoll";
import { RollError } from "../src/errors/RollError";
import type { RollExpressionNode } from "../src/types/ast";

describe("validateRoll", () => {
    describe("empty expressions", () => {
        it("throws error for empty terms", () => {
            const ast: RollExpressionNode = { terms: [] };
            expect(() => validateRoll(ast)).toThrow(RollError);
            try {
                validateRoll(ast);
                expect(true).toBe(false); // Should not reach here
            } catch (error) {
                expect(error).toBeInstanceOf(RollError);
                expect((error as RollError).variable).toContain("Roll expression must contain at least one term");
            }
        });

        it("throws error for null terms", () => {
            const ast = { terms: null as any };
            expect(() => validateRoll(ast)).toThrow();
        });
    });

    describe("term limits", () => {
        it("throws error for too many terms", () => {
            const terms = Array(51).fill({
                kind: "number",
                operator: "+" as const,
                value: 1,
            });
            const ast: RollExpressionNode = { terms };
            expect(() => validateRoll(ast)).toThrow(RollError);
            try {
                validateRoll(ast);
                expect(true).toBe(false); // Should not reach here
            } catch (error) {
                expect(error).toBeInstanceOf(RollError);
                expect((error as RollError).variable).toContain("Too many terms");
            }
        });

        it("allows maximum number of terms", () => {
            const terms = Array(50).fill({
                kind: "number",
                operator: "+" as const,
                value: 1,
            });
            const ast: RollExpressionNode = { terms };
            expect(() => validateRoll(ast)).not.toThrow();
        });
    });

    describe("dice count validation", () => {
        it("throws error for zero dice count", () => {
            const ast: RollExpressionNode = {
                terms: [
                    {
                        kind: "dice",
                        operator: "+",
                        dice: {
                            count: 0,
                            sides: 6,
                            modifiers: [],
                        },
                    },
                ],
            };
            expect(() => validateRoll(ast)).toThrow(RollError);
            try {
                validateRoll(ast);
                expect(true).toBe(false); // Should not reach here
            } catch (error) {
                expect(error).toBeInstanceOf(RollError);
                expect((error as RollError).variable).toContain("Dice count must be at least 1");
            }
        });

        it("throws error for negative dice count", () => {
            const ast: RollExpressionNode = {
                terms: [
                    {
                        kind: "dice",
                        operator: "+",
                        dice: {
                            count: -1,
                            sides: 6,
                            modifiers: [],
                        },
                    },
                ],
            };
            expect(() => validateRoll(ast)).toThrow(RollError);
        });

        it("throws error for dice count exceeding maximum", () => {
            const ast: RollExpressionNode = {
                terms: [
                    {
                        kind: "dice",
                        operator: "+",
                        dice: {
                            count: 101,
                            sides: 6,
                            modifiers: [],
                        },
                    },
                ],
            };
            expect(() => validateRoll(ast)).toThrow(RollError);
            try {
                validateRoll(ast);
                expect(true).toBe(false); // Should not reach here
            } catch (error) {
                expect(error).toBeInstanceOf(RollError);
                expect((error as RollError).variable).toContain("exceeds maximum of 100");
            }
        });

        it("allows maximum dice count", () => {
            const ast: RollExpressionNode = {
                terms: [
                    {
                        kind: "dice",
                        operator: "+",
                        dice: {
                            count: 100,
                            sides: 6,
                            modifiers: [],
                        },
                    },
                ],
            };
            expect(() => validateRoll(ast)).not.toThrow();
        });
    });

    describe("dice sides validation", () => {
        it("throws error for dice with 1 side", () => {
            const ast: RollExpressionNode = {
                terms: [
                    {
                        kind: "dice",
                        operator: "+",
                        dice: {
                            count: 1,
                            sides: 1,
                            modifiers: [],
                        },
                    },
                ],
            };
            expect(() => validateRoll(ast)).toThrow(RollError);
            try {
                validateRoll(ast);
                expect(true).toBe(false); // Should not reach here
            } catch (error) {
                expect(error).toBeInstanceOf(RollError);
                expect((error as RollError).variable).toContain("Dice must have at least 2 sides");
            }
        });

        it("throws error for dice sides exceeding maximum", () => {
            const ast: RollExpressionNode = {
                terms: [
                    {
                        kind: "dice",
                        operator: "+",
                        dice: {
                            count: 1,
                            sides: 1001,
                            modifiers: [],
                        },
                    },
                ],
            };
            expect(() => validateRoll(ast)).toThrow(RollError);
            try {
                validateRoll(ast);
                expect(true).toBe(false); // Should not reach here
            } catch (error) {
                expect(error).toBeInstanceOf(RollError);
                expect((error as RollError).variable).toContain("exceeds maximum of 1000");
            }
        });

        it("allows maximum dice sides", () => {
            const ast: RollExpressionNode = {
                terms: [
                    {
                        kind: "dice",
                        operator: "+",
                        dice: {
                            count: 1,
                            sides: 1000,
                            modifiers: [],
                        },
                    },
                ],
            };
            expect(() => validateRoll(ast)).not.toThrow();
        });
    });

    describe("modifier validation", () => {
        it("throws error for conflicting adv and dis", () => {
            const ast: RollExpressionNode = {
                terms: [
                    {
                        kind: "dice",
                        operator: "+",
                        dice: {
                            count: 1,
                            sides: 20,
                            modifiers: [
                                { kind: "sugar", name: "adv" },
                                { kind: "sugar", name: "dis" },
                            ],
                        },
                    },
                ],
            };
            expect(() => validateRoll(ast)).toThrow(RollError);
            try {
                validateRoll(ast);
                expect(true).toBe(false); // Should not reach here
            } catch (error) {
                expect(error).toBeInstanceOf(RollError);
                expect((error as RollError).variable).toContain("Cannot use both advantage");
            }
        });

        it("throws error for selector count exceeding dice count", () => {
            const ast: RollExpressionNode = {
                terms: [
                    {
                        kind: "dice",
                        operator: "+",
                        dice: {
                            count: 2,
                            sides: 6,
                            modifiers: [
                                { kind: "selector", selector: "kh", count: 3 },
                            ],
                        },
                    },
                ],
            };
            expect(() => validateRoll(ast)).toThrow(RollError);
            try {
                validateRoll(ast);
                expect(true).toBe(false); // Should not reach here
            } catch (error) {
                expect(error).toBeInstanceOf(RollError);
                expect((error as RollError).variable).toContain("cannot exceed dice count");
            }
        });

        it("throws error for zero selector count", () => {
            const ast: RollExpressionNode = {
                terms: [
                    {
                        kind: "dice",
                        operator: "+",
                        dice: {
                            count: 2,
                            sides: 6,
                            modifiers: [
                                { kind: "selector", selector: "kh", count: 0 },
                            ],
                        },
                    },
                ],
            };
            expect(() => validateRoll(ast)).toThrow(RollError);
            try {
                validateRoll(ast);
                expect(true).toBe(false); // Should not reach here
            } catch (error) {
                expect(error).toBeInstanceOf(RollError);
                expect((error as RollError).variable).toContain("Selector count must be at least 1");
            }
        });

        it("allows valid selector count", () => {
            const ast: RollExpressionNode = {
                terms: [
                    {
                        kind: "dice",
                        operator: "+",
                        dice: {
                            count: 4,
                            sides: 6,
                            modifiers: [
                                { kind: "selector", selector: "kh", count: 2 },
                            ],
                        },
                    },
                ],
            };
            expect(() => validateRoll(ast)).not.toThrow();
        });
    });

    describe("advantage/disadvantage validation", () => {
        it("throws error for adv on non-d20", () => {
            const ast: RollExpressionNode = {
                terms: [
                    {
                        kind: "dice",
                        operator: "+",
                        dice: {
                            count: 1,
                            sides: 6,
                            modifiers: [{ kind: "sugar", name: "adv" }],
                        },
                    },
                ],
            };
            expect(() => validateRoll(ast)).toThrow(RollError);
            try {
                validateRoll(ast);
                expect(true).toBe(false); // Should not reach here
            } catch (error) {
                expect(error).toBeInstanceOf(RollError);
                expect((error as RollError).variable).toContain("Advantage and disadvantage can only be used with d20");
            }
        });

        it("throws error for dis on non-d20", () => {
            const ast: RollExpressionNode = {
                terms: [
                    {
                        kind: "dice",
                        operator: "+",
                        dice: {
                            count: 1,
                            sides: 12,
                            modifiers: [{ kind: "sugar", name: "dis" }],
                        },
                    },
                ],
            };
            expect(() => validateRoll(ast)).toThrow(RollError);
        });

        it("throws error for adv with more than 2 dice", () => {
            const ast: RollExpressionNode = {
                terms: [
                    {
                        kind: "dice",
                        operator: "+",
                        dice: {
                            count: 3,
                            sides: 20,
                            modifiers: [{ kind: "sugar", name: "adv" }],
                        },
                    },
                ],
            };
            expect(() => validateRoll(ast)).toThrow(RollError);
            try {
                validateRoll(ast);
                expect(true).toBe(false); // Should not reach here
            } catch (error) {
                expect(error).toBeInstanceOf(RollError);
                expect((error as RollError).variable).toContain("Advantage and disadvantage can only be used with 1 or 2 dice");
            }
        });

        it("allows adv with 1 d20", () => {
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
            expect(() => validateRoll(ast)).not.toThrow();
        });

        it("allows adv with 2 d20", () => {
            const ast: RollExpressionNode = {
                terms: [
                    {
                        kind: "dice",
                        operator: "+",
                        dice: {
                            count: 2,
                            sides: 20,
                            modifiers: [{ kind: "sugar", name: "adv" }],
                        },
                    },
                ],
            };
            expect(() => validateRoll(ast)).not.toThrow();
        });
    });

    describe("valid expressions", () => {
        it("validates simple number term", () => {
            const ast: RollExpressionNode = {
                terms: [
                    {
                        kind: "number",
                        operator: "+",
                        value: 5,
                    },
                ],
            };
            expect(() => validateRoll(ast)).not.toThrow();
        });

        it("validates simple dice term", () => {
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
            expect(() => validateRoll(ast)).not.toThrow();
        });

        it("validates complex expression", () => {
            const ast: RollExpressionNode = {
                terms: [
                    {
                        kind: "dice",
                        operator: "+",
                        dice: {
                            count: 4,
                            sides: 6,
                            modifiers: [
                                { kind: "operation", operator: "!" },
                                { kind: "selector", selector: "kh", count: 2 },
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
            expect(() => validateRoll(ast)).not.toThrow();
        });
    });
});
