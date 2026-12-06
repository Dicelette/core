import { DiceTypeError } from "../errors";
import { SortOrder } from "../interfaces";
import { COMMENT_REGEX, SYMBOL_DICE } from "../interfaces/constant";

const PARENTHESIS_REGEX = /d\((\d+)\)/g;
const BRACKET_COMMENT_REGEX = /\[(?<comments>.*?)\]/;
const OPTIONAL_COMMENT_REGEX = /\s+(#|\/\/)(?<comment>.*)/;

export function replaceUnwantedText(dice: string, sortOrder?: SortOrder) {
	return sortSharedResults(dice, sortOrder);
}

export function sortSharedResults(dice: string, sortOrder?: SortOrder) {
	const d = sortOrder ? sortDice(dice, sortOrder) : dice;
	if (!d.length) throw new DiceTypeError(dice, "empty_dice");
	return d;
}

/** Sorts `;`-separated dice results by their total (`= Y`). */
function sortDice(dice: string, sortOrder: SortOrder) {
	if (sortOrder === SortOrder.None) return dice;
	const dices = dice.split(/; ?/);
	return sortedIndices(dices, sortOrder)
		.map((i) => dices[i])
		.join("; ");
}

/** Reorders `items` like their matching `results` are sorted by `sortSharedResults`. */
export function sortLikeResults<T>(results: string[], items: T[], sortOrder?: SortOrder) {
	if (!sortOrder || sortOrder === SortOrder.None) return items;
	return sortedIndices(results, sortOrder).map((i) => items[i]);
}

function sortedIndices(results: string[], sortOrder: SortOrder) {
	const values = results.map((d) => Number.parseInt(d.split("= ")[1], 10) || 0);
	const indices = results.map((_, i) => i);
	if (sortOrder === SortOrder.Ascending) indices.sort((a, b) => values[b] - values[a]);
	else if (sortOrder === SortOrder.Descending)
		indices.sort((a, b) => values[a] - values[b]);
	return indices;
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
