import { describe, expect, it } from "vitest";
import { MathError } from "../src/errors";
import { evaluate, MAX_EXPRESSION_LENGTH } from "../src/math";

describe("restricted evaluate", () => {
	it.each([
		["round(2.5) + ceil(1.2) + floor(3.9)", 8],
		["max(1, 5) + min(2, 3) + abs(-2) + sqrt(16)", 13],
		["3 > 2 ? 1 : 0", 1],
		["sum([1, 2, 3])", 6],
		["5 mod 3", 2],
	])("evaluates %s", (expression, expected) => {
		expect(evaluate(expression)).toBe(expected);
	});

	it("passes the scope", () => {
		expect(evaluate("double(2)", { double: (x: number) => x * 2 })).toBe(4);
	});

	it.each([
		"range(1, 1e7)",
		"sum(1:1e7)",
		"zeros(3000, 3000)",
		"identity(5000)",
		"createUnit('x')",
		"import({ a: 1 })",
		"config({ number: 'BigNumber' })",
		"evaluate('1')",
		"parse('1')",
		"combinations(1e9, 5e8)",
		"bignumber(2)",
		"f(x) = x > 0 ? f(x - 1) + f(x - 1) : 1; f(25)",
	])("refuses %s", (expression) => {
		expect(() => evaluate(expression)).toThrow();
	});

	it("refuses too long expressions", () => {
		expect(() => evaluate("1+".repeat(1500).concat("1"))).toThrow();
	});
});

describe("MathError", () => {
	it.each([
		["parse('1')", "disabled_function", "parse"],
		["range(1, 3)", "undefined_function", "range"],
		["x + 1", "undefined_symbol", "x"],
		["f(x) = x; f(1)", "function_definition", undefined],
		["1+".repeat(1500).concat("1"), "too_long", MAX_EXPRESSION_LENGTH],
	])("types %s", (expression, reason, detail) => {
		try {
			evaluate(expression);
			expect.unreachable();
		} catch (error) {
			expect(error).toBeInstanceOf(MathError);
			expect(error).toMatchObject({ detail, reason });
		}
	});
});
