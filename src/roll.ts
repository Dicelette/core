import type { Roll } from "@dice-roller/rpg-dice-roller";
import { evaluate } from "mathjs";
import type { Engine } from "random-js";

import {
	collectPools,
	compareSignFormule,
	countExplodingSuccesses,
	createRoller,
	DicelettePresenter,
	type ExplodingSuccess,
	extractComparison,
	extractValuesFromOutput,
	fixParenthesis,
	formatComment,
	getCompare,
	getModifier,
	getRollBounds,
	getSortOrder,
	handleBulkRolls,
	handlePitySystem,
	inverseSign,
	isDiceletteComparison,
	isTrivialComparison,
	matchComparison,
	normalizeExplodingSuccess,
	notationLabels,
	prepareDice,
	replaceText,
	replaceUnwantedText,
	resolvedNotation,
	rolledTotal,
	setSortOrder,
	sortSharedResults,
} from "./dice";
import { DEFAULT_ENGINE } from "./engine";
import { DiceTypeError } from "./errors";
import {
	type Compare,
	type ComparedValue,
	OPTIONAL_COMMENT,
	type Resultat,
	type SharedSegment,
	SIGN_REGEX_SPACE,
	SortOrder,
	SYMBOL_DICE,
} from "./interfaces";
import { COMMENT_REGEX, SHARED_VARIABLE } from "./interfaces/constant";
import { isNumber, splitDiceComment } from "./utils";
import { bindStatVariables, inlineStatVariables, type StatVariables } from "./variables";

/** Parses and rolls a dice string, handling shared rolls, bulk rolls, pity, and comparisons.
 * With `variables`, `dice` keeps plain values (safe to roll again) while `rolls` show the stat names. */
export function roll(
	dice: string,
	engine: Engine | null = DEFAULT_ENGINE,
	pity?: boolean,
	sort?: SortOrder,
	comment?: string,
	variables?: StatVariables
): Resultat | undefined {
	const result = rollDice(dice, engine, pity, sort, comment, variables);
	if (result && variables) result.dice = inlineStatVariables(result.dice, variables);
	return result;
}

