import { describe, expect, it } from "vitest";
import * as core from "../src";
import { createRoller } from "../src/dice";

function roll(dice: string) {
	return createRoller().roll(dice);
}

describe("passing", () => {
	it("simple", () => {
		const result = core.roll("2d6");
		expect(result).not.toBeUndefined();
		expect(result!.dice).toEqual("2d6");
		expect(result!.total).toBeGreaterThanOrEqual(2);
		expect(result!.total).toBeLessThanOrEqual(12);
		const rollResult = roll("2d6");
		expect(result!.dice).toEqual(rollResult.notation);
	});

	it("valid even when starting with +", () => {
		const result = core.roll("+2d6");
		expect(result).not.toBeUndefined();
		expect(result!.dice).toEqual("2d6");
		expect(result!.total).toBeGreaterThanOrEqual(2);
		expect(result!.total).toBeLessThanOrEqual(12);
	});
	it("modifier", () => {
		const result = core.roll("2d6+3");
		expect(result).not.toBeUndefined();
		expect(result!.dice).toEqual("2d6+3");
		expect(result!.total).toBeGreaterThanOrEqual(5);
		expect(result!.total).toBeLessThanOrEqual(15);
	});
	it("comparison", () => {
		const result = core.roll("2d6>5");
		expect(result).not.toBeUndefined();
		expect(result!.dice).toEqual("2d6");
		expect(result!.total).toBeGreaterThanOrEqual(2);
		expect(result!.total).toBeLessThanOrEqual(12);
		expect(result!.compare).toEqual({ sign: ">", value: 5 });
	});
	it("Simple with inverted sign (2d6=>5)", () => {
		const result = core.roll("1d100=>80");
		expect(result).not.toBeUndefined();
		expect(result!.dice).toEqual("1d100");
		expect(result!.total).toBeGreaterThanOrEqual(1);
		expect(result!.total).toBeLessThanOrEqual(100);
		expect(result!.compare).toEqual({ sign: ">=", value: 80 });
	});
	it("Simple with inverted inferior sign (1d100=<80)", () => {
		const result = core.roll("1d100=<80");
		expect(result).not.toBeUndefined();
		expect(result!.dice).toEqual("1d100");
		expect(result!.total).toBeGreaterThanOrEqual(1);
		expect(result!.total).toBeLessThanOrEqual(100);
		expect(result!.compare).toEqual({ sign: "<=", value: 80 });
	});
	it("multiple dice", () => {
		const result = core.roll("2#2d6");
		expect(result).not.toBeUndefined();
		expect(result!.dice).toEqual("2d6");
		expect(result!.total).toBeGreaterThanOrEqual(4);
		expect(result!.total).toBeLessThanOrEqual(24);
		expect(result?.result).toMatch(/2d6: \[\d+, \d+\] = \d+; 2d6: \[\d+, \d+\] = \d+/);
	});
});

describe("Shared results", () => {
	it("simple", () => {
		const result = core.roll("2d6;&+2");
		expect(result).not.toBeUndefined();
		expect(result!.dice).toEqual("2d6");
		expect(result?.result).toMatch(
			/※ 2d6: \[\d+, \d+\] = \d+;◈ \[2d6\]\+2: \[\d+\]\+2 = \d+/
		);
	});
	it("should be valid when starting with +", () => {
		const result = core.roll("+2d6;&+2");
		expect(result).not.toBeUndefined();
		expect(result!.dice).toEqual("2d6");
		expect(result?.result).toMatch(
			/※ 2d6: \[\d+, \d+\] = \d+;◈ \[2d6\]\+2: \[\d+\]\+2 = \d+/
		);
	});
	it("comparison", () => {
		const result = core.roll("2d6;&+2>5");
		expect(result).not.toBeUndefined();
		expect(result!.dice).toEqual("2d6");
		expect(result?.result).toMatch(
			/※ 2d6: \[\d+, \d+\] = \d+;[✓✕] \[2d6\]\+2>5: \[\d+\]\+2>5 = \d+.5/
		);
	});
	it("devrait marquer trivial=true si une comparaison partagée est triviale", () => {
		const result = core.roll("1d6;&>100");
		expect(result).not.toBeUndefined();
		expect(result!.compare).toEqual({ sign: ">", value: 100, trivial: true });
		expect(result!.trivial).toBe(true);
	});
	describe("comments", () => {
		it("simple", () => {
			const result = core.roll("2d6[foo];&+2[toto]");
			expect(result).not.toBeUndefined();
			expect(result?.result).toMatch(
				/※ __foo__ — 2d6: \[.*?] = \d+;◈ __toto__ — \[2d6]\+2: \[\d+]\+2 = \d+/
			);
		});
		it("parentesis in it", () => {
			const result = core.roll("2d6[foo (bar)];&+2[toto]");
			expect(result).not.toBeUndefined();
			expect(result?.result).toMatch(
				/※ __foo \(bar\)__ — 2d6: \[.*?] = \d+;◈ __toto__ — \[2d6]\+2: \[\d+]\+2 = \d+/
			);
		});
		it("trims surrounding spaces", () => {
			const result = core.roll("1d100<=40 [Résistance énergétique ! ];1d100<=80");
			expect(result?.result).toMatch(/^※ __Résistance énergétique !__ — 1d100:/);
		});
	});
});

