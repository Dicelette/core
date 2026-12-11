/**
 * Documented examples of @dice-roller/rpg-dice-roller (tests/modifiers on its `next` branch),
 * replayed through core with the same die faces.
 */
import type { Engine } from "random-js";
import { describe, expect, it } from "vitest";
import * as core from "../src";

/** Engine whose standard dice roll the given faces, in order. */
function scripted(faces: number[]): Engine {
	const queue = [...faces];
	return { next: () => (queue.shift() ?? 1) - 1 - 2 ** 31 };
}

function roll(notation: string, faces: number[]) {
	const result = core.roll(notation, scripted(faces));
	expect(result).toBeDefined();
	return result!;
}

type Example = [notation: string, faces: number[], result: string, total: number];

function check(examples: Example[]) {
	it.each(examples)("%s", (notation, faces, text, total) => {
		const result = roll(notation, faces);
		expect(result.result).toBe(text);
		expect(result.total).toBe(total);
		expect(result.compare).toBeUndefined();
	});
}

describe("min / max", () => {
	check([
		["4d6min3", [1, 4, 3, 2], "4d6min3: [3^, 4, 3, 3^] = 13", 13],
		["4d6max3", [5, 4, 3, 2], "4d6max3: [3v, 3v, 3, 2] = 11", 11],
		["2d6min3max2", [1, 5], "2d6min3max2: [2^v, 2v] = 4", 4],
	]);
});

describe("keep", () => {
	check([
		["6d8k3", [3, 6, 7, 2, 5, 4], "6d8k3: [3d, 6, 7, 2d, 5, 4d] = 18", 18],
		["4d10kh2", [3, 9, 1, 6], "4d10kh2: [3d, 9, 1d, 6] = 15", 15],
		["4d10kl1", [3, 9, 1, 6], "4d10kl1: [3d, 9d, 1, 6d] = 1", 1],
		["2d6k5", [3, 4], "2d6k5: [3, 4] = 7", 7],
		["3d6kh1", [6, 6, 2], "3d6kh1: [6d, 6, 2d] = 6", 6],
	]);
});

describe("drop", () => {
	check([
		["6d8dh3", [3, 6, 7, 2, 5, 4], "6d8dh3: [3, 6d, 7d, 2, 5d, 4] = 9", 9],
		["4d10dl2", [5, 3, 7, 8], "4d10dl2: [5d, 3d, 7, 8] = 15", 15],
		["4d10d2", [5, 3, 7, 8], "4d10d2: [5d, 3d, 7, 8] = 15", 15],
		["4d10dh1dl1", [5, 3, 7, 8], "4d10dh1dl1: [5, 3d, 7, 8d] = 12", 12],
		["2d6d5", [3, 4], "2d6d5: [3d, 4d] = 0", 0],
		["3d6kh2dl1", [1, 4, 6], "3d6kh2dl1: [1d, 4, 6] = 10", 10],
	]);
});

