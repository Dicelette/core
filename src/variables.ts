import "uniformize";
import { DiceTypeError } from "./errors";
import {
	COMPARE_POINT_VARIABLE,
	EXPONENT_AFTER,
	FORMULA_BLOCK,
	MIN_THRESHOLD_MATCH,
	REMOVER_PATTERN,
	SIGN_REGEX_SPACE,
	VARIABLE_PATTERN,
} from "./interfaces/constant";
import { findBestStatMatch } from "./similarities/similarity";

/** Stats exposed to the dice library as `$key` variables, with their display names. */
export interface StatVariables {
	data: Record<string, number>;
	labels: Record<string, string>;
}

/** Library variable names only accept `[a-zA-Z0-9_]` and are case-sensitive. */
export function toVariableKey(name: string): string {
	const key = name.standardize().replaceAll(/[^a-z0-9_]/g, "_");
	return /^\d/.test(key) ? `_${key}` : key;
}

/** Groups of stat names sharing the same variable key (`A.B` and `A_B` → `a_b`). */
export function duplicateStatKeys(names: string[]): string[][] {
	const groups = new Map<string, string[]>();
	for (const name of names) {
		const key = toVariableKey(name);
		groups.set(key, [...(groups.get(key) ?? []), name]);
	}
	return [...groups.values()].filter((group) => group.length > 1);
}

/** `displayNames` (e.g. template stat names) restore the original casing when stats keys are normalized. */
export function createStatVariables(
	stats: Record<string, number>,
	displayNames: string[] = []
): StatVariables {
	const duplicates = duplicateStatKeys(Object.keys(stats));
	if (duplicates.length)
		throw new DiceTypeError(
			duplicates.map((group) => group.join(", ")).join("; "),
			"duplicate_stats"
		);
	const names = new Map(displayNames.map((name) => [toVariableKey(name), name]));
	const entries = Object.entries(stats).map(([name, value]) => {
		const key = toVariableKey(name);
		return { key, value, label: names.get(key) ?? name };
	});
	// `fromEntries` creates own properties, even for a `__proto__` stat.
	return {
		data: Object.fromEntries(entries.map(({ key, value }) => [key, value])),
		labels: Object.fromEntries(entries.map(({ key, label }) => [key, label])),
	};
}

const statMatcher = () => new RegExp(REMOVER_PATTERN.STAT_MATCHER.source, "giu");

/** Rewrites fuzzy `$stat` references (`$sag`, `$Dextérité`) to exact `$key` variables; unknown ones are kept. */
export function resolveStatVariables(
	dice: string,
	variables: StatVariables,
	threshold = MIN_THRESHOLD_MATCH
): { dice: string; found: string[] } {
	const keys = new Map(Object.keys(variables.data).map((key) => [key, key]));
	const found = new Set<string>();
	const resolved = dice.replace(statMatcher(), (match, name: string) => {
		const key = findBestStatMatch(toVariableKey(name), keys, threshold);
		if (!key) return match;
		found.add(variables.labels[key]);
		return match.replace(`$${name}`, `$${key}`);
	});
	return { dice: resolved, found: [...found] };
}

/** A negative number replacing a variable is grouped where it would change the parsing: `-2**2`, `1d20--2`. */
function groupNegative(value: string, text: string, offset: number, length: number) {
	const negative = Number(value) < 0;
	const grouped =
		negative &&
		(EXPONENT_AFTER.test(text.slice(offset + length)) || text[offset - 1] === "-");
	return grouped ? `(${value})` : value;
}

/** Replaces resolved `$key` variables by their original stat name (or value), for display. */
export function labelStatVariables(text: string, labels: Record<string, string>): string {
	return text.replace(VARIABLE_PATTERN, (match, key: string, offset: number) =>
		Object.hasOwn(labels, key)
			? groupNegative(labels[key], text, offset, match.length)
			: match
	);
}

/** Replaces resolved `$key` variables by their value, for places the library can't read them. */
export function inlineStatVariables(text: string, variables?: StatVariables): string {
	if (!variables) return text;
	return text.replace(VARIABLE_PATTERN, (match, key: string, offset: number) =>
		Object.hasOwn(variables.data, key)
			? groupNegative(variables.data[key].toString(), text, offset, match.length)
			: match
	);
}

/** Inlines variables after comparison signs (`>=$x`, `4d6>$x*2`): the library only accepts numbers there. */
export function inlineComparisons(dice: string, variables?: StatVariables): string {
	if (!variables) return dice;
	const signs = new RegExp(SIGN_REGEX_SPACE.source, "g");
	return dice
		.replace(
			signs,
			(_match, sign: string, value: string) =>
				`${sign}${inlineStatVariables(value, variables)}`
		)
		.replace(COMPARE_POINT_VARIABLE, (variable) =>
			inlineStatVariables(variable, variables)
		);
}

/** Resolves `$stat` references, then inlines them where the library can't evaluate variables. */
export function bindStatVariables(dice: string, variables: StatVariables): string {
	const { dice: resolved } = resolveStatVariables(dice, variables);
	const withFormulas = resolved.replace(FORMULA_BLOCK, (block) =>
		inlineStatVariables(block, variables)
	);
	return inlineComparisons(withFormulas, variables);
}
