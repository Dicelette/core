import { ast, type Roll, type results } from "@dice-roller/rpg-dice-roller";
import type { Compare, ComparedValue } from "../interfaces";
import {
	DISCORD_FLAG_SYMBOLS,
	DISPLAY_SIGN,
	FAILED_SIGN,
	type FlagSymbols,
	NOTATION_PATTERN,
	ROLL_FORMAT,
	STRIKETHROUGH,
	TEMPLATE_PLACEHOLDER,
} from "../interfaces/constant";
import { countExplodingSuccesses, type ExplodingSuccess } from "./exploding";
import { collectPools, DicelettePresenter, mainResult, roundTotal } from "./roller";
import { matchComparison } from "./signs";

type AnyRoll = Roll<unknown, "sync" | "async">;

export interface ShownComparison {
	compare: ComparedValue;
	/** Text appended after the comparison (e.g. ` (opposition)`). */
	label?: string;
}

/** `dice` holds the rolled dice alone (`[17]` for `1d20+3`), `details` the whole computation. */
export type RollValues = Record<
	"verdict" | "notation" | "details" | "dice" | "total",
	string | undefined
>;

export interface DiscordPresenterOptions {
	/** Variable labels, from `StatVariables.labels`. */
	labels?: Record<string, string>;
	compare?: Compare;
	/** Comparisons shown after the total; the first one decides the success. */
	comparisons?: ShownComparison[];
	/** Joins the chained comparisons. */
	joiner?: string;
	/** Line template, with `{{verdict}}`, `{{notation}}`, `{{details}}` and `{{total}}`,
	 * or a function rendering these values itself. */
	format?: string | ((values: RollValues) => string);
	/** Shows the comparison as a 0/1 success count, from `Resultat.countedCompare`. */
	countedCompare?: Compare;
	/** Counts successes instead of summing, from `Resultat.explodingSuccess`. */
	explodingSuccess?: ExplodingSuccess;
	/** Translated verdict for a roll (e.g. `**Success**`); the bot keeps criticals and i18n. */
	verdict?: (roll: AnyRoll, success?: boolean) => string | undefined;
	/** Replaces the text after ` = ` (e.g. chained oppositions built by the bot). */
	total?: (roll: AnyRoll) => string;
	/** Overrides the Discord die flags (`DISCORD_FLAG_DEFAULTS`); an empty string hides one. */
	flagSymbols?: FlagSymbols;
}

/** Kept natural faces, used for natural criticals: dice and group members dropped by `kh`/`dl`
 * don't count, and `min`/`max` don't change the face. */
export function naturalDice(roll: AnyRoll): number[] {
	return collectPools(mainResult(roll.result), true).flatMap((pool) =>
		pool.rolls
			.filter((die) => die.useInTotal)
			.map((die) =>
				// `initialValue` is the face before a reroll too: only trusted for a die clamped without rerolling.
				!die.flags.some((flag) => flag === "re-roll" || flag === "re-roll-once") &&
				(die.flags.includes("min") || die.flags.includes("max"))
					? die.initialValue
					: die.value
			)
	);
}

