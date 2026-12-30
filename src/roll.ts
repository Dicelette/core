import type { Roll } from "@dice-roller/rpg-dice-roller";
import type { Engine } from "random-js";
import {
	collectPools,
	compareSignFormule,
	countExplodingSuccesses,
	createRoller,
	DicelettePresenter,
	type ExplodingSuccess,
	extractComparison,
	fixParenthesis,
	formatComment,
	getCompare,
	getSortOrder,
	handleBulkRolls,
	handlePitySystem,
	hasIntegerOutcomes,
	inverseSign,
	isComparisonNotation,
	isDiceletteComparison,
	isTrivialComparison,
	matchComparison,
	normalizeExplodingSuccess,
	notationLabels,
	prepareDice,
	presentExplodingSuccess,
	replaceText,
	resolvedNotation,
	rolledTotal,
	rollModifier,
	rollSorted,
	rollSummary,
	sortByTotals,
} from "./dice";
import { DEFAULT_ENGINE } from "./engine";
import { DiceTypeError } from "./errors";
import {
	BULK_PREFIX,
	COMMENT_REGEX,
	type Compare,
	type ComparedValue,
	OPTIONAL_COMMENT,
	type Resultat,
	SHARED_VARIABLE,
	type SharedSegment,
	SIGN_REGEX_SPACE,
	SortOrder,
	SYMBOL_DICE,
} from "./interfaces";
import { evaluate } from "./math";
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
	variables?: StatVariables,
	sortPool?: SortOrder
): Resultat | undefined {
	const result = rollDice(dice, engine, pity, sort, comment, variables, sortPool);
	if (result && variables) result.dice = inlineStatVariables(result.dice, variables);
	return result;
}

