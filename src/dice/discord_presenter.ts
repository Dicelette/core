import { ast, type Roll } from "@dice-roller/rpg-dice-roller";
import type { Compare } from "../interfaces";
import { collectPools, DicelettePresenter, mainResult, rolledTotal } from "./roller";
import { matchComparison } from "./signs";

type AnyRoll = Roll<unknown, "sync" | "async">;

export interface DiscordPresenterOptions {
	/** Variable labels, from `StatVariables.labels`. */
	labels?: Record<string, string>;
	compare?: Compare;
	/** Translated verdict for a roll (e.g. `**Success**`); the bot keeps criticals and i18n. */
	verdict?: (roll: AnyRoll, success?: boolean) => string | undefined;
	/** Replaces the text after ` = ` (e.g. chained oppositions built by the bot). */
	total?: (roll: AnyRoll) => string;
}

const DISPLAY_SIGN: Record<string, string> = {
	">=": "⩾",
	"<=": "⩽",
	"!=": "≠",
	"==": "=",
};
const FAILED_SIGN: Record<string, string> = {
	"<": ">",
	">": "<",
	">=": "⩽",
	"<=": "⩾",
	"=": "!=",
	"!=": "==",
	"==": "!=",
};

/** Kept dice faces, used for natural criticals: dice dropped by `kh`/`dl` don't count. */
export function naturalDice(roll: AnyRoll): number[] {
	return collectPools(mainResult(roll.result)).flatMap((pool) =>
		pool.rolls.filter((die) => die.useInTotal).map((die) => die.value)
	);
}

/** Notation with dynamic quantities and sides resolved (`1d(10+5)` → `1d15`), or undefined if none. */
export function resolvedNotation(roll: AnyRoll): string | undefined {
	const dynamic = new Map(
		collectPools(mainResult(roll.result))
			.filter(
				(pool) =>
					pool.qty.type !== "number" || pool.dieArgs.some((arg) => arg.type !== "number")
			)
			.map((pool) => [pool.node, pool])
	);
	if (!dynamic.size) return undefined;
	const resolve = (node: unknown): unknown => {
		if (Array.isArray(node)) return node.map(resolve);
		if (!node || typeof node !== "object") return node;
		const pool = dynamic.get(node as ast.PoolNode);
		if (pool) {
			const num = (value: number) => ({ type: "number", value });
			return {
				...pool.node,
				qty: num(pool.qty.value),
				die: { ...pool.node.die, args: pool.dieArgs.map((arg) => num(arg.value)) },
			};
		}
		return Object.fromEntries(Object.entries(node).map(([k, v]) => [k, resolve(v)]));
	};
	const expression =
		roll.expression.type === "comparison" ? roll.expression.left : roll.expression;
	const notation = ast.nodeToNotation(resolve(expression) as ast.ExpressionNode);
	return notation.replaceAll(/(^|[^\w)])d(\d)/g, "$11d$2");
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
	readonly #verdict?: DiscordPresenterOptions["verdict"];
	readonly #total?: DiscordPresenterOptions["total"];

	constructor(options: DiscordPresenterOptions = {}) {
		super(options.labels);
		this.#compare = options.compare;
		this.#verdict = options.verdict;
		this.#total = options.total;
	}

	protected override roll(roll: AnyRoll): string {
		const compare = this.#compare ?? treeCompare(roll);
		const total = rolledTotal(roll);
		const success = compare
			? matchComparison(compare.sign, total, compare.value)
			: undefined;
		const resolved = resolvedNotation(roll);
		const notation = `${code(this.notation(roll))}${resolved ? ` | ${code(resolved)}` : ""}`;
		const line = `${notation} ⟶ ${code(this.visit(mainResult(roll.result)))} = `;
		const result = `${line}${this.#total?.(roll) ?? this.total(total, success, compare)}`;
		const verdict = this.#verdict?.(roll, success);
		return verdict ? `${verdict} — ${result}` : result;
	}

	private total(total: number, success?: boolean, compare?: Compare): string {
		if (!compare || success === undefined) return `\` [${total}] \``;
		const sign = success
			? (DISPLAY_SIGN[compare.sign] ?? compare.sign)
			: (FAILED_SIGN[compare.sign] ?? "");
		return `\`[${total}] ${sign} ${compare.value}\``;
	}
}

function code(text: string) {
	return `\`${text.replaceAll("*", "×")}\``;
}
