import type { Roll } from "@dice-roller/rpg-dice-roller";
import type { Compare } from "../interfaces";
import { collectPools, DicelettePresenter } from "./roller";
import { matchComparison } from "./signs";

export interface DiscordPresenterOptions {
	/** Variable labels, from `StatVariables.labels`. */
	labels?: Record<string, string>;
	compare?: Compare;
	/** Translated verdict for a roll (e.g. `**Success**`); the bot keeps criticals and i18n. */
	verdict?: (
		roll: Roll<unknown, "sync" | "async">,
		success?: boolean
	) => string | undefined;
}

const DISPLAY_SIGN: Record<string, string> = {
	">=": "⩾",
	"<=": "⩽",
	"!=": "≠",
	"==": "=",
};
const FAILED_SIGN: Record<string, string> = {
	"<": ">",
	">": "<",
	">=": "⩽",
	"<=": "⩾",
	"=": "!=",
	"!=": "==",
	"==": "!=",
};

/** Kept dice faces, used for natural criticals: dice dropped by `kh`/`dl` don't count. */
export function naturalDice(roll: Roll<unknown, "sync" | "async">): number[] {
	return collectPools(roll.result).flatMap((pool) =>
		pool.rolls.filter((die) => die.useInTotal).map((die) => die.value)
	);
}

/** Discord markdown for one roll line: `` `notation` ⟶ `details` = `total` ``. */
export class DiscordPresenter extends DicelettePresenter {
	readonly #compare?: Compare;
	readonly #verdict?: DiscordPresenterOptions["verdict"];

	constructor(options: DiscordPresenterOptions = {}) {
		super(options.labels);
		this.#compare = options.compare;
		this.#verdict = options.verdict;
	}

	protected override roll(roll: Roll<unknown, "sync" | "async">): string {
		const line = `${code(this.notation(roll))} ⟶ ${code(this.visit(roll.result))} = `;
		const compare = this.#compare;
		if (!compare) return `${line}\` [${roll.total}] \``;

		const success = matchComparison(compare.sign, roll.total, compare.value);
		const sign = success
			? (DISPLAY_SIGN[compare.sign] ?? compare.sign)
			: (FAILED_SIGN[compare.sign] ?? "");
		const verdict = this.#verdict?.(roll, success);
		const result = `${line}\`[${roll.total}] ${sign} ${compare.value}\``;
		return verdict ? `${verdict} — ${result}` : result;
	}
}

function code(text: string) {
	return `\`${text.replaceAll("*", "×")}\``;
}