function rollDice(
	dice: string,
	engine: Engine | null,
	pity?: boolean,
	sort?: SortOrder,
	comment?: string,
	variables?: StatVariables,
	sortPool?: SortOrder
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
			sort,
			sortPool
		);
	}

	let processedDice = fixParenthesis(prepared.dice);

	// Must extract compare before rolling; skip for curly bulk rolls
	const compareRegex = processedDice.match(SIGN_REGEX_SPACE);
	const isBulk = BULK_PREFIX.test(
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
			variables,
			sortPool
		);
	}

	// Standard roll
	const splitResult = splitDiceComment(processedDice);
	const diceBase = comment !== undefined ? processedDice.trimEnd() : splitResult.dice;
	const resolvedComment = comment ?? splitResult.comment;
	const diceWithoutComment = diceBase;

	let diceRoll: Roll;
	const compared =
		comparison && rollComparison(diceWithoutComment, comparison, engine, sort, variables);
	if (compared) {
		diceRoll = compared.roll;
		compare = compared.compare;
	} else {
		if (comparison && compareRegex)
			compare = getCompare(withComparison, compareRegex, engine, pity).compare;
		try {
			diceRoll = rollSorted(createRoller(engine, variables), diceWithoutComment, sort);
		} catch (error) {
			throw new DiceTypeError(diceWithoutComment, "roll", error);
		}
	}

	const bounds = compare ? rollSummary(diceRoll) : undefined;
	// A rolled threshold changes from one roll to another: one draw can't make it trivial.
	if (compare && bounds && !compare.originalDice)
		compare.trivial = isTrivialComparison(bounds.max, bounds.min, compare) || undefined;

	let rerollCount = 0;
	if (pity && compare) {
		// A rolled right side changes on reroll: its first value can't rule a success out.
		const pityData = handlePitySystem(
			diceRoll,
			compare,
			compared && compare.originalDice ? null : (bounds ?? null)
		);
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

	let resultOutput = diceRoll.present();

	if (prepared.explodingSuccess) {
		const successes = countExplodingSuccesses(
			diceRoll,
			prepared.explodingSuccess.sign,
			prepared.explodingSuccess.value
		);
		resultOutput = presentExplodingSuccess(
			resultOutput,
			prepared.explodingSuccess,
			successes
		);

		if (!resultOutput.length) throw new DiceTypeError(dice, "empty_dice");

		return {
			dice: prepared.isSimpleCurly ? finalDiceDisplay : prepared.diceDisplay,
			result: resultOutput,
			comment: resolvedComment,
			compare: compare ? compare : undefined,
			modifier: rollModifier(diceRoll),
			total: successes,
			pityLogs: rerollCount > 0 ? rerollCount : undefined,
			trivial: compare?.trivial ? true : undefined,
			rolls: [diceRoll],
			explodingSuccess: prepared.explodingSuccess,
			labels: notationLabels(variables),
		};
	}

	return {
		dice: prepared.isSimpleCurly ? finalDiceDisplay : processedDice,
		result: resultOutput,
		comment: resolvedComment,
		compare: compare ? compare : undefined,
		modifier: rollModifier(diceRoll),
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
	sort?: SortOrder,
	variables?: StatVariables
): { roll: Roll; compare: ComparedValue } | undefined {
	const { sign, expression } = comparison;
	if (!expression) return undefined;
	const notation = `${dice} ${sign === "==" ? "=" : sign} ${expression}`;
	if (!isComparisonNotation(notation)) return undefined;
	let comparisonRoll: Roll;
	try {
		comparisonRoll = rollSorted(createRoller(engine, variables), notation, sort);
	} catch (error) {
		throw new DiceTypeError(notation, "roll", error);
	}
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
	sort?: SortOrder,
	sortPool?: SortOrder
): Resultat | undefined {
	if (dice.split(";").some((segment) => BULK_PREFIX.test(segment)))
		throw new DiceTypeError(
			dice,
			"noBulkRoll",
			"bulk roll are not allowed in shared rolls"
		);
	const results = [];
	const mainComment =
		/\s+#(?<comment>.*)/.exec(dice)?.groups?.comment?.trimEnd() ?? undefined;
	const split = dice.split(";");
	const displayDice = diceDisplay ?? split[0];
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
	// Same precedence as bulk rolls: the `sort` option, then diceMain's own order
	const sortShared = sort ?? getSortOrder(diceMain);
	const sortSegments = sortPool ?? sortShared;
	let diceResult = roll(diceMain, engine, pity, sort);
	if (diceResult?.total === undefined) {
		if (hidden) {
			diceResult = roll(fixParenthesis(split[0]), engine, pity, sort);
			hidden = false;
		} else return undefined;
	}
	if (diceResult?.total === undefined) return undefined;
	const summary = diceResult.rolls?.[0] && rollSummary(diceResult.rolls[0]);
	const mainRollTree = diceResult.rolls?.[0];
	const rollBounds =
		summary?.min != null && summary.max != null
			? {
					min: summary.min,
					max: summary.max,
					integer: !!mainRollTree && hasIntegerOutcomes(mainRollTree.expression),
				}
			: undefined;

	// Double-sign exploding: the segment total is its number of successes
	if (explodingSuccessMain && mainRollTree) {
		diceResult.total = countExplodingSuccesses(
			mainRollTree,
			explodingSuccessMain.sign,
			explodingSuccessMain.value
		);
		diceResult.result = presentExplodingSuccess(
			diceResult.result,
			explodingSuccessMain,
			diceResult.total
		);
	}
	let aggregatedCompare = diceResult.compare;
	let hasTrivialComparison = diceResult.compare?.trivial === true;
	results.push(`※ ${comments}${diceResult.result}`);
	const segments: SharedSegment[] = [
		{
			index: 0,
			symbol: "※",
			comment: comments,
			total: diceResult.total,
			roll: diceResult.rolls?.[0],
			compare: diceResult.compare,
			explodingSuccess: explodingSuccessMain,
		},
	];
	const mainRoll = segments[0].roll;
	const sharedLabel = `[${(mainRoll && resolvedNotation(mainRoll)) ?? diceResult.dice.replace(COMMENT_REGEX, "")}]`;
	let total = diceResult.total;
	diceResult.comment = mainComment;
	for (let index = 1; index < split.length; index++) {
		let element = split[index];
		const comment = formatComment(element);
		element = element
			.replaceAll(commentsRegex, "")
			.trim()
			.replaceAll(OPTIONAL_COMMENT, "")
			.trim();
		if (!element.length) continue;
		const exploding = rollSharedExploding(element, engine, sort);
		if (exploding) {
			results.push(`◈ ${comment}${exploding.text}`);
			segments.push({ ...exploding.segment, index, comment });
			total += exploding.segment.total;
			continue;
		}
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
					const evaluated = roll(toRoll, engine, pity, sort) as Resultat | undefined;
					successCount = (evaluated?.total ?? 0) ? 1 : 0;
				}
				results.push(`※ ${comment}${diceAll}: ${successCount}`);
				segments.push({ index, symbol: "※", comment, total: successCount });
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
					rollBounds,
					sort
				);
				if (compared) {
					results.push(compared.text);
					segments.push({ ...compared.segment, index, comment });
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
					index,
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
				total += Number(evaluated);
				segments.push({
					index,
					symbol: "◈",
					comment,
					total: Number(evaluated),
					roll: rollSharedFormula(element, diceResult.total, sharedLabel, engine, sort),
				});
			} catch (error) {
				const sharedRoll = rollSharedFormula(
					element,
					diceResult.total,
					sharedLabel,
					engine,
					sort
				);
				if (sharedRoll) {
					results.push(`◈ ${comment}${sharedRoll.present()}`);
					segments.push({
						index,
						symbol: "◈",
						comment,
						total: sharedRoll.total,
						roll: sharedRoll,
					});
					total += sharedRoll.total;
					continue;
				}
				const evaluated = roll(toRoll, engine, pity, sort);
				if (evaluated) {
					results.push(
						`◈ ${comment}${diceAll}: ${evaluated.result.split(":").slice(1).join(":")}`
					);
					if (!aggregatedCompare && evaluated.compare)
						aggregatedCompare = evaluated.compare;
					if (evaluated.compare?.trivial) hasTrivialComparison = true;
					segments.push({
						index,
						symbol: "◈",
						comment,
						total: evaluated.total ?? 0,
					});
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
	// The main roll stays first: the other segments refer to it
	const shared = results.map((text, i) => [text, segments[i]] as const);
	const main = hidden ? [] : shared.splice(0, 1);
	const sortedShared = [
		...main,
		...sortByTotals(
			shared,
			shared.map(([, segment]) => segment.total),
			sortShared,
			sortPool
		),
	];
	const isSorted = sortSegments !== undefined && sortSegments !== SortOrder.None;
	return {
		dice: displayDice,
		result: sortedShared.map(([text]) => text).join(isSorted ? "; " : ";"),
		segments: sortedShared.map(([, segment]) => segment),
		labels: { [SHARED_VARIABLE]: sharedLabel },
		explodingSuccess: hidden ? undefined : explodingSuccessMain,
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
	engine: Engine | null,
	sort?: SortOrder
): Roll | undefined {
	try {
		const roller = createRoller(engine, {
			data: { [SHARED_VARIABLE]: sharedTotal },
			labels: { [SHARED_VARIABLE]: label },
		});
		return rollSorted(
			roller,
			element.replaceAll(SYMBOL_DICE, `$${SHARED_VARIABLE}`),
			sort
		);
	} catch {
		return undefined;
	}
}

/** Rolls an exploding-success shared segment (`4d6!>>4`): its total is its number of successes. */
function rollSharedExploding(element: string, engine: Engine | null, sort?: SortOrder) {
	const explodingSuccess = normalizeExplodingSuccess(element);
	if (
		!explodingSuccess ||
		element.includes(SYMBOL_DICE) ||
		SIGN_REGEX_SPACE.test(explodingSuccess.dice)
	)
		return undefined;
	const sharedRoll = rollSharedFormula(explodingSuccess.dice, 0, "", engine, sort);
	if (!sharedRoll) return undefined;
	const total = countExplodingSuccesses(
		sharedRoll,
		explodingSuccess.sign,
		explodingSuccess.value
	);
	return {
		text: presentExplodingSuccess(sharedRoll.present(), explodingSuccess, total),
		segment: {
			symbol: "◈",
			total,
			roll: sharedRoll,
			explodingSuccess,
		} satisfies Omit<SharedSegment, "comment" | "index">,
	};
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
	mainBounds?: SharedBounds,
	sort?: SortOrder
) {
	const { compare } = getCompare(toRoll, compareRegex, engine, pity);
	let sharedRoll = rollSharedFormula(
		element.replace(SIGN_REGEX_SPACE, ""),
		sharedTotal,
		label,
		engine,
		sort
	);
	if (!compare || !sharedRoll) return undefined;
	// Dice on the shared side (`&+1d2>=3`) are rerolled on failure, like a standard roll.
	if (pity)
		sharedRoll = handlePitySystem(sharedRoll, compare, {
			min: sharedRoll.minTotal,
			max: sharedRoll.maxTotal,
		}).roll;
	const success = matchComparison(compare.sign, sharedRoll.total, compare.value);
	const sign = success ? compare.sign : inverseSign(compare.sign);
	return {
		text: `${success ? "✓" : "✕"} ${withComparison(sharedRoll.present(), compare)}${sign}${compare.value}`,
		trivial: sharedTrivial(element.replace(SIGN_REGEX_SPACE, ""), compare, mainBounds),
		segment: {
			symbol: success ? "✓" : "✕",
			total: sharedRoll.total,
			roll: sharedRoll,
			compare,
		} satisfies Omit<SharedSegment, "comment" | "index">,
	};
}

/** Most main roll values checked for a shared comparison's triviality. */
const MAX_TRIVIAL_SAMPLES = 100;

type SharedBounds = { min: number; max: number; integer: boolean };

/** Whether a shared comparison can't vary: the formula's bounds over every integer main value
 * (default engine, so seeded rolls are untouched). False when the main roll can give a fraction,
 * or its range is unknown, unsafe or too wide. */
function sharedTrivial(
	formula: string,
	compare: Compare,
	mainBounds?: SharedBounds
): boolean {
	if (!mainBounds?.integer) return false;
	const { min, max } = mainBounds;
	if (
		!Number.isSafeInteger(min) ||
		!Number.isSafeInteger(max) ||
		max - min >= MAX_TRIVIAL_SAMPLES
	)
		return false;
	let low = Number.POSITIVE_INFINITY;
	let high = Number.NEGATIVE_INFINITY;
	for (let offset = 0; offset <= max - min; offset++) {
		const rolled = rollSharedFormula(formula, min + offset, "", null);
		if (rolled?.minTotal == null || rolled.maxTotal == null) return false;
		low = Math.min(low, rolled.minTotal);
		high = Math.max(high, rolled.maxTotal);
	}
	return isTrivialComparison(high, low, compare);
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
