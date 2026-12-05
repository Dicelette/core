import { evaluate } from "mathjs";
import type { Engine } from "random-js";
import { DiceTypeError } from "../errors";
import type { Compare, ComparedValue, Resultat, SortOrder } from "../interfaces";
import { MAX_BULK_DICE, SIGN_REGEX, SIGN_REGEX_SPACE } from "../interfaces/constant";
import { isNumber, splitDiceComment } from "../utils";
import { inlineStatVariables, type StatVariables } from "../variables";
import { isTrivialComparison } from "./compare";
import {
	countExplodingSuccesses,
	EXPLODING_SUCCESS_REGEX,
	type ExplodingSuccess,
} from "./exploding";
import {
	extractValuesFromOutput,
	getModifier,
	getSortOrder,
	setSortOrder,
} from "./extract";
import { replaceUnwantedText } from "./replace";
import { createRoller, notationLabels } from "./roller";
import { matchComparison } from "./signs";

/** Handles bulk rolls (`N#dice`). */
export function handleBulkRolls(
	dice: string,
	isCurlyBulk: boolean,
	bulkContent: string,
	compare: ComparedValue | undefined,
	explodingSuccess: ExplodingSuccess | undefined,
	diceDisplay: string,
	engine: Engine | null,
	sort?: SortOrder,
	variables?: StatVariables
): Resultat {
	const bulkProcessContent = isCurlyBulk ? bulkContent : dice;
	const diceArray = bulkProcessContent.split("#");
	if (!isNumber(diceArray[0])) {
		throw new DiceTypeError(dice, "bulk_number");
	}
	const numberOfDice = Number.parseInt(diceArray[0], 10);
	if (numberOfDice <= 0) {
		throw new DiceTypeError(dice, "bulk_zero");
	}
	if (numberOfDice > MAX_BULK_DICE) {
		throw new DiceTypeError(dice, "bulk_max", { max: MAX_BULK_DICE });
	}
	const { dice: diceToRollBase, comment: comments } = splitDiceComment(diceArray[1]);
	let diceToRoll = diceToRollBase;

	let curlyCompare: Compare | undefined;
	if (isCurlyBulk) {
		const curlyCompareRegex = diceToRoll.match(SIGN_REGEX_SPACE);
		if (curlyCompareRegex) {
			const compareSign = curlyCompareRegex[0].match(SIGN_REGEX)?.[0];
			const compareValue = curlyCompareRegex[2];
			if (compareSign && compareValue) {
				curlyCompare = {
					sign: compareSign as "<" | ">" | ">=" | "<=" | "=" | "!=" | "==",
					value: Number.parseInt(compareValue, 10),
				};
				diceToRoll = diceToRoll.replace(SIGN_REGEX_SPACE, "");
			}
		}
	}

	sort = sort ?? getSortOrder(diceToRoll);
	diceToRoll = setSortOrder(diceToRoll, sort);

	const activeCompare: Compare | undefined =
		compare ||
		curlyCompare ||
		(explodingSuccess
			? ({ sign: explodingSuccess.sign, value: explodingSuccess.value } as Compare)
			: undefined);

	if (activeCompare) {
		return handleBulkRollsWithComparison(
			numberOfDice,
			diceToRoll,
			comments,
			activeCompare,
			explodingSuccess,
			diceDisplay,
			isCurlyBulk,
			curlyCompare,
			compare,
			engine,
			sort,
			variables
		);
	}

	const roller = createRoller(engine, variables);

	for (let i = 0; i < numberOfDice; i++) {
		try {
			roller.roll(diceToRoll);
		} catch (error) {
			throw new DiceTypeError(diceToRoll, "roll", error);
		}
	}

	const finalDice = isCurlyBulk ? `{${diceToRoll}}` : diceToRoll;
	const modificator = getModifier(inlineStatVariables(dice, variables));

	return {
		dice: finalDice,
		result: replaceUnwantedText(roller.present(), sort),
		comment: comments,
		compare: compare ? compare : undefined,
		modifier: modificator,
		total: roller.history.total,
		rolls: roller.history.rolls,
		labels: notationLabels(variables),
	};
}

