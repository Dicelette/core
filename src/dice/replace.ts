import { SortOrder, COMMENT_REGEX, SYMBOL_DICE } from "../interfaces";

const PARENTHESIS_REGEX = /d\((\d+)\)/g;
const BRACKET_COMMENT_REGEX = /\[(?<comments>.*?)\]/;
const OPTIONAL_COMMENT_REGEX = /\s+(#|\/\/)(?<comment>.*)/;

/** Reorders items by their roll totals, as the sort order shows them (ascending lists the highest first). */
export function sortByTotals<T>(
	items: readonly T[],
	totals: (number | undefined)[],
	sortOrderGlobal?: SortOrder,
	sortOrderPool?: SortOrder,
): T[] {
	const sortOrder = sortOrderPool ?? sortOrderGlobal;
	if (!sortOrder || sortOrder === SortOrder.None) return [...items];
	const indices = items.map((_, i) => i);
	const sign = sortOrder === SortOrder.Ascending ? -1 : 1;
	indices.sort((a, b) => sign * ((totals[a] ?? 0) - (totals[b] ?? 0)));
	return indices.map((i) => items[i]);
}

export function fixParenthesis(dice: string) {
	// `1d(20)` isn't valid and becomes `1d20`; `1d(20+5)` is valid and stays as-is
	return dice.replaceAll(PARENTHESIS_REGEX, (_match, p1) => `d${p1}`);
}

export function replaceText(element: string, total: number, dice: string) {
	return {
		formule: element.replace(SYMBOL_DICE, `[${total}]`).replace(/%.*%/g, "").trim(),
		diceAll: element
			.replace(SYMBOL_DICE, `[${dice.replace(COMMENT_REGEX, "")}]`)
			.replace(/%.*%/g, "")
			.trim(),
	};
}

export function formatComment(dice: string) {
	const commentsMatch = BRACKET_COMMENT_REGEX.exec(dice);
	const comments = commentsMatch?.groups?.comments
		? commentsMatch.groups.comments.trim()
		: "";

	// Search AFTER removing bracket comments, so parentheses inside them aren't matched
	const diceWithoutBrackets = dice.replace(BRACKET_COMMENT_REGEX, "");
	const optionalComments = OPTIONAL_COMMENT_REGEX.exec(diceWithoutBrackets);
	const optional = optionalComments?.groups?.comment
		? `${optionalComments.groups.comment.trim()}`
		: "";

	// Merge both comment styles into one, e.g. "__comment1 comment2__ — "
	let finalComment = "";
	if (comments && optional) finalComment = `__${comments} ${optional}__ — `;
	else if (comments) finalComment = `__${comments}__ — `;
	else if (optional) finalComment = `__${optional}__ — `;
	return finalComment;
}