/** Notation with dynamic quantities and sides resolved (`1d(10+5)` → `1d15`), or undefined if none. */
export function resolvedNotation(roll: AnyRoll): string | undefined {
	let changed = false;
	const num = (value: number): ast.NumberNode => ({ type: "number", value });
	// Rebuilt from the evaluated tree, so a conditional only resolves the branch that was rolled.
	const resolve = (result: results.ExpressionResult): ast.ExpressionNode => {
		switch (result.type) {
			case "pool": {
				const { node } = result;
				if (
					result.qty.type === "number" &&
					result.dieArgs.every((arg) => arg.type === "number")
				)
					return node;
				changed = true;
				return {
					...node,
					qty: num(result.qty.value),
					die: { ...node.die, args: result.dieArgs.map((arg) => num(arg.value)) },
				};
			}
			case "group":
				return result.members.length === result.node.expressions.length
					? {
							...result.node,
							expressions: result.members.map((member) => resolve(member.result)),
						}
					: result.node;
			case "binary":
			case "comparison":
				return {
					...result.node,
					left: resolve(result.left),
					right: resolve(result.right),
				};
			case "unary":
				return { ...result.node, operand: resolve(result.operand) };
			case "paren":
				return { ...result.node, expression: resolve(result.inner) };
			case "function":
				return { ...result.node, args: result.args.map(resolve) };
			case "conditional": {
				const node = { ...result.node, condition: resolve(result.condition) };
				if (result.selectedBranch === "false")
					return { ...node, falseBranch: resolve(result.selectedResult) };
				return node.trueBranch
					? { ...node, trueBranch: resolve(result.selectedResult) }
					: node;
			}
			default:
				return result.node;
		}
	};
	const notation = ast.nodeToNotation(resolve(mainResult(roll.result)));
	if (!changed) return undefined;
	return notation
		.replaceAll(NOTATION_PATTERN.IMPLICIT_SINGLE_DIE, "$11d$2")
		.replaceAll(NOTATION_PATTERN.SORT_SUFFIX, "$1");
}

/** Right side of a comparison, with its computation if any (`45+40 ═ 85`). */
export function formatCompared(compare: ComparedValue): string {
	if (compare.rollValue && !compare.originalDice)
		return `${compare.rollValue} ═ ${compare.value}`;
	if (compare.rollValue) return compare.rollValue.replaceAll("=", "═");
	return `${compare.value}`;
}

/** The comparison's sign when `total` passes it, its opposite otherwise. */
export function comparedSign(compare: Compare, total: number): string {
	const sign = matchComparison(compare.sign, total, compare.value)
		? compare.sign
		: (FAILED_SIGN[compare.sign] ?? "");
	return DISPLAY_SIGN[sign] ?? sign;
}

/** `` `[12] ⩾ 10` (base) & `⩾ 15` ``; `value` is the unrounded total deciding the verdicts. */
export function formatComparisons(
	total: number,
	[main, ...chain]: ShownComparison[],
	joiner = "&",
	value = total
): string {
	if (!main) return `\` [${total}] \``;
	const shown = ({ compare, label }: ShownComparison) =>
		`${comparedSign(compare, value)} ${formatCompared(compare)}\`${label ?? ""}`;
	const chained = chain.map((c) => ` ${joiner} \`${shown(c)}`).join("");
	return `\`[${total}] ${shown(main)}${chained}`;
}

/** Fills `{{name}}` placeholders. An empty value also drops the text up to the next placeholder,
 * or the text before it when it's the last one: `{{a}} — {{b}}` gives `b` when `a` is empty. */
export function renderTemplate(
	template: string,
	values: Record<string, string | undefined>
): string {
	const tokens = template.split(TEMPLATE_PLACEHOLDER);
	const keyOf = (i: number) =>
		i % 2 === 1 ? tokens[i].replace(/[{}\s]/g, "") : undefined;
	const ownValue = (key: string) =>
		Object.hasOwn(values, key) ? values[key] : undefined;
	const isEmpty = (i: number) => {
		const key = keyOf(i);
		return key !== undefined && !ownValue(key);
	};
	const lastKey = tokens.length - 2;
	return tokens
		.map((token, i) => {
			const key = keyOf(i);
			if (key !== undefined) return ownValue(key) ?? "";
			const between = i > 0 && i < tokens.length - 1;
			if (!between) return token;
			if (isEmpty(i - 1)) return "";
			if (i + 1 === lastKey && isEmpty(i + 1)) return "";
			return token;
		})
		.join("");
}

/** The main comparison as evaluated by the library (`1d20+3 >= 12`). */
function treeCompare(roll: AnyRoll): Compare | undefined {
	const result = roll.result;
	if (result.type !== "comparison") return undefined;
	const sign = result.node.op === "=" ? "==" : result.node.op;
	if (sign === "<>") return { sign: "!=", value: result.right.value };
	return { sign, value: result.right.value };
}

