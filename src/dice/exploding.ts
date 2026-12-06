import type { Roll } from "@dice-roller/rpg-dice-roller";
import { evaluate } from "mathjs";
import type { Compare } from "../interfaces";
import { collectDieValues, mainResult } from "./roller";
import { matchComparison } from "./signs";

export type ExplodingSuccess = {
	dice: string;
	originalDice: string;
	sign: Compare["sign"];
	value: number;
	normalizedSegment: string;
	originalSegment: string;
};

export const EXPLODING_SUCCESS_REGEX =
	/(!(?:>>=|<<=|!==|!!==|>>|<<|==|!=))(-?\d+(?:\.\d+)?)/;

export function normalizeExplodingSuccess(dice: string): ExplodingSuccess | undefined {
	const match = dice.match(EXPLODING_SUCCESS_REGEX);
	if (!match) return undefined;

	const [, doubledSignRaw, valueStr] = match;
	let doubledSign: string;
	if (doubledSignRaw === "!!==") doubledSign = "==";
	else if (doubledSignRaw === "!==") doubledSign = "!==";
	else doubledSign = doubledSignRaw.replace(/^!/, "");
	const signMap: Record<string, Compare["sign"]> = {
		">>": ">",
		"<<": "<",
		">>=": ">=",
		"<<=": "<=",
		"==": "=",
		"!==": "!=",
		"!!==": "=",
	};

	const normalizedSign = signMap[doubledSign];
	if (!normalizedSign) return undefined;
	let parsedValue = Number.parseFloat(valueStr);
	if (Number.isNaN(parsedValue)) {
		try {
			parsedValue = Number.parseFloat(evaluate(valueStr) as unknown as string);
		} catch (_error) {
			parsedValue = 0;
		}
	}

	// Strip the comparison so the default explode mechanic is used
	const normalizedSegment = "!";
	const replacedDice = dice.replace(match[0], normalizedSegment);

	return {
		dice: replacedDice,
		originalDice: dice,
		sign: normalizedSign,
		value: parsedValue,
		normalizedSegment,
		originalSegment: match[0],
	};
}

export function countExplodingSuccesses(
	diceRoll: Roll<unknown, "sync" | "async">,
	sign: Compare["sign"],
	value: number
): number {
	return collectDieValues(mainResult(diceRoll.result)).filter((current) =>
		matchComparison(sign, current, value)
	).length;
}
