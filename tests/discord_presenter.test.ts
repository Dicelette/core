import { describe, expect, it } from "vitest";
import * as core from "../src";

describe("DiscordPresenter", () => {
	it("renders a simple roll line", () => {
		const res = core.roll("1d20+3");
		const roll = res!.rolls![0];
		expect(roll.present(new core.DiscordPresenter())).toBe(
			`\`1d20+3\` ⟶ \`[${roll.total - 3}]+3\` = \` [${roll.total}] \``
		);
	});

	it("renders comparisons with a verdict", () => {
		const res = core.roll("1d20+3>=10");
		const roll = res!.rolls![0];
		const text = roll.present(
			new core.DiscordPresenter({
				compare: res!.compare,
				verdict: (_roll, success) => (success ? "**Succès**" : "**Échec**"),
			})
		);
		const total = res!.total!;
		const success = total >= 10;
		expect(text).toBe(
			`${success ? "**Succès**" : "**Échec**"} — \`1d20+3\` ⟶ \`[${total - 3}]+3\` = \`[${total}] ${success ? "⩾" : "⩽"} 10\``
		);
		expect(roll.result.type).toBe("comparison");
		expect(roll.total).toBe(success ? 1 : 0);
	});

	it("reads the comparison from the roll tree", () => {
		const res = core.roll("1d20+3>=1d4+10");
		const roll = res!.rolls![0];
		const text = roll.present(new core.DiscordPresenter());
		const total = res!.total!;
		const success = total >= res!.compare!.value;
		expect(res!.compare?.rollValue).toMatch(/^1d4\+10: \[\d\]\+10 = \d+$/);
		expect(text).toBe(
			`\`1d20+3\` ⟶ \`[${total - 3}]+3\` = \`[${total}] ${success ? "⩾" : "⩽"} ${res!.compare!.value}\``
		);
	});

	it("shows stat names and escapes target markers", () => {
		const variables = core.createStatVariables({ Dextérité: 4 });
		const res = core.roll("3d6+$dex", undefined, false, undefined, undefined, variables);
		expect(res!.rolls![0].present(new core.DiscordPresenter(variables))).toMatch(
			/^`3d6\+Dextérité` ⟶ `\[\d, \d, \d\]\+4` = ` \[\d+\] `$/
		);
		const pool = core.roll("4d6>=4")!.rolls![0];
		expect(pool.present(new core.DiscordPresenter())).not.toContain("*");
	});

	it("exposes every bulk roll", () => {
		expect(core.roll("3#1d20")!.rolls).toHaveLength(3);
	});

	it("reads natural dice from kept dice only", () => {
		expect(core.naturalDice(core.roll("1d20+2d6")!.rolls![0])).toHaveLength(3);
		expect(core.naturalDice(core.roll("2d20kh1")!.rolls![0])).toHaveLength(1);
	});

	it("resolves dynamic dice", () => {
		const roll = core.roll("1d(10+5)+2")!.rolls![0];
		expect(core.resolvedNotation(roll)).toBe("1d15+2");
		expect(roll.present(new core.DiscordPresenter())).toMatch(
			/^`1d\(10\+5\)\+2` \| `1d15\+2` ⟶/
		);
		const qty = core.roll(
			"($force)d6",
			undefined,
			false,
			undefined,
			undefined,
			core.createStatVariables({ Force: 3 })
		)!.rolls![0];
		expect(core.resolvedNotation(qty)).toBe("3d6");
		expect(core.resolvedNotation(core.roll("2d6")!.rolls![0])).toBeUndefined();
		const sorted = core.roll("5d(10+2)", undefined, false, core.SortOrder.Descending);
		expect(core.resolvedNotation(sorted!.rolls![0])).toBe("5d12");
	});
});

describe("formatComparisons", () => {
	it("formats a computed comparison", () => {
		expect(core.formatCompared({ sign: "<=", value: 85, rollValue: "45+40" })).toBe(
			"45+40 ═ 85"
		);
	});

	it("shows the failed sign and the chained comparisons", () => {
		const text = core.formatComparisons(
			14,
			[
				{ compare: { sign: ">=", value: 15 }, label: " (opposition)" },
				{ compare: { sign: ">=", value: 10 }, label: " (base)" },
			],
			"&"
		);
		expect(text).toBe("`[14] ⩽ 15` (opposition) & `⩾ 10` (base)");
	});

	it("displays a failed equality as ≠", () => {
		expect(core.formatComparisons(4, [{ compare: { sign: "==", value: 10 } }])).toBe(
			"`[4] ≠ 10`"
		);
	});
});

