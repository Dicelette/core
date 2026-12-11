import { evaluate } from "mathjs";
import { FormulaError } from "../errors";
import {
	DETECT_CRITICAL_ALL,
	DICE_NOTATION,
	FORMULA_BLOCK,
	REMOVER_PATTERN,
	TEMPLATE_DOLLAR,
} from "../interfaces/constant";
import { roll } from "../roll";
import { bindStatVariables, type StatVariables } from "../variables";
import { findBestStatMatch } from "./similarity";

/** Handles tokens like `1dstat`/`dstat`; returns the replacement (e.g. `1d6`) or null. */
function handleDiceAfterD(
	tokenStd: string,
	normalizedStats: Map<string, [string, number]>
): string | null {
	const diceMatch = /^(\d*)d(.+)$/i.exec(tokenStd);
	if (!diceMatch) return null;
	const diceCount = diceMatch[1] || "";
	const afterD = diceMatch[2];
	const bestMatch = findBestStatMatch(afterD, normalizedStats, 1);
	if (bestMatch) {
		const [, value] = bestMatch;
		return `${diceCount}d${value.toString()}`;
	}
	return null;
}

/** Replaces a stat-name token through `replace`, or returns it unchanged if no match. */
function handleSimpleToken(
	tokenStd: string,
	token: string,
	normalizedStats: Map<string, [string, number]>,
	minThreshold: number,
	replace: StatReplacer
): string {
	const bestMatch = findBestStatMatch(tokenStd, normalizedStats, minThreshold);
	if (bestMatch) return replace(...bestMatch);
	return token;
}

type StatReplacer = (name: string, value: number) => string;

/** Replaces stat names in the dice string with their values, then evaluates any `{{formula}}`. */
export function generateStatsDice(
	originalDice: string,
	stats?: Record<string, number>,
	minThreshold = 0.6,
	dollarValue?: string
) {
	let dice = replaceStatTokens(originalDice, stats, minThreshold, (_, value) =>
		value.toString()
	);
	if (dollarValue) dice = dice.replaceAll(TEMPLATE_DOLLAR, dollarValue);
	return replaceFormulaInDice(dice);
}

/** Same as `generateStatsDice`, but stats become library `$key` variables (inlined where the library can't read them). */
export function generateStatsVariables(
	originalDice: string,
	variables: StatVariables,
	minThreshold = 0.6,
	dollarValue?: string
) {
	let dice = replaceStatTokens(
		originalDice,
		variables.data,
		minThreshold,
		(key) => `$${key}`
	);
	if (dollarValue) dice = dice.replaceAll(TEMPLATE_DOLLAR, dollarValue);
	return replaceFormulaInDice(bindStatVariables(dice, variables));
}

function replaceStatTokens(
	originalDice: string,
	stats: Record<string, number> | undefined,
	minThreshold: number,
	replace: StatReplacer
) {
	let dice = originalDice.standardize();
	if (stats && Object.keys(stats).length > 0) {
		const normalizedStats = new Map<string, [string, number]>();
		for (const [key, value] of Object.entries(stats)) {
			const normalized = key.standardize();
			normalizedStats.set(normalized, [key, value]);
		}
		const partsRegex = /(\[[^\]]+])|([^[]+)/g;
		let result = "";
		let match: RegExpExecArray | null;
		// biome-ignore lint/suspicious/noAssignInExpressions: best way to regex in a loop
		while ((match = partsRegex.exec(dice)) !== null) {
			const insideBrackets = match[1];
			const outsideText = match[2];
			if (insideBrackets) {
				result += insideBrackets;
				continue;
			}
			if (!outsideText) {
				continue;
			}
			const tokenRegex = /(\$\$[\p{L}\p{N}_]+|\$?[\p{L}\p{N}_.]+)/gu;
			let lastIndex = 0;
			let tokenMatch: RegExpExecArray | null;
			// biome-ignore lint/suspicious/noAssignInExpressions: best way to regex in a loop
			while ((tokenMatch = tokenRegex.exec(outsideText)) !== null) {
				result += outsideText.slice(lastIndex, tokenMatch.index);
				const token = tokenMatch[0];
				if (token.startsWith("$$")) {
					result += token;
					lastIndex = tokenRegex.lastIndex;
					continue;
				}
				const tokenHasDollar = token.startsWith("$");
				const tokenForCompare = tokenHasDollar ? token.slice(1) : token;
				const tokenStd = tokenForCompare.standardize();

				const diceReplacement = handleDiceAfterD(tokenStd, normalizedStats);
				if (diceReplacement) {
					result += diceReplacement;
					lastIndex = tokenRegex.lastIndex;
					continue;
				}

				result += handleSimpleToken(
					tokenStd,
					token,
					normalizedStats,
					minThreshold,
					replace
				);
				lastIndex = tokenRegex.lastIndex;
			}
			result += outsideText.slice(lastIndex);
		}
		dice = result;
	}
	return dice;
}

