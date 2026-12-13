import {
	ast,
	Parser,
	presenters,
	Roll,
	type RollData,
	Roller,
	type results,
} from "@dice-roller/rpg-dice-roller";
import type { Engine } from "random-js";
import { DEFAULT_ENGINE } from "../engine";
import { type Modifier, type Sign, SortOrder } from "../interfaces";
import {
	NOTATION_PATTERN,
	SHARED_VARIABLE,
	TEXT_FLAG_SYMBOLS,
} from "../interfaces/constant";
import { hasTopLevelComma } from "../utils";
import { labelStatVariables, type StatVariables } from "../variables";

type AnyRoll = Roll<unknown, "sync" | "async">;

/** Last `op` outside brackets: the root comparison of `1d1 >= (1d1>=1)`. */
function rootOperatorIndex(notation: string, op: string): number | undefined {
	let depth = 0;
	let found: number | undefined;
	for (let i = 0; i < notation.length; i++) {
		const char = notation[i];
		if ("([{".includes(char)) depth++;
		else if (")]}".includes(char)) depth--;
		else if (
			depth === 0 &&
			notation.startsWith(op, i) &&
			!"<>=!".includes(notation[i - 1] ?? "") &&
			!"<>=".includes(notation[i + op.length] ?? "")
		) {
			found = i;
			i += op.length - 1;
		}
	}
	return found;
}

/** Drops the braces of single groups (`{4d6}`), keeps those of roll groups (`{1d6, 1d8}`) and custom dice. */
function stripSingleGroupBraces(notation: string): string {
	const removed = new Set<number>();
	const open: number[] = [];
	for (let i = 0; i < notation.length; i++) {
		const char = notation[i];
		if (char === "{") {
			open.push(notation[i - 1] === "d" ? -1 : i);
		} else if (char === "}") {
			const start = open.pop();
			if (
				start !== undefined &&
				start >= 0 &&
				!hasTopLevelComma(notation.slice(start + 1, i))
			)
				removed.add(start).add(i);
		}
	}
	return [...notation].filter((_, i) => !removed.has(i)).join("");
}

/** Text output parsed downstream by the bot: keeps v5 critical markers, drops single-group `{}` and `sa`/`sd`.
 * Variables show their original stat name in the notation and their value in the result. */
export class DicelettePresenter extends presenters.TextPresenter {
	constructor(
		protected readonly labels: Record<string, string> = {},
		flagSymbols: presenters.TextPresenterOptions["flagSymbols"] = TEXT_FLAG_SYMBOLS
	) {
		super({ flagSymbols });
	}

	protected notation(roll: AnyRoll): string {
		let notation = roll.notation;
		if (roll.result.type === "comparison") {
			const at = rootOperatorIndex(notation, roll.result.node.op);
			if (at !== undefined) notation = notation.slice(0, at).trimEnd();
		}
		return labelStatVariables(
			stripSingleGroupBraces(notation).replaceAll(NOTATION_PATTERN.SORT_SUFFIX, "$1"),
			this.labels
		);
	}

	protected override formatNumber(value: number): string {
		return super.formatNumber(roundTotal(value));
	}

	protected override roll(roll: AnyRoll): string {
		return `${this.notation(roll)}: ${this.visit(mainResult(roll.result))} = ${this.formatNumber(rolledTotal(roll))}`;
	}

	/** Renders one side of a comparison, e.g. the compared value `1d20: [5] = 5`. */
	side(result: results.ExpressionResult, notation: string): string {
		return `${notation}: ${this.visit(result)} = ${this.formatNumber(result.value)}`;
	}

	protected override reference(result: results.ReferenceResult): string {
		const value = this.formatNumber(result.value);
		return result.node.path.join(".") === SHARED_VARIABLE ? `[${value}]` : value;
	}

	/** `[15]>=15 ? [1, 4]` when the condition holds, `[3]>=15 ?: 0` otherwise. */
	protected override conditional(result: results.ConditionalResult): string {
		const condition = this.visit(result.condition).replaceAll(/\((\[[^\]]*\])\)/g, "$1");
		const branch = result.selectedBranch === "true" ? "?" : "?:";
		return `${condition} ${branch} ${this.visit(result.selectedResult)}`;
	}

	protected override group(result: results.GroupResult): string {
		const members = result.members.map((member) => this.member(member)).join(", ");
		return result.members.length > 1 ? `{${members}}` : members;
	}
}

