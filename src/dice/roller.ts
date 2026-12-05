import {
	presenters,
	type Roll,
	Roller,
	type results,
} from "@dice-roller/rpg-dice-roller";
import type { Engine } from "random-js";
import { DEFAULT_ENGINE } from "../engine";
import { labelStatVariables, type StatVariables } from "../variables";

/** Text output parsed downstream by the bot: keeps v5 critical markers, drops `{}` and `sa`/`sd`.
 * Variables show their original stat name in the notation and their value in the result. */
export class DicelettePresenter extends presenters.TextPresenter {
	constructor(private readonly labels: Record<string, string> = {}) {
		super({ flagSymbols: { "critical-success": "**", "critical-failure": "__" } });
	}

	protected override roll(roll: Roll<unknown, "sync" | "async">): string {
		const notation = labelStatVariables(
			roll.notation.replaceAll(/[{}]/g, "").replaceAll(/([\d)])s[ad]/gi, "$1"),
			this.labels
		);
		return `${notation}: ${this.visit(roll.result)} = ${this.formatNumber(roll.total)}`;
	}

	protected override reference(result: results.ReferenceResult): string {
		return this.formatNumber(result.value);
	}

	protected override group(result: results.GroupResult): string {
		return result.members.map((member) => this.member(member)).join(", ");
	}
}

const presenter = new DicelettePresenter();

export function createRoller(
	engine: Engine | null = DEFAULT_ENGINE,
	variables?: StatVariables
) {
	return new Roller({
		engine: engine ?? DEFAULT_ENGINE,
		presenter: variables ? new DicelettePresenter(variables.labels) : presenter,
		data: variables?.data,
	});
}

/** Values of every die rolled, in notation order. */
export function collectDieValues(result: results.ExpressionResult): number[] {
	switch (result.type) {
		case "pool":
			return result.rolls.map((die) => die.value);
		case "group":
			return result.members.flatMap((member) => collectDieValues(member.result));
		case "binary":
		case "comparison":
			return [...collectDieValues(result.left), ...collectDieValues(result.right)];
		case "unary":
			return collectDieValues(result.operand);
		case "paren":
			return collectDieValues(result.inner);
		case "function":
			return result.args.flatMap(collectDieValues);
		case "conditional":
			return collectDieValues(result.selectedResult);
		default:
			return [];
	}
}
