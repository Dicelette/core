import type { Roll } from "@dice-roller/rpg-dice-roller";
import type { Compare } from "../interfaces";
import { canComparisonSucceed } from "./compare";
import { rolledTotal } from "./roller";
import { matchComparison } from "./signs";

const MAX_REROLL = 100;

/** Pity system: rerolls a failed roll with the library (same expression, engine and data), up to a max count. */
export function handlePitySystem(
	diceRoll: Roll,
	compare: Compare,
	maxTotal: number | null
): { rerollCount: number; roll: Roll } {
	const succeeded = (roll: Roll) =>
		roll.result.type === "comparison"
			? roll.result.value === 1
			: matchComparison(compare.sign, rolledTotal(roll), compare.value);
	if (
		(maxTotal !== null && !canComparisonSucceed(maxTotal, compare)) ||
		succeeded(diceRoll)
	)
		return { rerollCount: 0, roll: diceRoll };
	let roll = diceRoll;
	let rerollCount = 0;
	while (!succeeded(roll) && rerollCount < MAX_REROLL) {
		roll = roll.reroll();
		rerollCount++;
	}
	return { rerollCount, roll };
}
