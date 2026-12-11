import { describe, expect, it } from "vitest";
import * as core from "../src";

describe("regressions", () => {
	it("evaluates exponent thresholds in bulk rolls", () => {
		const result = core.roll("3#1d1>=2**2");
		expect(result?.compare?.value).toBe(4);
		expect(result?.total).toBe(0);
	});

	it("keeps rerolling a comparison whose right side is rolled", () => {
		for (let i = 0; i < 20; i++) {
			const result = core.roll("1d1>=1d2", undefined, true);
			expect(result?.compare?.value).toBe(1);
		}
	});

	it("keeps the value of a negative stat in the replay notation", () => {
		const variables = core.createStatVariables({ neg: -2 });
		const result = core.roll(
			"1d1+$neg**2",
			undefined,
			false,
			undefined,
			undefined,
			variables
		);
		expect(result?.total).toBe(5);
		expect(result?.dice).toBe("1d1+(-2)**2");
		expect(core.roll(result!.dice)?.total).toBe(5);
		expect(core.inlineStatVariables("1d20+$neg", variables)).toBe("1d20+-2");
		expect(core.inlineStatVariables("1d20-$neg", variables)).toBe("1d20-(-2)");
	});

	it("evaluates criticals inside formula blocks", () => {
		expect(core.replaceFormulaInDice("1d100<={{90>=85?69{cs:<=10}:90}}")).toBe(
			"1d100<=69{cs:<=10}"
		);
		expect(core.roll("1d100<={{90>=85?69{cs:<=10}:90}}")?.compare?.value).toBe(69);
	});

	it("rejects stats sharing a variable key", () => {
		expect(() => core.createStatVariables({ "A.B": 2, A_B: 5 })).toThrow(
			core.DiceTypeError
		);
		expect(core.duplicateStatKeys(["A.B", "A_B", "C"])).toEqual([["A.B", "A_B"]]);
	});

	it("inlines variables in library compare points", () => {
		const variables = core.createStatVariables({ force: 3 });
		expect(core.bindStatVariables("4d6cs>$force", variables)).toBe("4d6cs>3");
		expect(core.bindStatVariables("4d6r<$force", variables)).toBe("4d6r<3");
		expect(core.bindStatVariables("4d6!>=$force", variables)).toBe("4d6!>=3");
		const rolled = core.roll(
			"4d6cs>$force",
			undefined,
			false,
			undefined,
			undefined,
			variables
		);
		expect(rolled).toBeDefined();
	});
});
