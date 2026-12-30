import type { Engine } from "random-js";
import { DiceTypeError } from "../errors";
import type { Compare, ComparedValue, Resultat, SortOrder } from "../interfaces";
import { MAX_BULK_DICE, SIGN_REGEX, SIGN_REGEX_SPACE } from "../interfaces/constant";
import { isNumber, splitDiceComment } from "../utils";
import { inlineStatVariables, type StatVariables } from "../variables";
import { isTrivialComparison } from "./compare";
import {
	countExplodingSuccesses,
	type ExplodingSuccess,
	presentExplodingSuccess,
} from "./exploding";
import { getSortOrder } from "./extract";
import { sortByTotals } from "./replace";
import { createRoller, notationLabels, rollModifier, rollSorted } from "./roller";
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
	variables?: StatVariables,
	sortPool?: SortOrder,
): Resultat {
	const bulkProcessContent = isCurlyBulk ? bulkContent : dice;
	const hash = bulkProcessContent.indexOf("#");
	const diceArray = [
		bulkProcessContent.slice(0, hash),
		bulkProcessContent.slice(hash + 1),
	];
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
			variables,
			sortPool
		);
	}

	const roller = createRoller(engine, variables);

	for (let i = 0; i < numberOfDice; i++) {
		try {
			rollSorted(roller, diceToRoll, sort);
		} catch (error) {
			throw new DiceTypeError(diceToRoll, "roll", error);
		}
	}

	const finalDice = isCurlyBulk ? `{${diceToRoll}}` : diceToRoll;
	const rolls = sortByTotals(
		roller.history.rolls,
		roller.history.rolls.map((rolled) => rolled.total),
		sort,
		sortPool
	);

	return {
		dice: finalDice,
		result: rolls.map((rolled) => rolled.present()).join("; "),
		comment: comments,
		compare: compare ? compare : undefined,
		modifier: firstModifier(roller),
		total: roller.history.total,
		rolls,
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
	variables?: StatVariables,
	sortPool?: SortOrder
): Resultat {
	const results: string[] = [];
	const totals: number[] = [];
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
			const rollInstance = rollSorted(roller, diceToRoll, sort);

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

				results.push(
					formatOutput(
						presentExplodingSuccess(rollOutput, explodingSuccess, successesForRoll),
						false
					)
				);
				totals.push(successesForRoll);
			} else {
				const isSuccess = matchComparison(
					activeCompare.sign,
					rollInstance.total,
					activeCompare.value
				);

				if (isSuccess) successCount++;
				results.push(formatOutput(rollOutput, isSuccess));
				totals.push(rollInstance.total);
			}
		} catch (error) {
			throw new DiceTypeError(diceToRoll, "roll", error);
		}
	}

	if (compare && trivialComparisonDetected) compare.trivial = true;

	const finalDice = isCurlyBulk
		? `{${diceToRoll}${curlyCompare?.sign}${curlyCompare?.value}}`
		: diceToRoll;

	const sorted = sortByTotals(
		results.map((text, i) => ({ text, roll: roller.history.rolls[i] })),
		totals,
		sort,
		sortPool
	);

	return {
		dice: explodingSuccess ? diceDisplay : finalDice,
		result: sorted.map(({ text }) => text).join("; "),
		comment: comments,
		compare: isCurlyBulk ? undefined : compare,
		modifier: firstModifier(roller),
		total: successCount,
		trivial: trivialComparisonDetected ? true : undefined,
		rolls: sorted.map(({ roll }) => roll),
		explodingSuccess,
		labels: notationLabels(variables),
	};
}

function firstModifier(roller: ReturnType<typeof createRoller>) {
	const [first] = roller.history.rolls;
	return first && rollModifier(first);
}
