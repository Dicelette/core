/** biome-ignore-all lint/style/useNamingConvention: <explanation> */
export const COMMENT_REGEX = /\s+(#|\/{2}|\[|\/\*)(?<comment>.*)/gi;
// Matches comparison operators, excluding explosive-dice signs like !>, !<, !>=, !<= (but not !=)
export const SIGN_REGEX =
	/==|!=|(?<![!<>])>=|(?<![!<>])<=|(?<!!)(?<![<>])>|(?<!!)(?<![<>])<|(?<!!)(?<![<>])=/;
export const SIGN_REGEX_SPACE =
	/(==|!=|(?<![!<>])>=|(?<![!<>])<=|(?<!!)(?<![<>])>|(?<!!)(?<![<>])<|(?<!!)(?<![<>])=)(\S+)/;

export const SYMBOL_DICE = "&";

export const DETECT_CRITICAL = /\{\*?c[fs]:([<>=]|!=)+(.+?)}/gim;
export const OPTIONAL_COMMENT = /\s+(#|\/{2}|\[|\/\*)?(?<comment>.*)/gi;

export const MIN_THRESHOLD_MATCH = 0.5;
/** Maximum number of rolls allowed in a single bulk roll (`N#dice`), to prevent a huge N from blocking the event loop / exhausting memory. */
export const MAX_BULK_DICE = 100;
export const REMOVER_PATTERN = {
	ASTERISK_ESCAPE: /\*/g,
	CRITICAL_BLOCK: /\{\*?c[fs]:([<>=]|!=)+.+?\}/gim,
	EXP_REMOVER: /\{exp(.*?)\}/g,
	SIGN_REMOVER: /([><=]|!=)+.*$/,
	STAT_COMMENTS_REMOVER: /%%.*%%/,
	STAT_MATCHER: /\(?\$([\p{L}\p{M}_.][\p{L}\p{M}0-9_.]*)\)?/giu,
} as const;
export const DETECT_CRITICAL_ALL = /(\{\*?c[fs]:)((?:[<>=]|!=)+)(.+?)\}$/i;

/** Variable standing for the main roll in shared segments (`&`). */
export const SHARED_VARIABLE = "_shared";
/** Library variable reference: `$key`. */
export const VARIABLE_PATTERN = /\$([a-zA-Z_][a-zA-Z0-9_]*)/g;
/** Plain dice notation inside a formula (`1d6`, `d20`). */
export const DICE_NOTATION = /\b\d*d\d+\b/gi;
/** `{{formula}}` block, evaluated before rolling; allows one level of nested braces (`{cs:…}`). */
export const FORMULA_BLOCK = /\{\{((?:[^{}]|\{[^{}]*\})*)\}\}/g;
/** `{2d3>=4}` and target-success groups: counted dice, not a compared total. */
export const TARGET_SUCCESS =
	/((\{[^}]*,[^}]*\}|([><=!]+\d+f))([><=]|!=)+\d+\}?)|\{[^}]*(([><=]|!=)+)[^}]*\}/;

export const NOTATION_PATTERN = {
	/** Group braces, but not custom dice faces (`d{1,1,2,5}`). */
	CURLY_BRACES: /d\{[^}]*\}|[{}]/g,
	IMPLICIT_SINGLE_DIE: /(^|[^\w)])d(\d)/g,
	SORT_SUFFIX: /([\d)])s[ad]/gi,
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
	"<": ">",
	">": "<",
	">=": "⩽",
	"<=": "⩾",
	"=": "!=",
	"!=": "==",
	"==": "!=",
};

/** Default roll line of the Discord presenter; an empty part drops the separator after it. */
export const ROLL_FORMAT = "{{verdict}} — {{notation}} ⟶ {{details}} = {{total}}";
/** `{{name}}` placeholder of a display template. */
export const TEMPLATE_PLACEHOLDER = /(\{\{\s*\w+\s*\}\})/;
