import { parseArg } from "../src/commands/roll/parseArg";
import { validateRoll } from "../src/commands/roll/validateRoll";
import { executeRoll } from "../src/commands/roll/executeRoll";
import { formatRollResult } from "../src/commands/roll/formatResult";
import { RollError } from "../src/errors/RollError";

// Mock Math.random for deterministic tests
const mockRandom = jest.spyOn(Math, "random");

describe("Roll Pipeline Integration", () => {
    beforeEach(() => {
        mockRandom.mockClear();
    });

    afterAll(() => {
        mockRandom.mockRestore();
    });

    describe("full pipeline - simple rolls", () => {
        it("processes simple d20 roll", () => {
            mockRandom.mockReturnValueOnce(0.5);

            const expression = "d20";
            
            // Parse
            const ast = parseArg(expression);
            expect(ast.terms).toHaveLength(1);
            
            // Validate
            expect(() => validateRoll(ast)).not.toThrow();
            
            // Execute
            const result = executeRoll(ast, expression);
            expect(result.total).toBeGreaterThanOrEqual(1);
            expect(result.total).toBeLessThanOrEqual(20);
            expect(result.expression).toBe(expression);
            
            // Format
            const embed = formatRollResult(result, false);
            const data = embed.toJSON();
            expect(data.title).toBe("🎲 Dice Roll");
            expect(data.description).toContain(expression);
        });

        it("processes dice with modifier", () => {
            mockRandom.mockReturnValueOnce(0.5);

            const expression = "d20+5";
            
            const ast = parseArg(expression);
            validateRoll(ast);
            const result = executeRoll(ast, expression);
            
            expect(result.total).toBeGreaterThanOrEqual(6);
            expect(result.total).toBeLessThanOrEqual(25);
            expect(result.numberResults).toHaveLength(1);
            expect(result.numberResults[0] && result.numberResults[0].value).toBe(5);
            
            const embed = formatRollResult(result, false);
            const data = embed.toJSON();
            expect(data.description).toContain("+ 5");
        });

        it("processes multiple dice", () => {
            mockRandom
                .mockReturnValueOnce(0.3)
                .mockReturnValueOnce(0.5)
                .mockReturnValueOnce(0.7);

            const expression = "3d6";
            
            const ast = parseArg(expression);
            validateRoll(ast);
            const result = executeRoll(ast, expression);
            
            expect(result.diceResults[0] && result.diceResults[0].individualRolls).toHaveLength(3);
            expect(result.total).toBeGreaterThanOrEqual(3);
            expect(result.total).toBeLessThanOrEqual(18);
        });
    });

    describe("full pipeline - advantage/disadvantage", () => {
        it("processes advantage roll", () => {
            mockRandom
                .mockReturnValueOnce(0.3)  // Lower
                .mockReturnValueOnce(0.7); // Higher

            const expression = "d20adv";
            
            const ast = parseArg(expression);
            validateRoll(ast);
            const result = executeRoll(ast, expression);
            
            expect(result.diceResults[0] && result.diceResults[0].selectedRolls).toHaveLength(1);
            expect(result.total).toBeGreaterThanOrEqual(1);
            expect(result.total).toBeLessThanOrEqual(20);
            
            const embed = formatRollResult(result, false);
            const data = embed.toJSON();
            expect(data.description).toContain("adv");
        });

        it("processes disadvantage roll", () => {
            mockRandom
                .mockReturnValueOnce(0.3)
                .mockReturnValueOnce(0.7);

            const expression = "d20dis";
            
            const ast = parseArg(expression);
            validateRoll(ast);
            const result = executeRoll(ast, expression);
            
            expect(result.diceResults[0] && result.diceResults[0].selectedRolls).toHaveLength(1);
        });
    });

    describe("full pipeline - selectors", () => {
        it("processes keep highest", () => {
            mockRandom
                .mockReturnValueOnce(0.1)
                .mockReturnValueOnce(0.5)
                .mockReturnValueOnce(0.9)
                .mockReturnValueOnce(0.3);

            const expression = "4d6kh2";
            
            const ast = parseArg(expression);
            validateRoll(ast);
            const result = executeRoll(ast, expression);
            
            expect(result.diceResults[0] && result.diceResults[0].selectedRolls).toHaveLength(2);
            expect(result.total).toBeGreaterThanOrEqual(2);
            expect(result.total).toBeLessThanOrEqual(12);
            
            const embed = formatRollResult(result, false);
            const data = embed.toJSON();
            expect(data.description).toContain("4d6kh2");
        });

        it("processes drop lowest", () => {
            mockRandom
                .mockReturnValueOnce(0.1)
                .mockReturnValueOnce(0.5)
                .mockReturnValueOnce(0.7);

            const expression = "3d6dl1";
            
            const ast = parseArg(expression);
            validateRoll(ast);
            const result = executeRoll(ast, expression);
            
            expect(result.diceResults[0] && result.diceResults[0].selectedRolls).toHaveLength(2);
        });
    });

    describe("full pipeline - explosions", () => {
        it("processes exploding dice", () => {
            let callCount = 0;
            mockRandom.mockImplementation(() => {
                callCount++;
                if (callCount === 1) return 0.999; // Max value
                return 0.5; // Normal value
            });

            const expression = "d6!";
            
            const ast = parseArg(expression);
            validateRoll(ast);
            const result = executeRoll(ast, expression);
            
            // Should have at least the original roll
            expect(result.diceResults[0] && result.diceResults[0].individualRolls.length).toBeGreaterThanOrEqual(1);
            
            const embed = formatRollResult(result, false);
            const data = embed.toJSON();
            expect(data.description).toContain("d6!");
        });
    });

    describe("full pipeline - complex expressions", () => {
        it("processes complex roll with multiple modifiers", () => {
            mockRandom
                .mockReturnValueOnce(0.1)
                .mockReturnValueOnce(0.5)
                .mockReturnValueOnce(0.7)
                .mockReturnValueOnce(0.9);

            const expression = "4d6!kh2+3";
            
            const ast = parseArg(expression);
            validateRoll(ast);
            const result = executeRoll(ast, expression);
            
            expect(result.diceResults).toHaveLength(1);
            expect(result.numberResults).toHaveLength(1);
            expect(result.numberResults[0] && result.numberResults[0].value).toBe(3);
            
            const embed = formatRollResult(result, false);
            const data = embed.toJSON();
            expect(data.description).toContain("4d6!kh2");
            expect(data.description).toContain("+ 3");
        });

        it("processes multiple dice terms", () => {
            mockRandom
                .mockReturnValueOnce(0.5)
                .mockReturnValueOnce(0.3)
                .mockReturnValueOnce(0.7);

            const expression = "2d6+1d4";
            
            const ast = parseArg(expression);
            validateRoll(ast);
            const result = executeRoll(ast, expression);
            
            expect(result.diceResults).toHaveLength(2);
            expect(result.total).toBeGreaterThanOrEqual(3);
            expect(result.total).toBeLessThanOrEqual(16);
        });
    });

    describe("full pipeline - error handling", () => {
        it("throws error for invalid expression in parse", () => {
            expect(() => parseArg("invalid")).toThrow(RollError);
        });

        it("throws error for invalid dice count in validate", () => {
            const ast = parseArg("101d6");
            expect(() => validateRoll(ast)).toThrow(RollError);
        });

        it("throws error for conflicting modifiers in validate", () => {
            const ast = parseArg("d20advdis");
            expect(() => validateRoll(ast)).toThrow(RollError);
        });

        it("throws error for invalid selector count in validate", () => {
            const ast = parseArg("2d6kh3");
            expect(() => validateRoll(ast)).toThrow(RollError);
        });
    });

    describe("full pipeline - edge cases", () => {
        it("processes standalone number", () => {
            const expression = "42";
            
            const ast = parseArg(expression);
            validateRoll(ast);
            const result = executeRoll(ast, expression);
            
            expect(result.total).toBe(42);
            expect(result.diceResults).toHaveLength(0);
            expect(result.numberResults).toHaveLength(1);
        });

        it("processes negative modifier", () => {
            mockRandom.mockReturnValueOnce(0.5);

            const expression = "d20-5";
            
            const ast = parseArg(expression);
            validateRoll(ast);
            const result = executeRoll(ast, expression);
            
            expect(result.numberResults[0] && result.numberResults[0].operator).toBe("-");
            expect(result.numberResults[0] && result.numberResults[0].value).toBe(5);
        });

        it("processes multiple number terms", () => {
            const expression = "10+5-3";
            
            const ast = parseArg(expression);
            validateRoll(ast);
            const result = executeRoll(ast, expression);
            
            expect(result.total).toBe(12);
            expect(result.numberResults).toHaveLength(3);
        });
    });

    describe("full pipeline - hidden rolls", () => {
        it("formats hidden roll correctly", () => {
            mockRandom.mockReturnValueOnce(0.5);

            const expression = "d20";
            
            const ast = parseArg(expression);
            validateRoll(ast);
            const result = executeRoll(ast, expression);
            const embed = formatRollResult(result, true);
            const data = embed.toJSON();
            
            expect(data.footer?.text).toContain("hidden roll");
        });
    });
});
