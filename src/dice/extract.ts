import { type Modifier, REMOVER_PATTERN, type Sign, SortOrder } from "../interfaces";
import { replaceFormulaInDice } from "../similarities";
import { hasTopLevelComma, standardizeDice } from "../utils";
import { type ExplodingSuccess, normalizeExplodingSuccess } from "./exploding";

interface PreparedDice {
	dice: string;
	diceDisplay: string;
	explodingSuccess?: ExplodingSuccess;
	isSharedRoll: boolean;
	isSharedCurly: boolean;
	isCurlyBulk: boolean;
	bulkContent: string;
	isSimpleCurly: boolean;
}

/** Normalizes a raw dice string and detects its shape (shared, bulk, curly, exploding). */
export function prepareDice(diceInput: string): PreparedDice {
	let dice = standardizeDice(replaceFormulaInDice(diceInput))
		.replace(/^\+/, "")
		.replaceAll("=>", ">=")
		.replaceAll("=<", "<=")
		.trimStart();

	dice = dice.replaceAll(REMOVER_PATTERN.CRITICAL_BLOCK, "").trimEnd();

	const sharedSeparatorIndex = dice.indexOf(";");
	const hasSharedSeparator = sharedSeparatorIndex !== -1;
	const mainDice = hasSharedSeparator ? dice.slice(0, sharedSeparatorIndex) : dice;

	// Only the main roll: the other shared segments count their own successes.
	const explodingSuccess = normalizeExplodingSuccess(mainDice);
	let diceDisplay = explodingSuccess ? dice : mainDice;
	if (explodingSuccess) dice = explodingSuccess.dice + dice.slice(mainDice.length);

	const curlyBulkMatch = dice.match(/^\{(\d+#.*)\}$/);
	const isCurlyBulk = !!curlyBulkMatch;
	const bulkContent = isCurlyBulk ? curlyBulkMatch![1] : "";

	let isSharedCurly = false;

	if (hasSharedSeparator && dice.match(/^\{.*;\s*.*\}$/)) {
		dice = dice.slice(1, -1);
		isSharedCurly = true;
		diceDisplay = diceDisplay.slice(1);
	}

	// Simple curly braces (e.g. {1d20+5>10}) get unwrapped; dice pool notation (e.g. {2d6>4},
	// a comparison with no modifiers) and roll groups (`{1d6, 1d8}`) stay wrapped for the library.
	let isSimpleCurly = false;
	if (!isCurlyBulk && !hasSharedSeparator && dice.match(/^\{.*\}$/)) {
		const innerContent = dice.slice(1, -1);
		const hasModifiers = innerContent.match(/[+\-*/%^]/);
		const hasComparison = innerContent.match(/(([><=!]+\d+f)|([><=]|!=)+\d+)/);
		if (!(hasComparison && !hasModifiers) && !hasTopLevelComma(innerContent)) {
			dice = innerContent;
			isSimpleCurly = true;
		}
	}

	return {
		dice,
		diceDisplay,
		explodingSuccess,
		isSharedRoll: hasSharedSeparator,
		isSharedCurly,
		isCurlyBulk,
		bulkContent,
		isSimpleCurly,
	};
}

export function getSortOrder(dice: string): SortOrder | undefined {
	if (dice.startsWith("sa") || dice.endsWith("sa")) return SortOrder.Ascending;
	if (dice.startsWith("sd") || dice.endsWith("sd")) return SortOrder.Descending;
	return undefined;
}