/** Discord markdown for one roll line: `` `notation` ⟶ `details` = `total` ``. */
export class DiscordPresenter extends DicelettePresenter {
	readonly #compare?: Compare;
	readonly #comparisons?: ShownComparison[];
	readonly #joiner?: string;
	readonly #explodingSuccess?: ExplodingSuccess;
	readonly #verdict?: DiscordPresenterOptions["verdict"];
	readonly #total?: DiscordPresenterOptions["total"];
	readonly #format: NonNullable<DiscordPresenterOptions["format"]>;
	readonly #counted?: Compare;

	constructor(options: DiscordPresenterOptions = {}) {
		super(options.labels, { ...DISCORD_FLAG_SYMBOLS, ...options.flagSymbols });
		this.#comparisons = options.comparisons;
		this.#compare = options.comparisons?.[0]?.compare ?? options.compare;
		this.#joiner = options.joiner;
		this.#explodingSuccess = options.explodingSuccess;
		this.#verdict = options.verdict;
		this.#total = options.total;
		this.#format = options.format ?? ROLL_FORMAT;
		this.#counted = options.countedCompare;
	}

	protected override roll(roll: AnyRoll): string {
		const compare = this.#compare ?? treeCompare(roll);
		const exploding = this.#explodingSuccess;
		// Verdicts use the unrounded value (`1d1/3>=0.333`), the display the rounded total.
		const value = exploding
			? countExplodingSuccesses(roll, exploding.sign, exploding.value)
			: mainResult(roll.result).value;
		const total = roundTotal(value);
		const success = compare
			? matchComparison(compare.sign, value, compare.value)
			: undefined;
		const resolved = resolvedNotation(roll);
		const written = exploding
			? this.notation(roll).replace(
					exploding.normalizedSegment,
					exploding.originalSegment
				)
			: this.notation(roll);
		const counted = this.#counted;
		const details = code(this.visit(mainResult(roll.result)));
		const dice = code(
			collectPools(mainResult(roll.result))
				.map((pool) => this.visit(pool))
				.join(" ")
		);
		if (counted)
			return this.render({
				verdict: undefined,
				notation: code(`${written}${counted.sign}${counted.value}`),
				details,
				dice,
				total: `\` [${matchComparison(counted.sign, value, counted.value) ? 1 : 0}] \``,
			});
		return this.render({
			verdict: this.#verdict?.(roll, success),
			notation: `${code(written)}${resolved ? ` | ${code(resolved)}` : ""}`,
			details,
			dice,
			total: this.#total?.(roll) ?? this.total(total, value, compare),
		});
	}

	private render(values: RollValues): string {
		const format = this.#format;
		return typeof format === "function" ? format(values) : renderTemplate(format, values);
	}

	/** Strikes dropped dice through and marks the dice that pass a counted comparison, like pool successes. */
	protected override die(result: results.DieResult, pool: results.PoolResult): string {
		let die = super.die(result, pool);
		const counted = this.#counted;
		if (counted && matchComparison(counted.sign, result.value, counted.value))
			die = die.replace(/^-?\d+/, (face) => face + this.flagSymbols["target-success"]);
		return result.flags.includes("drop") ? die.replace(/^-?[\d.]+/, strike) : die;
	}

	protected override member(member: results.GroupMemberResult): string {
		const text = super.member(member);
		return member.flags.includes("drop") ? strike(text) : text;
	}

	private total(total: number, value: number, compare?: Compare): string {
		const comparisons = this.#comparisons?.length
			? this.#comparisons
			: compare
				? [{ compare }]
				: [];
		return formatComparisons(total, comparisons, this.#joiner, value);
	}
}

function strike(text: string) {
	return [...text].map((char) => `${char}${STRIKETHROUGH}`).join("");
}

function code(text: string) {
	return `\`${text.replaceAll("**", "^").replaceAll("*", "×")}\``;
}