function rollDice(
	dice: string,
	engine: Engine | null,
	pity?: boolean,
	sort?: SortOrder,
	comment?: string,
	variables?: StatVariables
): Resultat | undefined {
	if (sort === SortOrder.None) sort = undefined;

	const prepared = prepareDice(variables ? bindStatVariables(dice, variables) : dice);
	if (!inlineStatVariables(prepared.dice, variables).includes("d")) return undefined;

	if (prepared.isSharedRoll) {
		return sharedRolls(
			inlineStatVariables(prepared.dice, variables),
			engine,
			pity,
			prepared.explodingSuccess,
			prepared.diceDisplay,
			prepared.isSharedCurly,
			sort
		);
	}

	let processedDice = fixParenthesis(prepared.dice);
	const modificator = getModifier(inlineStatVariables(processedDice, variables));

	// Must extract compare before rolling; skip for curly bulk rolls
	const compareRegex = processedDice.match(SIGN_REGEX_SPACE);
	const isBulk = /\d+?#(.*)/.test(
		prepared.isCurlyBulk ? prepared.bulkContent : processedDice
	);
	let compare: ComparedValue | undefined;
	let comparison: ReturnType<typeof extractComparison>;
	const withComparison = processedDice;
	if (
		compareRegex &&
		!prepared.isCurlyBulk &&
		isDiceletteComparison(processedDice, compareRegex)
	) {
		comparison = isBulk ? undefined : extractComparison(processedDice, compareRegex);
		if (comparison) processedDice = comparison.dice;
		else {
			const compareResult = getCompare(processedDice, compareRegex, engine, pity);
			processedDice = compareResult.dice;
			compare = compareResult.compare;
		}
	}

	let finalDiceDisplay = prepared.diceDisplay;
	if (prepared.isSimpleCurly && !prepared.diceDisplay.startsWith("{")) {
		finalDiceDisplay = `{${prepared.diceDisplay}}`;
	}

	if (isBulk) {
		return handleBulkRolls(
			processedDice,
			prepared.isCurlyBulk,
			prepared.bulkContent,
			compare,
			prepared.explodingSuccess,
			prepared.diceDisplay,
			engine,
			sort,
			variables
		);
	}

	// Standard roll
	const splitResult = splitDiceComment(processedDice);
	const diceBase = comment !== undefined ? processedDice.trimEnd() : splitResult.dice;
	const resolvedComment = comment ?? splitResult.comment;
	const diceWithoutComment = setSortOrder(diceBase, sort);

	let diceRoll: Roll;
	let bounds: Roll | undefined;
	const compared =
		comparison && rollComparison(diceWithoutComment, comparison, engine, variables);
	if (compared) {
		diceRoll = compared.roll;
		compare = compared.compare;
	} else {
		if (comparison && compareRegex)
			compare = getCompare(withComparison, compareRegex, engine, pity).compare;
		try {
			diceRoll = createRoller(engine, variables).roll(diceWithoutComment);
		} catch (error) {
			throw new DiceTypeError(diceWithoutComment, "roll", error);
		}
		bounds = diceRoll;
	}

	if (compare && diceRoll) {
		bounds ??= createRoller(DEFAULT_ENGINE, variables).roll(diceWithoutComment);
		const trivial = isTrivialComparison(bounds.maxTotal, bounds.minTotal, compare);
		compare.trivial = trivial ? true : undefined;
	}

	let rerollCount = 0;
	if (pity && compare) {
		const pityData = handlePitySystem(diceRoll, compare, bounds?.maxTotal ?? null);
		rerollCount = pityData.rerollCount;
		if (rerollCount > 0) {
			diceRoll = pityData.roll;
			if (compared && comparison)
				compare = {
					...treeCompare(diceRoll, comparison, variables),
					trivial: compare.trivial,
				};
		}
	}

	let resultOutput = replaceUnwantedText(diceRoll.present(), sort);

	if (prepared.explodingSuccess) {
		const successes = countExplodingSuccesses(
			diceRoll,
			prepared.explodingSuccess.sign,
			prepared.explodingSuccess.value
		);
		resultOutput = resultOutput
			.replace(/=\s*-?\d+(?:\.\d+)?$/, `= ${successes}`)
			.replace(
				prepared.explodingSuccess.normalizedSegment,
				prepared.explodingSuccess.originalSegment
			);

		if (!resultOutput.length) throw new DiceTypeError(dice, "empty_dice");

		return {
			dice: prepared.isSimpleCurly ? finalDiceDisplay : prepared.diceDisplay,
			result: resultOutput,
			comment: resolvedComment,
			compare: compare ? compare : undefined,
			modifier: modificator,
			total: successes,
			pityLogs: rerollCount > 0 ? rerollCount : undefined,
			trivial: compare?.trivial ? true : undefined,
			rolls: [diceRoll],
			labels: notationLabels(variables),
		};
	}

	return {
		dice: prepared.isSimpleCurly ? finalDiceDisplay : processedDice,
		result: resultOutput,
		comment: resolvedComment,
		compare: compare ? compare : undefined,
		modifier: modificator,
		total: rolledTotal(diceRoll),
		pityLogs: rerollCount > 0 ? rerollCount : undefined,
		trivial: compare?.trivial ? true : undefined,
		rolls: [diceRoll],
		labels: notationLabels(variables),
	};
}

/** Rolls `dice <sign> expression` as one library comparison; undefined when the library can't read it. */
function rollComparison(
	dice: string,
	comparison: NonNullable<ReturnType<typeof extractComparison>>,
	engine: Engine | null,
	variables?: StatVariables
): { roll: Roll; compare: ComparedValue } | undefined {
	const { sign, expression } = comparison;
	if (!expression) return undefined;
	let comparisonRoll: Roll;
	try {
		comparisonRoll = createRoller(engine, variables).roll(
			`${dice} ${sign === "==" ? "=" : sign} ${expression}`
		);
	} catch {
		return undefined;
	}
	if (comparisonRoll.result.type !== "comparison") return undefined;
	return {
		roll: comparisonRoll,
		compare: treeCompare(comparisonRoll, comparison, variables),
	};
}

