import { Parser, Roll } from "@dice-roller/rpg-dice-roller";
import { describe, expect, it } from "vitest";
import * as core from "../src";
import { comparedSign } from "../src/dice/discord_presenter";
import { countExplodingSuccesses } from "../src/dice/exploding";
import { handlePitySystem } from "../src/dice/pity";
import { hasIntegerOutcomes } from "../src/dice/roller";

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

describe("second review", () => {
	it("shows the left side of an unspaced comparison", () => {
		const text = core.createRoller().roll("1d6+1>=2").present();
		expect(text.startsWith("1d6+1:")).toBe(true);
	});

	it("includes equality in failed strict comparisons", () => {
		expect(comparedSign({ sign: "<", value: 1 }, 1)).toBe("⩾");
		expect(comparedSign({ sign: ">", value: 1 }, 1)).toBe("⩽");
	});

	it("checks only own variable entries", () => {
		expect(() =>
			core.verifyStatMatcherPattern("1d20+$constructor", undefined, { force: 3 })
		).toThrow(core.DiceTypeError);
		const variables = core.createStatVariables({ force: 3 });
		expect(core.inlineStatVariables("1d20+$constructor", variables)).toBe(
			"1d20+$constructor"
		);
		expect(core.labelStatVariables("$constructor", variables.labels)).toBe(
			"$constructor"
		);
	});

	it("accepts zero-valued abbreviation matches", () => {
		const stats = new Map([
			["resistance physique", 0],
			["resistance", 2],
		]);
		expect(core.findBestStatMatch("res_p", stats)).toBe(0);
		expect(core.findBestStatMatch("resistance physique", stats)).toBe(0);
	});

	it("reads natural faces before min/max and without dropped group members", () => {
		expect(core.naturalDice(core.createRoller().roll("1d1min20"))).toEqual([1]);
		expect(core.naturalDice(core.createRoller().roll("{1d1,1d1}kh1"))).toEqual([1]);
	});

	it("resolves the notation of a roll restored from JSON", () => {
		const rolled = core.createRoller().roll("1d(10+5)+1");
		const restored = Roll.fromJSON(JSON.parse(JSON.stringify(rolled)));
		expect(core.resolvedNotation(restored)).toBe("1d15+1");
	});

	it("lets pity retry when the minimum can pass", () => {
		for (let i = 0; i < 20; i++)
			expect(core.roll("1d2-2<=-1", undefined, true)?.total).toBe(-1);
	});

	it("keeps DiceTypeError when a pity retry fails", () => {
		let calls = 0;
		const engine = {
			next: () => {
				if (calls++) throw new Error("engine");
				return 0;
			},
		};
		expect(() => core.roll("1d2>=2", engine, true)).toThrow(core.DiceTypeError);
	});

	it("decides the verdict with the unrounded total", () => {
		const text = core
			.createRoller()
			.roll("1d1/3")
			.present(
				new core.DiscordPresenter({
					compare: { sign: ">=", value: 0.333 },
					verdict: (_roll, success) => (success ? "OK" : "KO"),
				})
			);
		expect(text).toContain("OK");
		expect(text).toContain("0.33");
	});

	it("returns the exploding-success metadata with bulk rolls", () => {
		expect(core.roll("2#1d6!>>4")?.explodingSuccess).toBeDefined();
		expect(core.roll("2#1d6")?.explodingSuccess).toBeUndefined();
	});

	it("counts exploding successes only on exploding pools", () => {
		const rolled = core.createRoller().roll("1d6!+1d20");
		const [explode] = rolled.result.type === "binary" ? [rolled.result.left] : [];
		const expected =
			explode && explode.type === "pool"
				? explode.rolls.filter((die) => die.value >= 1).length
				: 0;
		expect(countExplodingSuccesses(rolled, ">=", 1)).toBe(expected);
	});

	it("keeps only the criticals of the evaluated branches", () => {
		expect(core.evaluateFormulaWithCriticals("(true?1{cs:>=1}:2{cf:<=2})")).toBe(
			"1{cs:>=1}"
		);
		expect(core.evaluateFormulaWithCriticals("true?(false?1{cs:>=1}:3{cf:<=3}):2")).toBe(
			"3{cf:<=3}"
		);
		expect(core.evaluateFormulaWithCriticals("5{cs:>=5}")).toBe("5{cs:>=5}");
	});

	it("checks shared triviality over the whole main range", () => {
		for (let i = 0; i < 10; i++)
			expect(core.roll("1d6;&+1d2>=5")?.trivial).toBeUndefined();
		expect(core.roll("1d6;&+10>=5")?.trivial).toBe(true);
	});

	it("rerolls shared comparisons with dice under pity", () => {
		for (let i = 0; i < 20; i++)
			expect(core.roll("1d1;&+1d2>=3", undefined, true)?.result).toContain("✓");
	});
});

