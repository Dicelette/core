import type { Roll } from "@dice-roller/rpg-dice-roller";
import { DiceTypeError } from "../errors";
import type { Compare } from "../interfaces";
import { canComparisonSucceed } from "./compare";
import { mainResult } from "./roller";
import { matchComparison } from "./signs";

const MAX_REROLL = 100;

/** Pity system: rerolls a failed roll with the library (same expression, engine and data), up to a max count. */
export function handlePitySystem(
	diceRoll: Roll,
	compare: Compare,
	bounds: { min: number | null; max: number | null } | null
): { rerollCount: number; roll: Roll } {
	const succeeded = (roll: Roll) =>
		roll.result.type === "comparison"
			? roll.result.value === 1
			: matchComparison(compare.sign, mainResult(roll.result).value, compare.value);
	if (
		(bounds?.max != null &&
			!canComparisonSucceed(bounds.max, compare, bounds.min ?? undefined)) ||
		succeeded(diceRoll)
	)
		return { rerollCount: 0, roll: diceRoll };
	let roll = diceRoll;
	let rerollCount = 0;
	while (!succeeded(roll) && rerollCount < MAX_REROLL) {
		try {
			roll = roll.reroll();
		} catch (error) {
			throw new DiceTypeError(roll.notation, "roll", error);
		}
		rerollCount++;
	}
	return { rerollCount, roll };
}
