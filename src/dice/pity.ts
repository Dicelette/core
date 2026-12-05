import type { Roll } from "@dice-roller/rpg-dice-roller";
import { evaluate } from "mathjs";
import type { Engine } from "random-js";
import { DiceTypeError } from "../errors";
import type { Compare, Resultat } from "../interfaces";
import { roll } from "../roll";
import type { StatVariables } from "../variables";
import { canComparisonSucceed } from "./compare";

/** Handles the pity system: rerolls the dice on failure, up to a max count. */
export function handlePitySystem(
	dice: string,
	compare: Compare,
	diceRoll: Roll,
	engine: Engine | null,
	variables?: StatVariables
): { rerollCount: number; result?: Resultat } {
	const maxPossible = diceRoll.maxTotal;
	const isComparisonPossible =
		maxPossible === null || canComparisonSucceed(maxPossible, compare);

	if (!isComparisonPossible) {
		return { rerollCount: 0 };
	}

	let isFail = evaluate(`${diceRoll.total}${compare.sign}${compare.value}`);
	if (isFail) {
		return { rerollCount: 0 };
	}

	const maxReroll = 100;
	let rerollCount = 0;
	let res: Resultat | undefined;

	while (!isFail && rerollCount < maxReroll) {
		try {
			res = roll(dice, engine, false, undefined, undefined, variables);
		} catch (error) {
			throw new DiceTypeError(dice, "roll", error);
		}
		rerollCount++;
		if (res && res.total !== undefined) {
			isFail = evaluate(`${res.total}${compare.sign}${compare.value}`);
		}
	}

	if (!res?.result.length) throw new DiceTypeError(dice, "empty_dice");

	return { rerollCount, result: res };
}
