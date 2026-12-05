import {
	presenters,
	type Roll,
	Roller,
	type results,
} from "@dice-roller/rpg-dice-roller";
import type { Engine } from "random-js";
import { DEFAULT_ENGINE } from "../engine";
import { labelStatVariables, type StatVariables } from "../variables";

type AnyRoll = Roll<unknown, "sync" | "async">;

/** Variable standing for the main roll in shared segments (`&`). */
export const SHARED_VARIABLE = "_shared";

/** Text output parsed downstream by the bot: keeps v5 critical markers, drops `{}` and `sa`/`sd`.
 * Variables show their original stat name in the notation and their value in the result. */
export class DicelettePresenter extends presenters.TextPresenter {
	constructor(protected readonly labels: Record<string, string> = {}) {
		super({ flagSymbols: { "critical-success": "**", "critical-failure": "__" } });
	}

	protected notation(roll: AnyRoll): string {
		return labelStatVariables(
			roll.notation.replaceAll(/[{}]/g, "").replaceAll(/([\d)])s[ad]/gi, "$1"),
			this.labels
		);
	}

	protected override roll(roll: AnyRoll): string {
		return `${this.notation(roll)}: ${this.visit(roll.result)} = ${this.formatNumber(roll.total)}`;
	}

	protected override reference(result: results.ReferenceResult): string {
		const value = this.formatNumber(result.value);
		return result.node.path.join(".") === SHARED_VARIABLE ? `[${value}]` : value;
	}

	protected override group(result: results.GroupResult): string {
		return result.members.map((member) => this.member(member)).join(", ");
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

/** Every dice pool of a result, in notation order. */
export function collectPools(result: results.ExpressionResult): results.PoolResult[] {
	switch (result.type) {
		case "pool":
			return [result];
		case "group":
			return result.members.flatMap((member) => collectPools(member.result));
		case "binary":
		case "comparison":
			return [...collectPools(result.left), ...collectPools(result.right)];
		case "unary":
			return collectPools(result.operand);
		case "paren":
			return collectPools(result.inner);
		case "function":
			return result.args.flatMap(collectPools);
		case "conditional":
			return collectPools(result.selectedResult);
		default:
			return [];
	}
}

/** Values of every die rolled, in notation order. */
export function collectDieValues(result: results.ExpressionResult): number[] {
	return collectPools(result).flatMap((pool) => pool.rolls.map((die) => die.value));
}
