import { describe, expect, it } from "vitest";
import * as core from "../src";

const stats = { Force: 3, Sagesse: 12, Dextérité: 4, "Perception aiguë": 2 };
const variables = core.createStatVariables(stats);

describe("stat variables", () => {
	it("builds library-safe keys", () => {
		expect(variables.data).toEqual({
			force: 3,
			sagesse: 12,
			dexterite: 4,
			perception_aigue: 2,
		});
		expect(variables.labels.dexterite).toBe("Dextérité");
	});

	it("resolves fuzzy references", () => {
		const { dice, found } = core.resolveStatVariables("1d20+$sag+$Dextérité", variables);
		expect(dice).toBe("1d20+$sagesse+$dexterite");
		expect(found).toEqual(["Sagesse", "Dextérité"]);
	});

	it("resolves names with spaces abbreviated word by word", () => {
		const resistances = core.createStatVariables({
			Résistance: 1,
			"Résistance physique": 2,
			"Résistance mentale": 3,
		});
		const { dice, found } = core.resolveStatVariables("1d20+$res_p", resistances);
		expect(dice).toBe("1d20+$resistance_physique");
		expect(found).toEqual(["Résistance physique"]);
	});

	it("keeps unknown references", () => {
		expect(core.resolveStatVariables("1d20+$zzzzzz", variables).dice).toBe(
			"1d20+$zzzzzz"
		);
	});

	it("rolls with variables and shows values in the notation", () => {
		const res = core.roll("1d20+$dex", undefined, false, undefined, undefined, variables);
		expect(res?.result).toMatch(/^1d20\+4: \[\d+\]\+4 = \d+$/);
		expect(res?.total).toBeGreaterThanOrEqual(5);
		expect(res?.total).toBeLessThanOrEqual(24);
	});

	it("inlines variables in comparisons", () => {
		const res = core.roll(
			"1d20+$force>=$sagesse",
			undefined,
			false,
			undefined,
			undefined,
			variables
		);
		expect(res?.compare?.value).toBe(12);
		expect(res?.result).toMatch(/^1d20\+3: \[\d+\]\+3 = \d+$/);
	});

	it("handles variables as quantity", () => {
		const res = core.roll(
			"($force)d6",
			undefined,
			false,
			undefined,
			undefined,
			variables
		);
		expect(res?.result).toMatch(/^\(3\)d6: \[\d, \d, \d\] = \d+$/);
	});

	it("inlines variables in shared rolls", () => {
		const res = core.roll(
			"1d20+$force;&+$sag",
			undefined,
			false,
			undefined,
			undefined,
			variables
		);
		expect(res?.result).not.toContain("$");
	});

	it("handles bulk rolls", () => {
		const res = core.roll(
			"3#1d20+$force",
			undefined,
			false,
			undefined,
			undefined,
			variables
		);
		expect(res?.result.split("; ")).toHaveLength(3);
		expect(res?.result).toContain("+3 =");
	});

	it("ignores resolved variables when verifying unknown stats", () => {
		expect(core.verifyStatMatcherPattern("1d20+$force", undefined, variables.data)).toBe(
			"1d20+$force"
		);
		expect(() =>
			core.verifyStatMatcherPattern("1d20+$zzz", undefined, variables.data)
		).toThrow();
		expect(core.verifyStatMatcherPattern("1d20+$force+$zzz", "0", variables.data)).toBe(
			"1d20+$force"
		);
	});

	it("generates variables from template formulas", () => {
		expect(
			core.generateStatsVariables("1d20+force+1dforce>={{sagesse*2}}", variables)
		).toBe("1d20+$force+1d3>=24");
		expect(core.generateStatsVariables("1d20+$+$force", variables, 0.6, "5")).toBe(
			"1d20+5+$force"
		);
		const result = core.roll(
			"1d20+$force",
			undefined,
			undefined,
			undefined,
			undefined,
			variables
		);
		expect(result?.result).toMatch(/^1d20\+3: \[\d+\]\+3 = \d+$/);
	});

	it("leaves library built-ins ($$value) alone", () => {
		const dice = "4d6map($$value*$$index)+$";
		expect(core.generateStatsVariables(dice, variables, 0.6, "5")).toBe(
			"4d6map($$value*$$index)+5"
		);
		expect(core.verifyStatMatcherPattern("4d6map($$value*2)")).toBe("4d6map($$value*2)");
	});
});
