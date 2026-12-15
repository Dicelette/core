import {
	absDependencies,
	acosDependencies,
	addDependencies,
	andDependencies,
	asinDependencies,
	atan2Dependencies,
	atanDependencies,
	cbrtDependencies,
	ceilDependencies,
	compareDependencies,
	cosDependencies,
	coshDependencies,
	create,
	cubeDependencies,
	divideDependencies,
	eDependencies,
	equalDependencies,
	evaluateDependencies,
	expDependencies,
	expm1Dependencies,
	factorialDependencies,
	fixDependencies,
	floorDependencies,
	gammaDependencies,
	gcdDependencies,
	hypotDependencies,
	isIntegerDependencies,
	isNaNDependencies,
	isNegativeDependencies,
	isPositiveDependencies,
	isZeroDependencies,
	largerDependencies,
	largerEqDependencies,
	lcmDependencies,
	log1pDependencies,
	log2Dependencies,
	log10Dependencies,
	logDependencies,
	maxDependencies,
	meanDependencies,
	medianDependencies,
	minDependencies,
	modDependencies,
	modeDependencies,
	multiplyDependencies,
	notDependencies,
	nthRootDependencies,
	orDependencies,
	phiDependencies,
	piDependencies,
	powDependencies,
	prodDependencies,
	roundDependencies,
	signDependencies,
	sinDependencies,
	sinhDependencies,
	smallerDependencies,
	smallerEqDependencies,
	sqrtDependencies,
	squareDependencies,
	stdDependencies,
	subtractDependencies,
	sumDependencies,
	tanDependencies,
	tanhDependencies,
	tauDependencies,
	unaryMinusDependencies,
	unaryPlusDependencies,
	unequalDependencies,
	varianceDependencies,
	xorDependencies,
} from "mathjs";
import { MathError, type MathErrorReason } from "./errors";
import { MATHJS_UNDEFINED_PATTERN } from "./interfaces/constant";

/** Scalar functions only: user formulas can't build huge matrices nor change the shared instance. */
const math = create({
	absDependencies,
	acosDependencies,
	addDependencies,
	andDependencies,
	asinDependencies,
	atan2Dependencies,
	atanDependencies,
	cbrtDependencies,
	ceilDependencies,
	compareDependencies,
	cosDependencies,
	coshDependencies,
	cubeDependencies,
	divideDependencies,
	eDependencies,
	equalDependencies,
	evaluateDependencies,
	expDependencies,
	expm1Dependencies,
	factorialDependencies,
	fixDependencies,
	floorDependencies,
	gammaDependencies,
	gcdDependencies,
	hypotDependencies,
	isIntegerDependencies,
	isNaNDependencies,
	isNegativeDependencies,
	isPositiveDependencies,
	isZeroDependencies,
	largerDependencies,
	largerEqDependencies,
	lcmDependencies,
	log10Dependencies,
	log1pDependencies,
	log2Dependencies,
	logDependencies,
	maxDependencies,
	meanDependencies,
	medianDependencies,
	minDependencies,
	modDependencies,
	modeDependencies,
	multiplyDependencies,
	notDependencies,
	nthRootDependencies,
	orDependencies,
	phiDependencies,
	piDependencies,
	powDependencies,
	prodDependencies,
	roundDependencies,
	signDependencies,
	sinDependencies,
	sinhDependencies,
	smallerDependencies,
	smallerEqDependencies,
	sqrtDependencies,
	squareDependencies,
	stdDependencies,
	subtractDependencies,
	sumDependencies,
	tanDependencies,
	tanhDependencies,
	tauDependencies,
	unaryMinusDependencies,
	unaryPlusDependencies,
	unequalDependencies,
	varianceDependencies,
	xorDependencies,
});

const parse = math.parse;

/** Pulled in as dependencies of the allowed functions, but unsafe to expose to user formulas. */
const DISABLED_FUNCTIONS = [
	"import",
	"config",
	"evaluate",
	"parse",
	"zeros",
	"identity",
	"concat",
	"map",
	"apply",
	"mapSlices",
	"partitionSelect",
	"subset",
	"det",
	"inv",
	"size",
	"format",
	"bignumber",
	"fraction",
	"complex",
] as const;

math.import(
	Object.fromEntries(
		DISABLED_FUNCTIONS.map((name) => [
			name,
			() => {
				throw new MathError(`Function ${name} is disabled`, "disabled_function", name);
			},
		])
	),
	{ override: true }
);

/** Maximum length of an evaluated expression. */
export const MAX_EXPRESSION_LENGTH = 2000;

/** mathjs `evaluate`, restricted to scalar math, for user-written formulas.
 * Function definitions are refused: recursion would let a short formula run forever. */
export function evaluate(expression: string, scope: Record<string, unknown> = {}) {
	if (expression.length > MAX_EXPRESSION_LENGTH)
		throw new MathError(
			`Expression longer than ${MAX_EXPRESSION_LENGTH} characters`,
			"too_long",
			MAX_EXPRESSION_LENGTH
		);
	const node = parse(expression);
	if (node.filter((child) => child.type === "FunctionAssignmentNode").length)
		throw new MathError("Function definitions are disabled", "function_definition");
	try {
		return node.compile().evaluate(scope);
	} catch (error) {
		if (!(error instanceof Error) || error instanceof MathError) throw error;
		const undefinedName = MATHJS_UNDEFINED_PATTERN.exec(error.message);
		if (!undefinedName) throw error;
		const [, kind, name] = undefinedName;
		throw new MathError(error.message, `undefined_${kind}` as MathErrorReason, name);
	}
}