describe("third review", () => {
	it("keeps the rerolled face as natural", () => {
		for (let i = 0; i < 20; i++)
			expect(core.naturalDice(core.createRoller().roll("1d2r=1"))).toEqual([2]);
		expect(core.naturalDice(core.createRoller().roll("1d1min20"))).toEqual([1]);
	});

	it("cuts the notation at the root comparison", () => {
		const text = core.createRoller().roll("1d1+0 >= (1d1+0>=1)").present();
		expect(text.startsWith("1d1+0:")).toBe(true);
	});

	it("doesn't infer triviality from the range ends alone", () => {
		expect(core.roll("1d6;(&-1)*(&-6)>=0")?.trivial).toBeUndefined();
		expect(core.roll("1d6;&+10>=5")?.trivial).toBe(true);
	});

	it("keeps precedence around critical blocks", () => {
		expect(core.evaluateFormulaWithCriticals("5{cs:>=5}*2")).toBe("10{cs:>=5}");
		expect(core.evaluateFormulaWithCriticals("5{cs:>=5}^2")).toBe("25{cs:>=5}");
		expect(core.evaluateFormulaWithCriticals("(2+3){cs:>=5}*2")).toBe("10{cs:>=5}");
		expect(core.evaluateFormulaWithCriticals("true?(false?1{cs:>=1}:3{cf:<=3}):2")).toBe(
			"3{cf:<=3}"
		);
	});

	it("keeps a __proto__ stat", () => {
		const variables = core.createStatVariables(JSON.parse('{"__proto__":3}'));
		expect(Object.hasOwn(variables.data, "__proto__")).toBe(true);
		expect(variables.data.__proto__).toBe(3);
	});

	it("protects negative stats before a spaced exponent", () => {
		const variables = core.createStatVariables({ neg: -2 });
		expect(core.inlineStatVariables("1d1+$neg ** 2", variables)).toBe("1d1+(-2) ** 2");
	});
});

