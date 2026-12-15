/** biome-ignore-all lint/style/useNamingConvention: <explanation> */
import { presenters, type results } from "@dice-roller/rpg-dice-roller";

export const COMMENT_REGEX = /\s+(#|\/{2}|\[|\/\*)(?<comment>.*)/gi;
const LIMIT = "\\d*(?::\\d+)?";
const POINT_MODIFIER = `(?:[\\d)}](?:cs|cf|f|(?:ro|r|uo|u)${LIMIT})|!!?(?:p${LIMIT}|\\d+(?::\\d+)?|:\\d+))`;
/** Modifiers taking a compare point (`cs>19`, `>4f<3`, `r2:3<2`, `!1>4`): a sign right after them belongs to the library. */
export const COMPARE_POINT_MODIFIER = new RegExp(`${POINT_MODIFIER}$`);
/** A sign right after an explode (`6d6!>=4`, `!!>4`): its compare point, never a comparison. */
export const EXPLODE_COMPARE_POINT = /!$/;
/** A target followed by pool modifiers or a matching set (`4d6>4kh2`, `6d10>=6#2`): the sign belongs to the library. */
export const TARGET_WITH_MODIFIER =
	/^\d+(?:\.\d+)?(?:k[hl]?|d[hl]|min|max|c[sf]|ro?|uo?|s[ad]?|!|#)/;
/** A variable in a library compare point (`cs>$x`, `r<$x`, `!>=$x`) or an exploding-success
 * threshold (`!>>$x`), where only numbers are accepted. */
export const COMPARE_POINT_VARIABLE = new RegExp(
	`(?<=(?:${POINT_MODIFIER}|!{1,2}p?)(?:>>=?|<<=?|[<>]=?|!?==?|<>))\\$[a-zA-Z_]\\w*`,
	"g"
);
const SIGNS = `(?<!${POINT_MODIFIER})(?:==|!=|(?<![!<>])>=|(?<![!<>])<=|(?<!!)(?<![<>])>|(?<!!)(?<![<>])<|(?<!!)(?<![<>])=)`;
// Matches comparison operators, excluding explosive-dice signs like !>, !<, !>=, !<= (but not !=)
export const SIGN_REGEX = new RegExp(SIGNS);
export const SIGN_REGEX_SPACE = new RegExp(`(${SIGNS})(\\S+)`);

export const SYMBOL_DICE = "&";

export const DETECT_CRITICAL = /\{\*?c[fs]:([<>=]|!=)+(.+?)}/gim;
export const OPTIONAL_COMMENT = /\s+(#|\/{2}|\[|\/\*)?(?<comment>.*)/gi;

export const MIN_THRESHOLD_MATCH = 0.5;
/** Separates the words of a stat name, abbreviated word by word (`res_phy` → `resistance physique`). */
export const STAT_WORD_SEPARATOR = /[\s_.-]+/;
/** Maximum number of rolls allowed in a single bulk roll (`N#dice`), to prevent a huge N from blocking the event loop / exhausting memory. */
export const MAX_BULK_DICE = 100;
export const REMOVER_PATTERN = {
	ASTERISK_ESCAPE: /\*/g,
	CRITICAL_BLOCK: /\{\*?c[fs]:([<>=]|!=)+.+?\}/gim,
	EXP_REMOVER: /\{exp(.*?)\}/g,
	SIGN_REMOVER: /([><=]|!=)+.*$/,
	STAT_COMMENTS_REMOVER: /%%.*%%/,
	STAT_MATCHER: /\(?(?<!\$)\$([\p{L}\p{M}_.][\p{L}\p{M}0-9_.]*)\)?/giu,
} as const;
export const DETECT_CRITICAL_ALL = /(\{\*?c[fs]:)((?:[<>=]|!=)+)(.+?)\}$/i;

/** Variable standing for the main roll in shared segments (`&`). */
export const SHARED_VARIABLE = "_shared";
/** Library variable reference: `$key`. */
/** mathjs message for an unknown function or variable. */
export const MATHJS_UNDEFINED_PATTERN = /^Undefined (function|symbol) (.+)$/;

export const VARIABLE_PATTERN = /(?<!\$)\$([a-zA-Z_][a-zA-Z0-9_]*)/g;
/** The mantissa before a signed exponent (`1e` of `1e-3`). */
export const EXPONENT_MANTISSA = /(?:^|[^\w.])[\d.]+e$/i;
/** The total at the end of a text roll line (`= 12`). */
export const TRAILING_TOTAL = /=\s*-?\d+(?:\.\d+)?$/;
/** An exponent after a variable: a bare negative value before it must be grouped (`-2**2`). */
export const EXPONENT_AFTER = /^\s*(?:\*\*|\^)/;
/** Template `$` (the rolled stat value), not a `$stat` or `$$builtin` reference. */
export const TEMPLATE_DOLLAR = /(?<!\$)\$(?![\p{L}\p{N}_$])/gu;
/** Plain dice notation inside a formula (`1d6`, `d20`). */
export const DICE_NOTATION = /\b\d*d\d+\b/gi;
/** `{{formula}}` block, evaluated before rolling; allows one level of nested braces (`{cs:…}`). */
export const FORMULA_BLOCK = /\{\{((?:[^{}]|\{[^{}]*\})*)\}\}/g;
/** `{2d3>=4}` and target-success groups: counted dice, not a compared total. */
export const TARGET_SUCCESS =
	/((\{[^}]*,[^}]*\}|([><=!]+\d+f))([><=]|!=)+\d+\}?)|\{[^}]*(([><=]|!=)+)[^}]*\}/;

