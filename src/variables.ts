import "uniformize";
import {
	MIN_THRESHOLD_MATCH,
	REMOVER_PATTERN,
	SIGN_REGEX_SPACE,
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

/** `displayNames` (e.g. template stat names) restore the original casing when stats keys are normalized. */
export function createStatVariables(
	stats: Record<string, number>,
	displayNames: string[] = []
): StatVariables {
	const names = new Map(displayNames.map((name) => [toVariableKey(name), name]));
	const data: Record<string, number> = {};
	const labels: Record<string, string> = {};
	for (const [name, value] of Object.entries(stats)) {
		const key = toVariableKey(name);
		data[key] = value;
		labels[key] = names.get(key) ?? name;
	}
	return { data, labels };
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

const variablePattern = () => /\$([a-zA-Z_][a-zA-Z0-9_]*)/g;

/** Replaces resolved `$key` variables by their original stat name, for display. */
export function labelStatVariables(text: string, labels: Record<string, string>): string {
	return text.replace(variablePattern(), (match, key: string) => labels[key] ?? match);
}

/** Replaces resolved `$key` variables by their value, for places the library can't read them. */
export function inlineStatVariables(text: string, variables?: StatVariables): string {
	if (!variables) return text;
	return text.replace(variablePattern(), (match, key: string) =>
		key in variables.data ? variables.data[key].toString() : match
	);
}

/** Inlines variables after comparison signs (`>=$x`, `4d6>$x*2`): the library only accepts numbers there. */
export function inlineComparisons(dice: string, variables?: StatVariables): string {
	if (!variables) return dice;
	const signs = new RegExp(SIGN_REGEX_SPACE.source, "g");
	return dice.replace(
		signs,
		(_match, sign: string, value: string) =>
			`${sign}${inlineStatVariables(value, variables)}`
	);
}

/** Resolves `$stat` references, then inlines them where the library can't evaluate variables. */
export function bindStatVariables(dice: string, variables: StatVariables): string {
	const { dice: resolved } = resolveStatVariables(dice, variables);
	const withFormulas = resolved.replace(/\{\{.+?\}\}/g, (block) =>
		inlineStatVariables(block, variables)
	);
	return inlineComparisons(withFormulas, variables);
}