describe("fourth review", () => {
	const scripted = (...faces: number[]) => {
		let i = 0;
		return { next: () => (faces[i++ % faces.length] ?? 1) - 1 - 2 ** 31 };
	};

	it("sorts the structured bulk rolls with their text", () => {
		const result = core.roll("2#1d6", scripted(1, 6), false, core.SortOrder.Descending);
		expect(result?.result.startsWith("1d6: [6]")).toBe(true);
		expect(result?.rolls?.map((rolled) => rolled.total)).toEqual([6, 1]);
	});

	it("keeps the initial face of a die clamped without rerolling", () => {
		const rolled = core.createRoller(scripted(1)).roll("1d2r=1min20");
		expect(core.naturalDice(rolled)).toEqual([1]);
	});

	it("resolves the dynamic die of the branch that was rolled", () => {
		const rolled = core.createRoller().roll("(1d1=0)?(1d(1+2)):(1d(1+2))");
		expect(core.resolvedNotation(rolled)).toBe("(1d1=0)?(d(1+2)):(1d3)");
	});

	it("formats an empty comparison list as the plain total", () => {
		expect(core.formatComparisons(1, [])).toBe("` [1] `");
	});

	it("ignores inherited template placeholders", () => {
		expect(core.renderTemplate("{{toString}}", {})).toBe("");
		expect(core.renderTemplate("{{toString}}", { toString: "x" })).toBe("x");
	});

	it("decides the verdict with the first displayed comparison", () => {
		const text = core
			.createRoller()
			.roll("1d1")
			.present(
				new core.DiscordPresenter({
					compare: { sign: ">=", value: 1 },
					comparisons: [{ compare: { sign: ">=", value: 2 } }],
					verdict: (_roll, success) => (success ? "OK" : "KO"),
				})
			);
		expect(text).toContain("KO");
	});

	it("rerolls with pity on the unrounded value", () => {
		for (let i = 0; i < 20; i++) {
			const { roll } = handlePitySystem(
				core.createRoller().roll("1+1d3/3"),
				{ sign: ">=", value: 1.67 },
				null
			);
			expect(roll.total).toBe(2);
		}
	});

	it("groups a negative stat value in the notation", () => {
		const variables = core.createStatVariables({ neg: -2 });
		const rolled = core.createRoller(null, variables).roll("1d1+$neg**2");
		expect(rolled.total).toBe(5);
		expect(rolled.present()).toContain("1d1+(-2)**2");
	});

	it("reads the modifier through parentheses", () => {
		expect(core.roll("(1d20+5)")?.modifier).toEqual({ sign: "+", value: 5 });
	});

	it("collects every die rolled, conditions and quantities included", () => {
		const roller = core.createRoller();
		expect(core.collectDieValues(roller.roll("(d1=1)?(2):(3)").result)).toEqual([1]);
		expect(core.collectDieValues(roller.roll("(d1)d1").result)).toEqual([1, 1]);
	});

	it("doesn't mark a rolled threshold as trivial", () => {
		for (let i = 0; i < 10; i++)
			expect(core.roll("1d1>=1d2", undefined, true)?.trivial).toBeUndefined();
		expect(core.roll("1d1>=1")?.trivial).toBe(true);
	});

	it("propagates engine errors of a comparison roll", () => {
		let calls = 0;
		const engine = {
			next: () => {
				if (!calls++) throw new Error("engine");
				return 0;
			},
		};
		expect(() => core.roll("1d6>=2", engine)).toThrow(core.DiceTypeError);
	});

	it("shows the success count in the shared main text", () => {
		const result = core.roll("1d6!>>6;&+1", scripted(3));
		expect(result?.result).toContain("1d6!>>6: [3] = 0");
		expect(result?.total).toBe(1);
	});

	it("doesn't mark a shared comparison trivial for fractional outcomes", () => {
		const result = core.roll("1d3/2+0.5;(&-1)*(&-2)>=0", scripted(2));
		expect(result?.trivial).toBeUndefined();
	});

	it("doesn't stall on large shared totals", () => {
		expect(core.roll("1d1+9007199254740991;&>=1")?.total).toBeDefined();
	});

	it("detects uppercase criticals in formula blocks", () => {
		expect(core.replaceFormulaInDice("{{5{CS:>=1}}}")).toBe("5{CS:>=1}");
	});

	it("keeps signed exponents in critical operands", () => {
		expect(core.evaluateFormulaWithCriticals("1e-3{cs:>=1}")).toBe("0.001{cs:>=1}");
		expect(core.evaluateFormulaWithCriticals("(1e-3){cs:>=1}")).toBe("0.001{cs:>=1}");
	});

	it("ignores commas in bracketed comments", () => {
		expect(core.hasTopLevelComma("1d6 [a,b]")).toBe(false);
		expect(core.hasTopLevelComma("1d6,1d8")).toBe(true);
		expect(core.roll("{1d6 [a,b]}")?.total).toBeDefined();
	});

	it("inlines variable thresholds after doubled exploding-success signs", () => {
		const variables = core.createStatVariables({ Force: 3 });
		expect(core.bindStatVariables("2d6!>>$force", variables)).toBe("2d6!>>3");
	});
});

describe("fifth review", () => {
	it("adds fractional formula segments to the shared total", () => {
		expect(core.roll("1d1-1;&+1/2")?.total).toBe(0.5);
	});

	it("doesn't take fractional min/max modifiers for integer outcomes", () => {
		const parse = (notation: string) => new Parser().parse(notation);
		expect(hasIntegerOutcomes(parse("1d3min1.5+1d3min1.5"))).toBe(false);
		expect(hasIntegerOutcomes(parse("1d3min2+1d3max2"))).toBe(true);
		expect(core.roll("1d3min1.5+1d3min1.5;(&-3)*(&-4)>=0")?.trivial).toBeUndefined();
	});
});