/** Handles bulk rolls that include a comparison or exploding-success condition. */
function handleBulkRollsWithComparison(
	numberOfDice: number,
	diceToRoll: string,
	comments: string | undefined,
	activeCompare: Compare,
	explodingSuccess: ExplodingSuccess | undefined,
	diceDisplay: string,
	isCurlyBulk: boolean,
	curlyCompare: Compare | undefined,
	compare: ComparedValue | undefined,
	engine: Engine | null,
	sort: SortOrder | undefined,
	variables?: StatVariables
): Resultat {
	const results: string[] = [];
	let successCount = 0;
	const roller = createRoller(engine, variables);
	let trivialComparisonDetected = false;

	const formatOutput = (output: string, addStar: boolean) => {
		const formatted =
			addStar && isCurlyBulk
				? output.replace(
						/\[([^\]]+)\]/,
						(_m, content) =>
							`[${content
								.split(",")
								.map((d: string) => `${d.trim()}*`)
								.join(", ")}]`
					)
				: output;
		return curlyCompare
			? formatted.replace(/^([^:]+):/, `$1${curlyCompare.sign}${curlyCompare.value}:`)
			: formatted;
	};

	for (let i = 0; i < numberOfDice; i++) {
		try {
			const rollInstance = roller.roll(diceToRoll);

			if (!trivialComparisonDetected && activeCompare) {
				const { maxTotal, minTotal } = rollInstance;
				trivialComparisonDetected = isTrivialComparison(
					maxTotal,
					minTotal,
					activeCompare
				);
			}

			const rollOutput = rollInstance.present();

			if (explodingSuccess) {
				const successesForRoll = countExplodingSuccesses(
					rollInstance,
					explodingSuccess.sign,
					explodingSuccess.value
				);
				successCount += successesForRoll;

				let formattedRollOutput = rollOutput
					.replace(explodingSuccess.normalizedSegment, explodingSuccess.originalSegment)
					.replace(/=\s*-?\d+(?:\.\d+)?$/, `= ${successesForRoll}`);
				formattedRollOutput = formatOutput(formattedRollOutput, false);
				results.push(formattedRollOutput);
			} else {
				const rollTotal = rollInstance.total;
				const isSuccess = evaluate(
					`${rollTotal}${activeCompare.sign}${activeCompare.value}`
				);

				if (isSuccess) successCount++;
				results.push(formatOutput(rollOutput, isSuccess));
			}
		} catch (error) {
			throw new DiceTypeError(diceToRoll, "roll", error);
		}
	}

	if (explodingSuccess) {
		const signSource = explodingSuccess?.originalDice ?? diceDisplay;
		const explodingMatch = signSource.match(EXPLODING_SUCCESS_REGEX);
		if (explodingMatch) {
			const [, doubledSignRaw, valueStr] = explodingMatch;
			let doubledSign: string;
			if (doubledSignRaw === "!!==") doubledSign = "==";
			else if (doubledSignRaw === "!==") doubledSign = "!==";
			else doubledSign = doubledSignRaw.replace(/^!/, "");

			const signMap: Record<string, Compare["sign"]> = {
				">>": ">",
				"<<": "<",
				">=": ">=",
				"<=": "<=",
				"==": "=",
				"!==": "!=",
				"!!==": "=",
			};
			const mappedSign = signMap[doubledSign];
			const mappedValue = Number.parseFloat(valueStr);

			if (mappedSign && !Number.isNaN(mappedValue)) {
				const resultsString = replaceUnwantedText(results.join("; "));
				const flatValues = resultsString
					.split(";")
					.flatMap((segment) => extractValuesFromOutput(segment));

				if (mappedSign === "!=") {
					const equalsCount = flatValues.filter((val) => val === mappedValue).length;
					successCount = flatValues.length - equalsCount;
				} else {
					successCount = flatValues.filter((val) =>
						matchComparison(mappedSign, val, mappedValue)
					).length;
				}
			}
		}
	}

	if (compare && trivialComparisonDetected) compare.trivial = true;

	const finalDice = isCurlyBulk
		? `{${diceToRoll}${curlyCompare?.sign}${curlyCompare?.value}}`
		: diceToRoll;

	const resultOutput = replaceUnwantedText(results.join("; "), sort);
	const finalTotal = explodingSuccess
		? resultOutput
				.split(";")
				.flatMap((segment) => extractValuesFromOutput(segment))
				.filter((val) =>
					matchComparison(explodingSuccess.sign, val, explodingSuccess.value)
				).length
		: successCount;

	const modificator = getModifier(inlineStatVariables(diceDisplay, variables));

	return {
		dice: explodingSuccess ? diceDisplay : finalDice,
		result: resultOutput,
		comment: comments,
		compare: isCurlyBulk ? undefined : compare,
		modifier: modificator,
		total: finalTotal,
		trivial: trivialComparisonDetected ? true : undefined,
		rolls: roller.history.rolls,
		labels: notationLabels(variables),
	};
}
