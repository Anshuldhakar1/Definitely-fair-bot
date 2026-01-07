import { parseArg } from "../src/commands/roll/parseArg";

// describe("parseArg", () => {

//     it("Should allow for correct parsing of arguments", () => {

//         expect( parseArg("d4+3") ).toEqual(true);
//         expect( parseArg("d20+2adv") ).toEqual(true);
//         expect( parseArg("d8+d2dis") ).toEqual(true);
//         expect( parseArg("2d20dl1") ).toEqual(true);
//         expect( parseArg("4d6!kh2") ).toEqual(true);
//         expect( parseArg("3") ).toEqual(true);

//     });

// });

describe("parseArg", () => {

    it("parses simple dice + number", () => {
        const ast = parseArg("d4+3");

        expect(ast.terms).toHaveLength(2);

        expect(ast.terms[0]).toMatchObject({
            kind: "dice",
            operator: "+",
            dice: {
                count: 1,
                sides: 4,
            },
        });

        expect(ast.terms[1]).toMatchObject({
            kind: "number",
            operator: "+",
            value: 3,   
        });
    });

    it("parses dice with sugar modifiers", () => {
        const ast = parseArg("d20adv+2");

        expect(ast.terms[0]?.kind).toBe("dice");
        expect(ast.terms[1]?.kind).toBe("number");

        const dice = ast.terms[0] as any;
        expect(dice.dice.modifiers).toContainEqual({
            kind: "sugar",
            name: "adv",
        });
    });

    it("parses disadvantage sugar", () => {
        const ast = parseArg("d8+d2dis");

        const dice = ast.terms[1] as any;
            expect(dice.dice.modifiers).toContainEqual({
            kind: "sugar",
            name: "dis",
        });
    });

    it("parses selector modifiers", () => {
        const ast = parseArg("2d20dl1");

        const dice = ast.terms[0] as any;
        expect(dice.dice.modifiers).toContainEqual({
            kind: "selector",
            selector: "dl",
            count: 1,
        });
    });

    it("parses explosion and selection together", () => {
        const ast = parseArg("4d6!kh2");

        const dice = ast.terms[0] as any;

        expect(dice.dice.modifiers).toEqual( 
            expect.arrayContaining([
                { kind: "operation", operator: "!" },
                { kind: "selector", selector: "kh", count: 2 },
            ])
        );
    });

    it("parses standalone number", () => {
        const ast = parseArg("3");

        expect(ast.terms).toHaveLength(1);
        expect(ast.terms[0]).toMatchObject({
            kind: "number", 
            operator: "+",
            value: 3,
        });
    });

});
