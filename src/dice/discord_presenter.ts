import type { Roll } from "@dice-roller/rpg-dice-roller";
import type { Compare } from "../interfaces";
import { collectPools, DicelettePresenter } from "./roller";
import { matchComparison } from "./signs";

type AnyRoll = Roll<unknown, "sync" | "async">;

export interface DiscordPresenterOptions {
	/** Variable labels, from `StatVariables.labels`. */
	labels?: Record<string, string>;
	compare?: Compare;
	/** Translated verdict for a roll (e.g. `**Success**`); the bot keeps criticals and i18n. */
	verdict?: (roll: AnyRoll, success?: boolean) => string | undefined;
	/** Replaces the text after ` = ` (e.g. chained oppositions built by the bot). */
	total?: (roll: AnyRoll) => string;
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
export function naturalDice(roll: AnyRoll): number[] {
	return collectPools(roll.result).flatMap((pool) =>
		pool.rolls.filter((die) => die.useInTotal).map((die) => die.value)
	);
}

/** Discord markdown for one roll line: `` `notation` ⟶ `details` = `total` ``. */
export class DiscordPresenter extends DicelettePresenter {
	readonly #compare?: Compare;
	readonly #verdict?: DiscordPresenterOptions["verdict"];
	readonly #total?: DiscordPresenterOptions["total"];

	constructor(options: DiscordPresenterOptions = {}) {
		super(options.labels);
		this.#compare = options.compare;
		this.#verdict = options.verdict;
		this.#total = options.total;
	}

	protected override roll(roll: AnyRoll): string {
		const compare = this.#compare;
		const success = compare
			? matchComparison(compare.sign, roll.total, compare.value)
			: undefined;
		const line = `${code(this.notation(roll))} ⟶ ${code(this.visit(roll.result))} = `;
		const result = `${line}${this.#total?.(roll) ?? this.total(roll.total, success)}`;
		const verdict = this.#verdict?.(roll, success);
		return verdict ? `${verdict} — ${result}` : result;
	}

	private total(total: number, success?: boolean): string {
		const compare = this.#compare;
		if (!compare || success === undefined) return `\` [${total}] \``;
		const sign = success
			? (DISPLAY_SIGN[compare.sign] ?? compare.sign)
			: (FAILED_SIGN[compare.sign] ?? "");
		return `\`[${total}] ${sign} ${compare.value}\``;
	}
}

function code(text: string) {
	return `\`${text.replaceAll("*", "×")}\``;
}
