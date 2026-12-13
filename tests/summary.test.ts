import { Roll } from "@dice-roller/rpg-dice-roller";
import { describe, expect, it } from "vitest";
import { rollSummary } from "../src";

describe("rollSummary", () => {
	it("summarizes a plain roll", () => {
		const roll = new Roll("2d6+3");
		expect(rollSummary(roll)).toEqual({
			total: roll.total,
			min: 5,
			max: 15,
			average: 10,
		});
	});

	it("summarizes the rolled side of a comparison", () => {
		const roll = new Roll("1d20+5 >= 15");
		const summary = rollSummary(roll);
		expect(summary).toMatchObject({ min: 6, max: 25, average: 15.5 });
		expect(summary.total).toBeGreaterThanOrEqual(6);
		expect(summary.total).toBeLessThanOrEqual(25);
	});
});