describe("Comments", () => {
	it("simple", () => {
		const result = core.roll("2d6 # hello world");
		expect(result).not.toBeUndefined();
		expect(result?.comment).toEqual("hello world");
	});
	it("unicode spaces", () => {
		const result = core.roll("2d6\u00A0# hello world");
		expect(result).not.toBeUndefined();
		expect(result?.comment).toEqual("hello world");
	});
});

describe("Invalid rolls", () => {
	it("simple", () => {
		expect(() => core.roll("2d")).toThrow();
	});
	it("With text", () => {
		expect(() => core.roll("coucou 2#d6")).toThrow();
	});
	it("With text, shared", () => {
		expect(() => core.roll("coucou d6;&+5")).toThrow();
	});
});

describe("Shared rolls with spaces after separator", () => {
	it("rolls a dice preceded by a space", () => {
		const result = core.roll("1d100<=70 [Gaz];1d100<=55 [T1]; 2d100kh1 [T2] #Survis");
		expect(result?.result).toMatch(/◈ __T2 survis__ — 2d100kh1: +\[.*?] = \d+$/);
		expect(result?.result).not.toContain("undefined");
	});
	it("throws on an invalid dice", () => {
		expect(() => core.roll("1d6; 2d6zz [T2]")).toThrow(core.DiceTypeError);
	});
	it("ignores a trailing separator", () => {
		expect(core.roll("1d6;")?.result).toMatch(/^※ 1d6: \[\d] = \d$/);
	});
});

describe("v6 notations", () => {
	it.each([
		"(d4)d6",
		"d(2d4)",
		"4d6kh(d4)",
		"(max(4,2))d10",
		"d{1,1,2,5}",
		"d{-3...3}",
		"d6!3",
		"d6ro:3",
		"2d6!m",
		"floor(4d6/3)",
		"min(4d6, 20)",
	])("rolls %s", (dice) => {
		expect(core.roll(dice)?.total).toBeTypeOf("number");
	});

	it("leaves comparisons in parentheses and ternaries to the library", () => {
		const compared = core.roll("(d20+5>=15)");
		expect(compared?.compare).toBeUndefined();
		expect([0, 1]).toContain(compared?.total);
		const ternary = core.roll("((d20)>=15)?(2d6):(0)");
		expect(ternary?.compare).toBeUndefined();
		expect(ternary?.result).toMatch(
			/^\(\(d20\)>=15\)\?\(2d6\):\(0\): (\[\d+\]>=15 \? \[\d+, \d+\]|\[\d+\]>=15 \?: 0) = \d+$/
		);
		expect(core.roll("4d10>=8>=10:2f=1:2")?.compare).toBeUndefined();
	});

	it("keeps ^ as an exponent", () => {
		expect(core.roll("3d20^4")?.result).toMatch(
			/^3d20\*\*4: \[\d+, \d+, \d+\]\^4 = \d+$/
		);
	});

	it("rounds totals to 2 decimals", () => {
		const total = core.roll("sqrt(4d6)")!.total!;
		expect(Math.round(total * 100) / 100).toBe(total);
	});
});

describe("sort order", () => {
	const rolled = (dice: string, sort: core.SortOrder) =>
		core.roll(dice, undefined, false, sort, undefined, {
			data: { force: 3, sagesse: 2 },
			labels: {},
		});

	it("sorts every pool through the parsed tree, not after a variable", () => {
		const asc = rolled("1d20+$force", core.SortOrder.Ascending);
		expect(asc?.result).toMatch(/^1d20\+3: \[\d+\]\+3 = \d+$/);
		const values = (output?: string) =>
			[...(output?.matchAll(/\[([^\]]+)\]/g) ?? [])].map((m) =>
				m[1].split(", ").map(Number)
			);
		const ascPools = values(rolled("6d6+$sagesse+6d6", core.SortOrder.Ascending)?.result);
		expect(ascPools.map((pool) => pool.length)).toEqual([6, 6]);
		for (const pool of ascPools) expect(pool).toEqual([...pool].sort((a, b) => a - b));
		const descPools = values(rolled("6d6+6d6", core.SortOrder.Descending)?.result);
		expect(descPools.map((pool) => pool.length)).toEqual([6, 6]);
		for (const pool of descPools) expect(pool).toEqual([...pool].sort((a, b) => b - a));
	});

	it("keeps a pool's own sort", () => {
		const [pool] = [
			...(rolled("6d6sd", core.SortOrder.Ascending)?.result ?? "").matchAll(
				/\[([^\]]+)\]/g
			),
		].map((m) => m[1].split(", ").map(Number));
		expect(pool).toEqual([...pool].sort((a, b) => b - a));
	});
});