describe("target success / failure", () => {
	check([
		["2d6<>4", [4, 5], "2d6<>4: [4, 5*] = 1", 1],
		["4d6>4f<3", [2, 5, 4, 5], "4d6>4f<3: [2_, 5*, 4, 5*] = 1", 1],
		["4d6>4f<3", [1, 2, 3, 6], "4d6>4f<3: [1_, 2_, 3, 6*] = -1", -1],
		["2d6>2f<5", [3, 1], "2d6>2f<5: [3_, 1_] = -2", -2],
		["{2d6>4}", [5, 2], "2d6>4: [5*, 2] = 1", 1],
		["4d6>4kh2", [5, 6, 2, 5], "4d6>4kh2: [5d*, 6*, 2d, 5*] = 2", 2],
		["4d6>=4dl1", [5, 6, 2, 5], "4d6>=4dl1: [5*, 6*, 2d, 5*] = 3", 3],
	]);

	// A lone sign is a Dicelette comparison on the total, not a target.
	it.each<[string, number[], core.Compare["sign"], number, number]>([
		["2d6=6", [4, 6], "=", 6, 10],
		["4d3>1", [1, 3, 2, 1], ">", 1, 7],
		["4d3<2", [1, 3, 2, 1], "<", 2, 7],
		["5d8>=5", [2, 4, 6, 3, 8], ">=", 5, 23],
		["6d10<=4", [7, 2, 10, 3, 3, 4], "<=", 4, 29],
		["4d6kh2>4", [5, 6, 2, 5], ">", 4, 11],
	])("%s compares the total", (notation, faces, sign, value, total) => {
		const result = roll(notation, faces);
		expect(result.compare).toMatchObject({ sign, value });
		expect(result.total).toBe(total);
	});
	it("4d6>4d2 compares the total with a 4d2 roll", () => {
		const result = roll("4d6>4d2", [5, 6, 2, 5, 1, 2, 1, 2]);
		expect(result.dice).toBe("4d6");
		expect(result.compare).toMatchObject({ sign: ">", originalDice: "4d2" });
	});
});

describe("critical success / failure", () => {
	check([
		["2d20cs", [4, 20], "2d20cs: [4, 20**] = 24", 24],
		["4d10cs>7", [8, 7, 10, 2], "4d10cs>7: [8**, 7, 10**, 2] = 27", 27],
		["5d3cs=2", [1, 2, 3, 2, 2], "5d3cs=2: [1, 2**, 3, 2**, 2**] = 10", 10],
		["2d20cf", [4, 1], "2d20cf: [4, 1__] = 5", 5],
		["4d10cf<3", [1, 2, 3, 10], "4d10cf<3: [1__, 2__, 3, 10] = 16", 16],
		["2d20cscf", [20, 1], "2d20cscf: [20**, 1__] = 21", 21],
		["d20cs>=19cf<=2", [19], "d20cs>=19cf<=2: [19**] = 19", 19],
		["2d%cs", [100, 99], "2d%cs: [100**, 99] = 199", 199],
	]);
});

describe("sort", () => {
	check([
		["4d6s", [4, 3, 5, 1], "4d6s: [1, 3, 4, 5] = 13", 13],
		["4d6sa", [4, 3, 5, 1], "4d6: [1, 3, 4, 5] = 13", 13],
		["4d6sd", [4, 3, 5, 1], "4d6: [5, 4, 3, 1] = 13", 13],
		["4d6sdkh2", [4, 3, 5, 1], "4d6kh2: [5, 4, 3d, 1d] = 9", 9],
	]);
});

describe("exploding", () => {
	check([
		["2d6!", [4, 6, 6, 2], "2d6!: [4, 6!, 6!, 2] = 18", 18],
		["2d6!!", [4, 6, 6, 2], "2d6!!: [4, 14!!] = 18", 18],
		["2d6!p", [6, 1, 6, 6, 4], "2d6!p: [6!p, 5!p, 5!p, 3, 1] = 20", 20],
		["2d6!!p", [6, 1, 6, 6, 4], "2d6!!p: [19!!p, 1] = 20", 20],
		["2d6!>4", [5, 2, 6, 3], "2d6!>4: [5!, 6!, 3, 2] = 16", 16],
		["2d10!<=3", [3, 9, 2, 8], "2d10!<=3: [3!, 2!, 8, 9] = 22", 22],
		["2d6!!>4", [5, 2, 6, 3], "2d6!!>4: [14!!, 2] = 16", 16],
		["2d6!p=5", [5, 2, 5, 1], "2d6!p=5: [5!p, 4!p, 0, 2] = 11", 11],
		["2d6!p>4", [5, 2, 6, 3], "2d6!p>4: [5!p, 5!p, 2, 2] = 14", 14],
		["2d6!!p>4", [5, 2, 6, 3], "2d6!!p>4: [12!!p, 2] = 14", 14],
		["d%!", [100, 7], "d%!: [100!, 7] = 107", 107],
	]);

	it("2d6!=5 stays a Dicelette comparison", () => {
		const result = roll("2d6!=5", [5, 2]);
		expect(result.compare).toMatchObject({ sign: "!=", value: 5 });
		expect(result.total).toBe(7);
	});
});

