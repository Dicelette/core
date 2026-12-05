import {
	presenters,
	type Roll,
	Roller,
	type results,
} from "@dice-roller/rpg-dice-roller";
import type { Engine } from "random-js";
import { DEFAULT_ENGINE } from "../engine";

/** Text output parsed downstream by the bot: keeps v5 critical markers, drops `{}` and `sa`/`sd`. */
export class DicelettePresenter extends presenters.TextPresenter {
	constructor() {
		super({ flagSymbols: { "critical-success": "**", "critical-failure": "__" } });
	}

	protected override roll(roll: Roll<unknown, "sync" | "async">): string {
		const notation = roll.notation.replaceAll(/[{}]/g, "").replaceAll(/s[ad]/gi, "");
		return `${notation}: ${this.visit(roll.result)} = ${this.formatNumber(roll.total)}`;
	}

	protected override group(result: results.GroupResult): string {
		return result.members.map((member) => this.member(member)).join(", ");
	}
}

const presenter = new DicelettePresenter();

export function createRoller(engine: Engine | null = DEFAULT_ENGINE) {
	return new Roller({ engine: engine ?? DEFAULT_ENGINE, presenter });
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