const presenter = new DicelettePresenter();

/** Stats are shown by value in the notation (`1d20+40`); only the shared roll keeps its label. */
export function notationLabels(
	variables?: StatVariables
): Record<string, string> | undefined {
	if (!variables) return undefined;
	const labels = Object.fromEntries(
		Object.entries(variables.data).map(([key, value]) => [key, value.toString()])
	);
	const shared = variables.labels[SHARED_VARIABLE];
	if (shared) labels[SHARED_VARIABLE] = shared;
	return labels;
}

export function createRoller(
	engine: Engine | null = DEFAULT_ENGINE,
	variables?: StatVariables
) {
	return new Roller({
		engine: engine ?? DEFAULT_ENGINE,
		presenter: variables ? new DicelettePresenter(notationLabels(variables)) : presenter,
		data: variables?.data,
	});
}

const parser = new Parser();

/** Whether the library reads the notation as a comparison, without rolling it. */
export function isComparisonNotation(notation: string): boolean {
	try {
		return parser.parse(notation).type === "comparison";
	} catch {
		return false;
	}
}

const INTEGER_FUNCTIONS = new Set(["floor", "ceil", "round", "trunc", "sign"]);
const INTEGER_PRESERVING_FUNCTIONS = new Set(["abs", "max", "min"]);

/** `min1.5`, `max2.5` and `map` can turn integer faces into fractions. */
function keepsIntegers(modifier: ast.ModifierNode): boolean {
	if (modifier.name === "min" || modifier.name === "max")
		return Number.isInteger(modifier.value);
	if (modifier.name === "map") return hasIntegerOutcomes(modifier.expression);
	return true;
}

/** Whether every outcome of an expression is an integer (no division, fractional number or die face). */
export function hasIntegerOutcomes(node: ast.ExpressionNode | null): boolean {
	if (!node) return true;
	switch (node.type) {
		case "number":
			return Number.isInteger(node.value);
		case "pool":
			return (
				node.die.args.every(hasIntegerOutcomes) &&
				hasIntegerOutcomes(node.qty) &&
				node.modifiers.every(keepsIntegers)
			);
		case "group":
			return (
				node.expressions.every(hasIntegerOutcomes) && node.modifiers.every(keepsIntegers)
			);
		case "binary":
			return (
				node.op !== "/" &&
				node.op !== "^" &&
				hasIntegerOutcomes(node.left) &&
				hasIntegerOutcomes(node.right)
			);
		case "comparison":
			return true;
		case "unary":
			return hasIntegerOutcomes(node.operand);
		case "paren":
			return hasIntegerOutcomes(node.expression);
		case "function":
			return (
				INTEGER_FUNCTIONS.has(node.name) ||
				(INTEGER_PRESERVING_FUNCTIONS.has(node.name) &&
					node.args.every(hasIntegerOutcomes))
			);
		case "conditional":
			return (
				hasIntegerOutcomes(node.trueBranch ?? node.condition) &&
				hasIntegerOutcomes(node.falseBranch)
			);
		default:
			return false;
	}
}

/** Rolls with the sort added to every pool that has none, through the parsed tree instead of the notation. */
export function rollSorted(roller: Roller, notation: string, sort?: SortOrder): Roll {
	if (!sort || sort === SortOrder.None) return roller.roll(notation) as Roll;
	const sortNode = ast.sort(sort === SortOrder.Descending ? "d" : "a");
	const rolled = roller.roll(addSort(parser.parse(notation), sortNode)) as Roll;
	// The tree's notation drops the `1` of `1d20` and the spaces around a comparison.
	Object.assign(rolled, { notation });
	return rolled;
}