describe("re-roll", () => {
	check([
		["d6r", [1, 1, 4], "d6r: [4r] = 4", 4],
		["d6ro", [1, 1], "d6ro: [1ro] = 1", 1],
		["2d6r=5", [5, 2, 5, 3], "2d6r=5: [3r, 2] = 5", 5],
		["2d6ro>4", [6, 2, 5], "2d6ro>4: [5ro, 2] = 7", 7],
		["4d10r<=3", [1, 5, 3, 9, 2, 8, 6], "4d10r<=3: [8r, 5, 6r, 9] = 28", 28],
	]);
});

describe("unique", () => {
	check([
		["2d10u", [3, 3, 3, 7], "2d10u: [3, 7u] = 10", 10],
		["2d10uo", [3, 3, 3], "2d10uo: [3, 3uo] = 6", 6],
		["3d10u", [4, 2, 4, 2, 9], "3d10u: [4, 2, 9u] = 15", 15],
		["4d6u=5", [5, 5, 2, 2, 6], "4d6u=5: [5, 6u, 2, 2] = 15", 15],
		["4d4u<=2", [1, 1, 3, 3, 4], "4d4u<=2: [1, 4u, 3, 3] = 11", 11],
	]);
});

describe("groups", () => {
	check([
		["{4d10}", [3, 5, 1, 8], "4d10: [3, 5, 1, 8] = 17", 17],
		["{4d10*3}", [3, 5, 1, 8], "4d10*3: [3, 5, 1, 8]*3 = 51", 51],
		[
			"{4d10+5d6}",
			[3, 5, 1, 8, 4, 5, 3, 4, 2],
			"4d10+5d6: [3, 5, 1, 8]+[4, 5, 3, 4, 2] = 35",
			35,
		],
		["{1d6, 1d8}", [3, 4], "1d6, 1d8: [3], [4] = 7", 7],
		["{1d6, 1d8}k1", [3, 4], "1d6, 1d8k1: ([3])d, [4] = 4", 4],
		["{d6!, d6!}", [6, 1, 6, 1], "d6!, d6!: [6!, 1], [6!, 1] = 14", 14],
	]);
});

describe("maths", () => {
	check([
		[
			"2d7 + (5d4 * 2)",
			[5, 2, 4, 2, 1, 3, 3],
			"2d7 + (5d4 * 2): [5, 2]+([4, 2, 1, 3, 3]*2) = 33",
			33,
		],
		["floor(2.56 * d7)", [5], "floor(2.56 * d7): floor(2.56*[5]) = 12", 12],
		["ceil(2.56 * d7)", [5], "ceil(2.56 * d7): ceil(2.56*[5]) = 13", 13],
		["max(2 * (d7/2), 1d7)", [5, 2], "max(2 * (d7/2), 1d7): max(2*([5]/2),[2]) = 5", 5],
		["min(2 * (d7/2), 1d7)", [5, 2], "min(2 * (d7/2), 1d7): min(2*([5]/2),[2]) = 2", 2],
		["round(d7/2)", [5], "round(d7/2): round([5]/2) = 3", 3],
		["abs(1d6-10)", [3], "abs(1d6-10): abs([3]-10) = 7", 7],
		["1d6%4", [6], "1d6%4: [6]%4 = 2", 2],
		["2d6^2", [2, 3], "2d6**2: [2, 3]^2 = 25", 25],
		["d6/d4", [3, 2], "d6/d4: [3]/[2] = 1.5", 1.5],
	]);
});
