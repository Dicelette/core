import type { Engine } from "random-js";
import { DEFAULT_ENGINE } from "../engine";
import {
	type Compare,
	type ComparedValue,
	SIGN_REGEX,
	SIGN_REGEX_SPACE,
} from "../interfaces";
import {
	COMPARE_POINT_MODIFIER,
	TARGET_SUCCESS,
	TARGET_WITH_MODIFIER,
} from "../interfaces/constant";
import { evaluate } from "../math";
import { roll } from "../roll";
import { isNumber } from "../utils";

/** Checks whether a comparison is trivial: always true or always false given the roll bounds. */
export function isTrivialComparison(
	maxValue: number | null,
	minValue: number | null,
	compare: ComparedValue
): boolean {
	// v6 returns null bounds when they can't be computed (e.g. exploding dice)
	if (maxValue === null || minValue === null) return false;
	const canSucceed = canComparisonSucceed(maxValue, compare, minValue);
	const canFail = canComparisonFail(maxValue, compare, minValue);
	return !canSucceed || !canFail;
}

/** Checks whether a comparison can fail at least once given the roll bounds. */
export function canComparisonFail(
	maxRollValue: number,
	compare: ComparedValue,
	minRollValue = 1
): boolean {
	switch (compare.sign) {
		case ">":
			return minRollValue <= compare.value;
		case ">=":
			return minRollValue < compare.value;
		case "<":
			return maxRollValue >= compare.value;
		case "<=":
			return maxRollValue > compare.value;
		case "=":
		case "==":
			return minRollValue !== compare.value || maxRollValue !== compare.value;
		case "!=":
			return minRollValue <= compare.value && compare.value <= maxRollValue;
		default:
			return true;
	}
}

export function rollCompare(
	value: unknown,
	engine: Engine | null = DEFAULT_ENGINE,
	pity?: boolean
) {
	if (isNumber(value)) return { value: Number.parseInt(value as string, 10) };
	if (!value || (typeof value === "string" && value.trim() === "")) {
		return { value: 0, diceResult: value as string };
	}
	const rollComp = roll(value as string, engine, pity);
	if (!rollComp?.total) {
		// Not a dice throw; try evaluating as a formula
		try {
			// mathjs reads `^`, not the `**` of standardized notations.
			const formula = (value as string).replaceAll("**", "^");
			return { value: evaluate(formula), diceResult: value as string };
		} catch (error) {
			return { value: 0, diceResult: value as string };
		}
	}
	return {
		dice: value as string,
		value: rollComp.total,
		diceResult: rollComp?.result,
	};
}
/**
 * Extracts a comparison from the dice string. `{...}` groups use "target success" counting
 * (e.g. `{2d3>=4}` counts qualifying dice) instead of comparing the total.
 */
/** A Dicelette comparison on the total: outside parentheses (`(d20>=15)`, ternaries) and not a chained
 * target-success modifier (`4d10>=8>=10:2`), which the library evaluates itself. */
export function isDiceletteComparison(
	dice: string,
	compareRegex: RegExpMatchArray
): boolean {
	const before = dice.slice(0, compareRegex.index);
	const depth = (before.match(/\(/g)?.length ?? 0) - (before.match(/\)/g)?.length ?? 0);
	return (
		depth === 0 &&
		!/[<>=:?]/.test(compareRegex[2]) &&
		!COMPARE_POINT_MODIFIER.test(compareRegex[2]) &&
		!TARGET_WITH_MODIFIER.test(compareRegex[2])
	);
}

/** Splits the main comparison (`1d20+3>=45+40`) without rolling it; undefined for target-success counting. */
export function extractComparison(
	dice: string,
	compareRegex: RegExpMatchArray
): { dice: string; sign: Compare["sign"]; expression: string } | undefined {
	if (TARGET_SUCCESS.test(dice)) return undefined;
	const sign = compareRegex[0].match(SIGN_REGEX)?.[0] as Compare["sign"] | undefined;
	if (!sign) return undefined;
	const expression = compareRegex[2]
		.replace(SIGN_REGEX, "")
		.replace(/\s/g, "")
		.replace(/;(.*)/, "");
	return { dice: dice.replace(SIGN_REGEX_SPACE, ""), sign, expression };
}

export function getCompare(
	dice: string,
	compareRegex: RegExpMatchArray,
	engine: Engine | null = DEFAULT_ENGINE,
	pity?: boolean
): { dice: string; compare: ComparedValue | undefined } {
	const comparison = extractComparison(dice, compareRegex);
	if (!comparison) return { dice, compare: undefined };
	const { sign, expression } = comparison;
	const rolled = rollCompare(expression, engine, pity);
	const isFormula = /[+-/*^]/.test(expression);
	const compare: ComparedValue = {
		sign,
		value: isFormula ? evaluate(rolled.value.toString()) : rolled.value,
		originalDice: rolled.dice,
		rollValue: rolled.diceResult,
	};
	return { dice: comparison.dice, compare };
}

/** Checks whether a comparison can succeed at least once given the roll bounds. */
export function canComparisonSucceed(
	maxRollValue: number,
	compare: ComparedValue,
	minRollValue?: number
): boolean {
	// Without a known minimum, only the maximum can rule a success out.
	const min = minRollValue ?? Number.NEGATIVE_INFINITY;
	switch (compare.sign) {
		case ">":
			return maxRollValue > compare.value;
		case ">=":
			return maxRollValue >= compare.value;
		case "<":
			return compare.value > min;
		case "<=":
			return compare.value >= min;
		case "=":
		case "==":
			return maxRollValue >= compare.value && compare.value >= min;
		case "!=":
			return maxRollValue !== compare.value || min !== compare.value;
		default:
			return true;
	}
}