describe("tree rendering edge cases", () => {
	it("counts exploding successes", () => {
		const res = core.roll("4d6!>>4")!;
		const line = res.rolls![0].present(
			new core.DiscordPresenter({ explodingSuccess: res.explodingSuccess })
		);
		expect(line.startsWith("`4d6!>>4` ⟶")).toBe(true);
		expect(line.endsWith(`= \` [${res.total}] \``)).toBe(true);
	});

	it("keeps segments aligned with sorted shared results", () => {
		const res = core.roll("1d20sd;&+1;&-30")!;
		const totals = res.result.split(/; ?/).map((r) => Number(r.split("= ").at(-1)));
		expect(res.segments!.map((s) => s.total)).toEqual(totals);
	});

	it("rolls the other segments when the main total is 0", () => {
		const res = core.roll("1d1-1;&+5")!;
		expect(res.segments!.map((s) => s.total)).toEqual([0, 5]);
	});
});

describe("renderTemplate", () => {
	it("drops the separator after an empty part", () => {
		expect(core.renderTemplate("{{a}} — {{b}} = {{c}}", { b: "x", c: "y" })).toBe(
			"x = y"
		);
	});

	it("drops the separator before an empty last part", () => {
		expect(core.renderTemplate("<{{a}} — {{b}}>", { a: "x" })).toBe("<x>");
	});

	it("formats a roll line with a custom template", () => {
		const res = core.roll("1d20+3")!;
		const line = res.rolls![0].present(
			new core.DiscordPresenter({ format: "{{total}} ({{notation}})" })
		);
		expect(line).toBe(`\` [${res.total}] \` (\`1d20+3\`)`);
	});
});

describe("counted comparison", () => {
	it("shows a disabled comparison as a success count", () => {
		let res = core.roll("1d20+3")!;
		while (res.total! < 13) res = core.roll("1d20+3")!;
		const line = res.rolls![0].present(
			new core.DiscordPresenter({ countedCompare: { sign: ">=", value: 10 } })
		);
		expect(line).toBe(`\`1d20+3>=10\` ⟶ \`[${res.total! - 3}✓]+3\` = \` [1] \``);
	});
});

describe("format function", () => {
	it("receives the line values", () => {
		const seen: core.RollValues[] = [];
		const line = core.roll("1d20+3")!.rolls![0].present(
			new core.DiscordPresenter({
				format: (values) => {
					seen.push(values);
					return "custom";
				},
			})
		);
		expect(line).toBe("custom");
		expect(seen[0].notation).toBe("`1d20+3`");
		expect(seen[0].total).toMatch(/^` \[\d+\] `$/);
		expect(seen[0].dice).toMatch(/^`\[\d+\]`$/);
	});
});

describe("Discord flags", () => {
	const details = (dice: string) =>
		core.roll(dice)!.rolls![0].present(new core.DiscordPresenter());

	it("flags dropped dice like the library", () => {
		expect(details("4d6kh2").match(/\dd[,\]]/g)).toHaveLength(2);
		expect(details("{1d6, 1d6}kh1")).toMatch(/\(\[\d\]\)d/);
	});

	it("uses markdown-safe critical and target markers", () => {
		expect(details("1d20cs>=1")).toMatch(/\[\d+▲\]/);
		expect(details("1d20cf>=1")).toMatch(/\[\d+▼\]/);
		expect(details("2d6>=1f<1")).toMatch(/\[\d✓, \d✓\]/);
	});

	it("overrides flag symbols", () => {
		const present = (
			dice: string,
			flagSymbols: core.FlagSymbols,
			countedCompare?: core.Compare
		) =>
			core
				.roll(dice)!
				.rolls![0].present(new core.DiscordPresenter({ flagSymbols, countedCompare }));
		expect(present("1d20cs>=1", { "critical-success": "$&!" })).toMatch(/\[\d+\$&!\]/);
		expect(present("1d20cs>=1", { "critical-success": "" })).toMatch(/\[\d+\]/);
		expect(present("2d6kh1", { drop: "x" })).toMatch(/\dx[,\]]/);
		expect(present("1d20", { "target-success": "+" }, { sign: ">=", value: 1 })).toMatch(
			/\[\d+\+\]/
		);
	});

	it("lists every flag with its Discord default", () => {
		expect(core.DISCORD_FLAG_DEFAULTS["critical-success"]).toBe("▲");
		expect(core.DISCORD_FLAG_DEFAULTS.explode).toBe("!");
		expect(Object.keys(core.DISCORD_FLAG_DEFAULTS)).toHaveLength(16);
	});
});
