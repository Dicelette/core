import { FormulaError } from "../errors";
import {
	DETECT_CRITICAL_ALL,
	DICE_NOTATION,
	EXPONENT_MANTISSA,
	FORMULA_BLOCK,
	REMOVER_PATTERN,
	TEMPLATE_DOLLAR,
} from "../interfaces/constant";
import { evaluate } from "../math";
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
			result = criticalBlock().test(formulae)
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
 * Only the criticals of the evaluated branches are kept, through parentheses and nested ternaries.
 * Undefined if it can't be evaluated yet. */
export function evaluateFormulaWithCriticals(formula: string): string | undefined {
	const criticals: string[] = [];
	const evaluated = new Set<number>();
	// mathjs only evaluates the taken branch of a ternary: each block wraps its operand to report itself.
	const marked = markCriticals(
		rollDiceInFormula(formula),
		(block) => criticals.push(evaluateCritical(block)) - 1
	);
	try {
		const value = evaluate(marked, {
			[CRITICAL_MARKER]: (index: number, operand: number) => {
				evaluated.add(index);
				return operand;
			},
		});
		return `${value}${criticals.filter((_, i) => evaluated.has(i)).join("")}`;
	} catch {
		return undefined;
	}
}

const CRITICAL_MARKER = "__critical";

const criticalBlock = (flags = "i") =>
	new RegExp(REMOVER_PATTERN.CRITICAL_BLOCK.source, flags);

/** `5{cs:>=5}*2` → `__critical(0, 5)*2`: the marker takes the operand before each block, keeping precedence. */
function markCriticals(text: string, mark: (block: string) => number): string {
	let out = "";
	let last = 0;
	for (const match of text.matchAll(criticalBlock("gi"))) {
		const before = `${out}${text.slice(last, match.index)}`.trimEnd();
		const start = operandStart(before);
		out = `${before.slice(0, start)}${CRITICAL_MARKER}(${mark(match[0])}, ${before.slice(start) || 0})`;
		last = match.index + match[0].length;
	}
	return `${out}${text.slice(last)}`;
}

/** Start of the operand ending `text`: a number, a name, or a bracketed group with its function name. */
function operandStart(text: string): number {
	let i = text.length;
	if (text[i - 1] === ")") {
		for (let depth = 0; --i >= 0; ) {
			if (text[i] === ")") depth++;
			else if (text[i] === "(" && --depth === 0) break;
		}
		i = Math.max(i, 0);
	}
	while (i > 0 && /[\w.]/.test(text[i - 1])) i--;
	// A signed exponent belongs to its number: `1e-3`.
	if ("+-".includes(text[i - 1] ?? "") && EXPONENT_MANTISSA.test(text.slice(0, i - 1)))
		return operandStart(text.slice(0, i - 1));
	return i;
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