/** `Resultat.compare` read from the right side of a library comparison. */
function treeCompare(
	roll: Roll,
	{ sign, expression }: NonNullable<ReturnType<typeof extractComparison>>,
	variables?: StatVariables
): ComparedValue {
	if (roll.result.type !== "comparison") throw new DiceTypeError(expression, "roll");
	const right = roll.result.right;
	const compare: ComparedValue = { sign, value: right.value };
	if (collectPools(right).length) {
		compare.originalDice = expression;
		compare.rollValue = new DicelettePresenter(notationLabels(variables)).side(
			right,
			expression
		);
	} else if (!isNumber(expression)) compare.rollValue = expression;
	return compare;
}

function sharedRolls(
	dice: string,
	engine: Engine | null = DEFAULT_ENGINE,
	pity?: boolean,
	explodingSuccessMain?: ExplodingSuccess,
	diceDisplay?: string,
	isSharedCurly?: boolean,
	sort?: SortOrder
): Resultat | undefined {
	// Detect it if the caller didn't already provide it
	if (!explodingSuccessMain)
		explodingSuccessMain = normalizeExplodingSuccess(dice.split(";")[0] ?? dice);

	if (explodingSuccessMain) {
		// Normalize for internal processing; original is kept separately for display
		dice = dice.replace(explodingSuccessMain.originalSegment, "!");
	}
	if (dice.match(/\d+?#(.*?)/))
		throw new DiceTypeError(
			dice,
			"noBulkRoll",
			"bulk roll are not allowed in shared rolls"
		);
	const results = [];
	const mainComment =
		/\s+#(?<comment>.*)/.exec(dice)?.groups?.comment?.trimEnd() ?? undefined;
	const split = dice.split(";");
	const displayDice = diceDisplay ?? explodingSuccessMain?.originalDice ?? split[0];
	let diceMain = fixParenthesis(split[0]);
	// Comments must be captured and stripped before hidden-dice detection below,
	// so parentheses inside a comment aren't mistaken for a hidden roll
	const commentsRegex = /\[(?<comments>.*?)\]/gi;
	const comments = formatComment(diceMain);
	const diceMainWithoutComments = diceMain.replace(commentsRegex, "").trim();
	const toHideRegex = /\((?<dice>[^)]+)\)/;
	const toHide = toHideRegex.exec(diceMainWithoutComments)?.groups;
	let hidden = false;
	if (toHide?.dice) {
		diceMain = toHide.dice;
		hidden = true;
	} else if (toHide) {
		diceMain = "1d1";
		hidden = true;
	} else {
		diceMain = diceMainWithoutComments;
	}
	// diceMain's sort order applies to the whole shared roll
	const sortFromMain = getSortOrder(diceMain);
	const rollBounds = getRollBounds(diceMain, engine);
	let diceResult = roll(diceMain, engine, pity, sort);
	if (!diceResult?.total) {
		if (hidden) {
			diceResult = roll(fixParenthesis(split[0]), engine, pity, sort);
			hidden = false;
		} else return undefined;
	}
	if (!diceResult?.total) return undefined;

	// Double-sign exploding: recompute successes from the first segment's output
	if (explodingSuccessMain && diceResult.result) {
		const values = extractValuesFromOutput(diceResult.result);
		diceResult.total = values.filter((v) =>
			matchComparison(explodingSuccessMain!.sign, v, explodingSuccessMain!.value)
		).length;
	}
	let aggregatedCompare = diceResult.compare;
	let hasTrivialComparison = diceResult.compare?.trivial === true;
	results.push(`※ ${comments}${diceResult.result}`);
	const segments: SharedSegment[] = [
		{
			symbol: "※",
			comment: comments,
			total: diceResult.total,
			roll: explodingSuccessMain ? undefined : diceResult.rolls?.[0],
			compare: diceResult.compare,
		},
	];
	const mainRoll = segments[0].roll;
	const sharedLabel = `[${(mainRoll && resolvedNotation(mainRoll)) ?? diceResult.dice.replace(COMMENT_REGEX, "")}]`;
	let total = diceResult.total;
	diceResult.comment = mainComment;
	if (!total) {
		return {
			dice: displayDice,
			result: sortSharedResults(results.join(";"), sortFromMain),
			comment: mainComment,
			compare: aggregatedCompare,
			modifier: diceResult.modifier,
			total,
			trivial: hasTrivialComparison ? true : undefined,
		};
	}
	for (let element of split.slice(1)) {
		const comment = formatComment(element);
		element = element
			.replaceAll(commentsRegex, "")
			.trim()
			.replaceAll(OPTIONAL_COMMENT, "")
			.trim();
		if (!element.length) continue;
		const toRoll = element.replace(SYMBOL_DICE, `${diceResult.total}`);
		const compareRegex = toRoll.match(SIGN_REGEX_SPACE);
		if (compareRegex) {
			if (isSharedCurly) {
				// Curly shared rolls show a success count, not comparison details
				const compareResult = compareSignFormule(
					toRoll,
					compareRegex,
					element,
					diceResult,
					engine,
					pity,
					rollBounds
				);
				const { diceAll } = replaceText(element, diceResult.total, diceResult.dice);
				let successCount = 0;
				try {
					const evaluated = evaluate(toRoll);
					successCount = evaluated ? 1 : 0;
				} catch (error) {
					// Fall back to roll() if evaluate() fails
					const evaluated = roll(toRoll, engine, pity) as Resultat | undefined;
					successCount = (evaluated?.total ?? 0) ? 1 : 0;
				}
				results.push(`※ ${comment}${diceAll}: ${successCount}`);
				segments.push({ symbol: "※", comment, total: successCount });
				total += successCount;
				if (!aggregatedCompare && compareResult.compare)
					aggregatedCompare = compareResult.compare;
				if (compareResult.trivial) hasTrivialComparison = true;
			} else {
				const compared = rollSharedComparison(
					element,
					toRoll,
					compareRegex,
					diceResult.total,
					sharedLabel,
					engine,
					pity,
					rollBounds
				);
				if (compared) {
					results.push(compared.text);
					segments.push({ ...compared.segment, comment });
					if (!aggregatedCompare) aggregatedCompare = compared.segment.compare;
					if (compared.trivial) hasTrivialComparison = true;
					continue;
				}
				const compareResult = compareSignFormule(
					toRoll,
					compareRegex,
					element,
					diceResult,
					engine,
					pity,
					rollBounds
				);
				results.push(compareResult.results);
				segments.push({
					symbol: compareResult.results.startsWith("✓") ? "✓" : "✕",
					comment,
				});
				if (!aggregatedCompare && compareResult.compare)
					aggregatedCompare = compareResult.compare;
				if (compareResult.trivial) hasTrivialComparison = true;
			}
		} else {
			const { formule, diceAll } = replaceText(
				element,
				diceResult.total,
				diceResult.dice
			);

			try {
				const evaluated = evaluate(toRoll);
				results.push(`◈ ${comment}${diceAll}: ${formule} = ${evaluated}`);
				total += Number.parseInt(evaluated, 10);
				segments.push({
					symbol: "◈",
					comment,
					total: Number(evaluated),
					roll: rollSharedFormula(element, diceResult.total, sharedLabel, engine),
				});
			} catch (error) {
				const sharedRoll = rollSharedFormula(
					element,
					diceResult.total,
					sharedLabel,
					engine
				);
				if (sharedRoll) {
					results.push(`◈ ${comment}${sharedRoll.present()}`);
					segments.push({
						symbol: "◈",
						comment,
						total: sharedRoll.total,
						roll: sharedRoll,
					});
					total += sharedRoll.total;
					continue;
				}
				const evaluated = roll(toRoll, engine, pity);
				if (evaluated) {
					results.push(
						`◈ ${comment}${diceAll}: ${evaluated.result.split(":").slice(1).join(":")}`
					);
					if (!aggregatedCompare && evaluated.compare)
						aggregatedCompare = evaluated.compare;
					if (evaluated.compare?.trivial) hasTrivialComparison = true;
					segments.push({ symbol: "◈", comment, total: evaluated.total ?? 0 });
				} else throw new DiceTypeError(element, "roll", error);
				total += evaluated.total ?? 0;
			}
		}
	}
	// Hidden rolls add a dummy first entry; drop it
	if (hidden) {
		results.shift();
		segments.shift();
	}
	return {
		dice: displayDice,
		result: sortSharedResults(results.join(";"), sortFromMain),
		// Sorting reorders `result`, so segments would no longer line up
		segments: sortFromMain ? undefined : segments,
		labels: { [SHARED_VARIABLE]: sharedLabel },
		comment: mainComment,
		compare:
			hasTrivialComparison && aggregatedCompare
				? { ...aggregatedCompare, trivial: true }
				: aggregatedCompare,
		modifier: diceResult.modifier,
		total,
		trivial: hasTrivialComparison ? true : undefined,
	};
}

/** Rolls a dice-free shared segment (`&+3`) so presenters can show `[1d20+2]+3` / `[13]+3`. */
function rollSharedFormula(
	element: string,
	sharedTotal: number,
	label: string,
	engine: Engine | null
): Roll | undefined {
	try {
		return createRoller(engine, {
			data: { [SHARED_VARIABLE]: sharedTotal },
			labels: { [SHARED_VARIABLE]: label },
		}).roll(element.replaceAll(SYMBOL_DICE, `$${SHARED_VARIABLE}`));
	} catch {
		return undefined;
	}
}

/** Rolls a compared shared segment (`&+1d6>=12`) once, from the same roll as its segment. */
function rollSharedComparison(
	element: string,
	toRoll: string,
	compareRegex: RegExpMatchArray,
	sharedTotal: number,
	label: string,
	engine: Engine | null,
	pity?: boolean,
	mainBounds?: { min: number; max: number }
) {
	const { compare } = getCompare(toRoll, compareRegex, engine, pity);
	const sharedRoll = rollSharedFormula(
		element.replace(SIGN_REGEX_SPACE, ""),
		sharedTotal,
		label,
		engine
	);
	if (!compare || !sharedRoll) return undefined;
	const success = matchComparison(compare.sign, sharedRoll.total, compare.value);
	const sign = success ? compare.sign : inverseSign(compare.sign);
	return {
		text: `${success ? "✓" : "✕"} ${withComparison(sharedRoll.present(), compare)}${sign}${compare.value}`,
		// Dice-free segments only vary with the main roll
		trivial:
			sharedRoll.minTotal !== sharedRoll.maxTotal
				? isTrivialComparison(sharedRoll.maxTotal, sharedRoll.minTotal, compare)
				: !!mainBounds && isTrivialComparison(mainBounds.max, mainBounds.min, compare),
		segment: {
			symbol: success ? "✓" : "✕",
			total: sharedRoll.total,
			roll: sharedRoll,
			compare,
		} satisfies Omit<SharedSegment, "comment">,
	};
}

/** `N: D = T` → `N>5: D>5 = T`, the text format of compared segments. */
function withComparison(text: string, compare: Compare) {
	const cmp = `${compare.sign}${compare.value}`;
	const colon = text.indexOf(": ");
	const equal = text.lastIndexOf(" = ");
	return `${text.slice(0, colon)}${cmp}: ${text.slice(colon + 2, equal)}${cmp}${text.slice(equal)}`;
}

export function replaceInFormula(
	element: string,
	diceResult: Resultat,
	compareResult: { dice: string; compare: Compare | undefined },
	res: boolean,
	engine: Engine | null = DEFAULT_ENGINE,
	pity?: boolean
) {
	const { formule, diceAll } = replaceText(
		element,
		diceResult.total ?? 0,
		diceResult.dice
	);
	const validSign = res ? "✓" : "✕";
	const invertedSign = res
		? compareResult.compare!.sign
		: inverseSign(compareResult.compare!.sign);
	let evaluateRoll: unknown;
	try {
		evaluateRoll = evaluate(compareResult.dice);
		return `${validSign} ${diceAll}: ${formule} = ${evaluateRoll}${invertedSign}${compareResult.compare?.value}`;
	} catch (error) {
		const evaluateRoll = roll(compareResult.dice, engine, pity) as Resultat | undefined;
		if (evaluateRoll)
			return `${validSign} ${diceAll}: ${evaluateRoll.result.split(":").splice(1).join(":")}`;

		return `${validSign} ${diceAll}: ${formule} = ${evaluateRoll}${invertedSign}${compareResult.compare?.value}`;
	}
}