/** Rolls each unique dice notation (e.g. `1d6`) in a formula once, reusing the value for repeats. */
function rollDiceInFormula(formulae: string): string {
	const diceMap = new Map<string, string>();
	return formulae.replace(DICE_NOTATION, (match) => {
		const key = match.toLowerCase();
		if (!diceMap.has(key)) {
			const rollResult = roll(match);
			if (rollResult?.total) diceMap.set(key, rollResult.total.toString());
		}
		return diceMap.get(key)!;
	});
}

/** Evaluates `{{formula}}` blocks in the dice string and replaces them with their result. */
export function replaceFormulaInDice(dice: string) {
	const formula = new RegExp(FORMULA_BLOCK);
	let match: RegExpExecArray | null;
	let modifiedDice = dice;
	// biome-ignore lint/suspicious/noAssignInExpressions: best way to regex in a loop
	while ((match = formula.exec(dice)) !== null) {
		const [block, formulae] = match;
		let result: string | undefined;
		try {
			result = new RegExp(REMOVER_PATTERN.CRITICAL_BLOCK.source).test(formulae)
				? evaluateFormulaWithCriticals(formulae)
				: evaluate(rollDiceInFormula(formulae)).toString();
		} catch (error) {
			throw new FormulaError(block, "replaceFormulasInDice", error);
		}
		if (result === undefined) throw new FormulaError(block, "replaceFormulasInDice");
		modifiedDice = modifiedDice.replace(block, () => result);
	}

	return cleanedDice(modifiedDice);
}

/** Evaluates a `{{formula}}` block holding `{cs:…}`/`{cf:…}` blocks (`$>=85?69{cs:<=5+($-85)}:$`).
 * In a ternary, only the criticals of the taken branch are kept. Undefined if it can't be evaluated yet. */
export function evaluateFormulaWithCriticals(formula: string): string | undefined {
	const rolled = rollDiceInFormula(formula);
	const criticals: { block: string; at: number }[] = [];
	let removed = 0;
	const cleaned = rolled.replace(REMOVER_PATTERN.CRITICAL_BLOCK, (block, ...args) => {
		const offset = args.at(-2) as number;
		criticals.push({ block: evaluateCritical(block), at: offset - removed });
		removed += block.length;
		return "";
	});
	try {
		const value = evaluate(cleaned);
		const ternary = topLevelTernary(cleaned);
		const kept = ternary
			? criticals.filter(({ at }) => {
					if (at <= ternary.question) return true;
					const taken = evaluate(cleaned.slice(0, ternary.question)) ? "true" : "false";
					return (at <= ternary.colon ? "true" : "false") === taken;
				})
			: criticals;
		return `${value}${kept.map(({ block }) => block).join("")}`;
	} catch {
		return undefined;
	}
}

function evaluateCritical(block: string) {
	const parsed = DETECT_CRITICAL_ALL.exec(block);
	if (!parsed) return block;
	const [, prefix, operator, expression] = parsed;
	try {
		return `${prefix}${operator}${evaluate(expression)}}`;
	} catch {
		return block;
	}
}

/** Positions of the outermost `?` and its `:`, ignoring parentheses and nested ternaries. */
function topLevelTernary(
	formula: string
): { question: number; colon: number } | undefined {
	let depth = 0;
	let nested = 0;
	let question = -1;
	for (let i = 0; i < formula.length; i++) {
		const char = formula[i];
		if (char === "(") depth++;
		else if (char === ")") depth--;
		else if (depth > 0) continue;
		else if (char === "?") {
			if (question === -1) question = i;
			else nested++;
		} else if (char === ":" && question !== -1) {
			if (nested === 0) return { question, colon: i };
			nested--;
		}
	}
	return undefined;
}

/** Normalizes sign runs: `++`→`+`, `+-`→`-`, `--`→`+`. */
function cleanedDice(dice: string) {
	return dice
		.replaceAll("+-", "-")
		.replaceAll("--", "+")
		.replaceAll("++", "+")
		.replaceAll("=>", ">=")
		.replaceAll("=<", "<=")
		.trimEnd();
}
