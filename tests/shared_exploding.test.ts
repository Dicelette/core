import { MersenneTwister19937 } from "random-js";
import { describe, expect, it } from "vitest";
import * as core from "../src";

const roll = (dice: string) => {
	const result = core.roll(dice, MersenneTwister19937.seed(5));
	if (!result?.segments) throw new Error(`No segments for ${dice}`);
	return { ...result, segments: result.segments, texts: result.result.split(";") };
};

const successes = (segment: core.SharedSegment, min: number) =>
	segment.roll && core.naturalDice(segment.roll).filter((die) => die > min).length;

describe("exploding successes in shared rolls", () => {
	it("counts the successes of every segment", () => {
		const { segments, texts, total } = roll(Array(4).fill("10d10!>>7").join(";"));
		expect(segments).toHaveLength(4);
		segments.forEach((segment, i) => {
			expect(segment.total).toBe(successes(segment, 7));
			expect(texts[i]).toMatch(new RegExp(`10d10!>>7: \\[.+\\] = ${segment.total}$`));
		});
		expect(total).toBe(segments.reduce((sum, segment) => sum + (segment.total ?? 0), 0));
	});

	it("keeps a different threshold per segment", () => {
		const { segments } = roll("4d6!>>4;4d6!>>2;4d6!==3");
		expect(segments.map((segment) => segment.explodingSuccess?.value)).toEqual([4, 2, 3]);
		expect(segments[1].total).toBe(successes(segments[1], 2));
	});

	it("doesn't count successes on a main roll that has none", () => {
		const { dice, segments, explodingSuccess } = roll("1d20;4d6!>>4");
		expect(dice).toBe("1d20");
		expect(explodingSuccess).toBeUndefined();
		expect(segments[0].total).toBe(segments[0].roll?.total);
		expect(segments[1].total).toBe(successes(segments[1], 4));
	});

	it("sums the dice of a plain exploding segment", () => {
		const { segments } = roll("4d6!>>4;4d6!;&+1");
		expect(segments[1].total).toBe(segments[1].roll?.total);
		expect(segments[2].total).toBe((segments[0].total ?? 0) + 1);
	});
});