function addSort<T>(value: T, sortNode: ast.SortNode): T {
	if (Array.isArray(value)) return value.map((item) => addSort(item, sortNode)) as T;
	if (!value || typeof value !== "object") return value;
	const node = Object.fromEntries(
		Object.entries(value).map(([key, child]) => [key, addSort(child, sortNode)])
	) as { type?: string; modifiers?: ast.ModifierNode[] };
	if (node.type === "pool" && !node.modifiers?.some((mod) => mod.name === "sort"))
		node.modifiers = [...(node.modifiers ?? []), sortNode];
	return node as T;
}

/** Constant terms of the rolled side (`+5` in `1d20+5`): their sum when additive, else the last one. */
export function rollModifier(roll: AnyRoll): Modifier | undefined {
	const terms: [Sign, number][] = [];
	let node = mainResult(roll.result);
	while (node.type === "binary" || node.type === "paren") {
		if (node.type === "paren") {
			node = node.inner;
			continue;
		}
		if (node.right.type === "number" || node.right.type === "reference")
			terms.unshift([node.node.op as Sign, node.right.value]);
		node = node.left;
	}
	if (!terms.length) return undefined;
	if (terms.some(([sign]) => sign !== "+" && sign !== "-")) {
		const [sign, value] = terms[terms.length - 1];
		return { sign, value };
	}
	const net = terms.reduce(
		(sum, [sign, value]) => sum + (sign === "-" ? -value : value),
		0
	);
	return { sign: net < 0 ? "-" : "+", value: Math.abs(net) };
}

/** The rolled side of the main comparison (`1d20+3` in `1d20+3 >= 12`), or the whole result. */
export function mainResult(result: results.ExpressionResult): results.ExpressionResult {
	return result.type === "comparison" ? result.left : result;
}

/** Total of the rolled side: a comparison roll's own total is only 0 or 1. */
export function rolledTotal(roll: AnyRoll): number {
	return roundTotal(mainResult(roll.result).value);
}

export interface RollSummary {
	total: number;
	min: number | null;
	max: number | null;
	average: number | null;
}

/** Total, extrema and expected value of the rolled side, without rolling again. */
export function rollSummary(roll: AnyRoll): RollSummary {
	const result = mainResult(roll.result);
	// Restored data without totals has them computed lazily from the result tree.
	const side =
		result === roll.result
			? roll
			: new Roll({
					type: "roll",
					version: 1,
					notation: roll.notation,
					result,
					total: result.value,
				} as unknown as RollData);
	return {
		total: roundTotal(result.value),
		min: side.minTotal,
		max: side.maxTotal,
		average: side.averageTotal === null ? null : roundTotal(side.averageTotal),
	};
}

/** Totals are rounded to 2 decimals, as in v5 (`sqrt(4d6)`). */
export function roundTotal(value: number): number {
	return Math.round(value * 100) / 100;
}

type PoolScope = "contributing" | "kept" | "all";

function walkPools(
	result: results.ExpressionResult,
	scope: PoolScope
): results.PoolResult[] {
	const walk = (child: results.ExpressionResult) => walkPools(child, scope);
	switch (result.type) {
		case "pool":
			if (scope !== "all") return [result];
			return [
				...walk(result.qty),
				...result.dieArgs.flatMap(walk),
				result,
				...(result.modifierArguments ?? []).flatMap((arg) => walk(arg.result)),
			];
		case "group":
			return result.members
				.filter((member) => scope !== "kept" || member.useInTotal)
				.flatMap((member) => walk(member.result));
		case "binary":
		case "comparison":
			return [...walk(result.left), ...walk(result.right)];
		case "unary":
			return walk(result.operand);
		case "paren":
			return walk(result.inner);
		case "function":
			return result.args.flatMap(walk);
		case "conditional":
			return scope === "all"
				? [...walk(result.condition), ...walk(result.selectedResult)]
				: walk(result.selectedResult);
		default:
			return [];
	}
}

/** Dice pools contributing to a result, in notation order; `keptOnly` skips dropped group members. */
export function collectPools(
	result: results.ExpressionResult,
	keptOnly?: boolean
): results.PoolResult[] {
	return walkPools(result, keptOnly ? "kept" : "contributing");
}

/** Values of every die rolled, conditions and dynamic quantities included, in notation order. */
export function collectDieValues(result: results.ExpressionResult): number[] {
	return walkPools(result, "all").flatMap((pool) => pool.rolls.map((die) => die.value));
}