/** `3#1d20`: the bulk count only starts a formula; a later `#2` is a matching-set size (`cs#2`). */
export const BULK_PREFIX = /^\s*\d+#/;

export const NOTATION_PATTERN = {
	/** Group braces, but not custom dice faces (`d{1,1,2,5}`). */
	IMPLICIT_SINGLE_DIE: /(^|[^\w)])d(\d)/g,
	SORT_SUFFIX: /([\d)%F}!])s[ad]/g,
} as const;

/** Displayed sign of a successful comparison. */
export const DISPLAY_SIGN: Record<string, string> = {
	">=": "⩾",
	"<=": "⩽",
	"!=": "≠",
	"==": "=",
};
/** Displayed sign of a failed comparison. */
export const FAILED_SIGN: Record<string, string> = {
	"<": ">=",
	">": "<=",
	">=": "⩽",
	"<=": "⩾",
	"=": "!=",
	"!=": "==",
	"==": "!=",
};

/** v5 critical markers of the text result. */
export const TEXT_FLAG_SYMBOLS = {
	"critical-success": "**",
	"critical-failure": "__",
} as const;
/** Discord die flags: markdown-safe, and distinct from `**` (power) and `*` (product). */
export const DISCORD_FLAG_SYMBOLS = {
	"critical-success": "▲",
	"critical-failure": "▼",
	"target-success": "✓",
	"target-failure": "✗",
} as const;
/** Symbol of each die flag; an empty string hides it. */
export type FlagSymbols = Partial<Record<results.ResultFlag, string>>;
/** Every die flag as shown on Discord, in library order. */
export const DISCORD_FLAG_DEFAULTS: Readonly<Record<results.ResultFlag, string>> = {
	...presenters.DEFAULT_FLAG_SYMBOLS,
	...DISCORD_FLAG_SYMBOLS,
};

/** Default roll line of the Discord presenter; an empty part drops the separator after it. */
export const ROLL_FORMAT = "{{verdict}} — {{notation}} ⟶ {{details}} = {{total}}";
/** `{{name}}` placeholder of a display template. */
export const TEMPLATE_PLACEHOLDER = /(\{\{\s*\w+\s*\}\})/;