describe("read from the roll tree", () => {
	it("gives the constant modifier", () => {
		expect(core.roll("1d20+5")?.modifier).toEqual({ sign: "+", value: 5 });
		expect(core.roll("1d20+2-5")?.modifier).toEqual({ sign: "-", value: 3 });
		expect(core.roll("2d6*2")?.modifier).toEqual({ sign: "*", value: 2 });
		expect(core.roll("2d6+3>=15")?.modifier).toEqual({ sign: "+", value: 3 });
		expect(core.roll("1d20")?.modifier).toBeUndefined();
	});

	it("sorts bulk results by total", () => {
		const totals = (result?: string) =>
			[...(result ?? "").matchAll(/= (\d+)/g)].map((m) => Number(m[1]));
		const asc = totals(
			core.roll("6#1d20", undefined, false, core.SortOrder.Ascending)?.result
		);
		expect(asc).toHaveLength(6);
		expect(asc).toEqual([...asc].sort((a, b) => a - b));
		const desc = totals(
			core.roll("6#1d20>=10", undefined, false, core.SortOrder.Descending)?.result
		);
		expect(desc).toHaveLength(6);
		expect(desc).toEqual([...desc].sort((a, b) => b - a));
	});

	it("sorts shared segments after the main roll", () => {
		const segments = (
			sort?: core.SortOrder,
			sortPool?: core.SortOrder,
			dice = "1d20;&+5;&-5;&*2"
		) => {
			const [main, ...others] = core.roll(
				dice,
				undefined,
				false,
				sort,
				undefined,
				undefined,
				sortPool
			)!.segments!;
			expect(main.symbol).toBe("※");
			return others.map((s) => s.total ?? 0);
		};
		const asc = segments(core.SortOrder.Ascending);
		expect(asc).toEqual([...asc].sort((a, b) => a - b));
		const desc = segments(core.SortOrder.Descending);
		expect(desc).toEqual([...desc].sort((a, b) => b - a));
		// the pool order wins over the global one, and over the notation
		const pool = segments(core.SortOrder.Ascending, core.SortOrder.Descending);
		expect(pool).toEqual([...pool].sort((a, b) => b - a));
		const overNotation = segments(
			undefined,
			core.SortOrder.Descending,
			"1d20sa;&+5;&-5;&*2"
		);
		expect(overNotation).toEqual([...overNotation].sort((a, b) => b - a));
		// without any option, the notation still orders the segments
		const notation = segments(undefined, undefined, "1d20sa;&+5;&-5;&*2");
		expect(notation).toEqual([...notation].sort((a, b) => a - b));
	});

	it("sorts the dice of every shared segment", () => {
		const dice = "5d20;5d20;&+5d20;5d20>=2;5d20!>>7";
		const result = core.roll(
			dice,
			undefined,
			false,
			core.SortOrder.Ascending,
			undefined,
			undefined,
			core.SortOrder.None
		)!;
		expect(result.segments!.map((s) => s.index)).toEqual([0, 1, 2, 3, 4]);
		const pools = [...result.result.matchAll(/\[([^\]]+)\]/g)]
			.map((m) => m[1].split(", ").map((die) => Number.parseInt(die, 10)))
			.filter((pool) => pool.length >= 5);
		expect(pools).toHaveLength(5);
		for (const pool of pools) expect(pool).toEqual([...pool].sort((a, b) => a - b));
	});

	it("keeps the notation position of sorted and hidden segments", () => {
		const indexes = (dice: string, sortPool?: core.SortOrder) =>
			core
				.roll(dice, undefined, false, undefined, undefined, undefined, sortPool)!
				.segments!.map((s) => s.index);
		expect(indexes("1d20;&+5;&-5;&*0-50")).toEqual([0, 1, 2, 3]);
		expect(indexes("1d20;&+5;&-5;&*0-50", core.SortOrder.Ascending)).toEqual([
			0, 3, 2, 1,
		]);
		expect(indexes("(1d20);&+5;;&-5", core.SortOrder.Ascending)).toEqual([3, 1]);
	});

	it("counts exploding successes on the tree", () => {
		const result = core.roll("3#4d10!>>8");
		const perRoll = [...(result?.result ?? "").matchAll(/= (\d+)/g)].map((m) =>
			Number(m[1])
		);
		expect(result?.total).toBe(perRoll.reduce((a, b) => a + b, 0));
	});
});

describe("matching sets (#N)", () => {
	it("keeps a set size after a compare point, outside a bulk count", () => {
		for (const dice of ["6d10cs=10#2", "6d10cf=1#2", "6d10>=6=10:2#2", "6d10cs#2 # note"])
			expect(core.roll(dice)?.dice).toBe(dice);
		const bulk = core.roll("3#6d10cs=10#2");
		expect(bulk?.dice).toBe("6d10cs=10#2");
		expect(bulk?.rolls).toHaveLength(3);
	});
});
