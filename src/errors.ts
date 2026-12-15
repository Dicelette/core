export class DiceTypeError extends Error {
	public readonly dice: string;
	public readonly cause: string | undefined;
	public readonly method: unknown;

	constructor(dice: string, cause?: string, method?: unknown) {
		super(dice);
		this.name = "Invalid_Dice_Type";
		this.dice = dice;
		this.cause = cause;
		this.method = method;
	}
}

export class FormulaError extends Error {
	public readonly formula: string;
	public readonly cause: string | undefined;
	public readonly method: unknown;

	constructor(formula: string, cause?: string, method?: unknown) {
		super(formula);
		this.name = "Invalid_Formula";
		this.formula = formula;
		this.cause = cause;
		this.method = method;
	}
}

export class MaxGreater extends Error {
	public readonly name: string;
	public readonly value: number;
	public readonly max: number;

	constructor(value: number, max: number) {
		super(value.toString());
		this.name = "Max_Greater";
		this.value = value;
		this.max = max;
	}
}

export class EmptyObjectError extends Error {
	public readonly name: string;

	constructor() {
		super();
		this.name = "Empty_Object";
	}
}

export class TooManyDice extends Error {
	public readonly name: string;

	constructor() {
		super();
		this.name = "Too_Many_Dice";
	}
}

export class TooManyStats extends Error {
	public readonly name: string;

	constructor() {
		super();
		this.name = "Too_Many_Stats";
	}
}

export class NoStatisticsError extends Error {
	public readonly name: string;

	constructor() {
		super();
		this.name = "No_Statistics";
	}
}

export type MathErrorReason =
	| "disabled_function"
	| "function_definition"
	| "too_long"
	| "undefined_function"
	| "undefined_symbol";

/** Refused or unresolved user formula; `detail` holds the function/symbol name or the max length. */
export class MathError extends Error {
	public readonly name: string;
	public readonly reason: MathErrorReason;
	public readonly detail?: string | number;

	constructor(message: string, reason: MathErrorReason, detail?: string | number) {
		super(message);
		this.name = "Math_Error";
		this.reason = reason;
		this.detail = detail;
	}
}
