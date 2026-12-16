import { describe, expect, it } from "vitest";
import { compileExpression, safeEval } from "@/lib/expressions/safe-expression";
import { sampleExplicit } from "@/lib/expressions/sampling";

describe("safe expression compiler", () => {
  it("evaluates arithmetic and whitelisted functions", () => {
    const e = compileExpression("sin(a*t + d) + 2^3 - sqrt(16)/2", ["t"]);
    expect(e.parameters).toEqual(["a", "d"]);
    expect(e.evaluate({ t: 0, a: 1, d: Math.PI / 2 })).toBeCloseTo(1 + 8 - 2, 12);
  });
  it("supports constants and implicit multiplication", () => {
    const e = compileExpression("2pi", []);
    expect(e.evaluate({})).toBeCloseTo(2 * Math.PI, 12);
  });
  const rejected = [
    "x = 3",
    "f(x) = x^2",
    "a.b",
    "a[1]",
    "[1, 2]",
    "x > 0 ? 1 : 2",
    "import('fs')",
    "evaluate('1+1')",
    "constructor",
    "\"text\"",
    "x; y",
    "{a: 1}",
    "1:3",
    "foo(1)",
    "sin",
    "toString(1)",
    "__proto__",
  ];
  it.each(rejected)("rejects %s", (src) => {
    expect(() => compileExpression(src, ["x"])).toThrow();
  });
  it("rejects overly long expressions", () => {
    expect(() => compileExpression("x+".repeat(200) + "x", ["x"])).toThrow();
  });
  it("division by zero and undefined values become NaN via safeEval", () => {
    const e = compileExpression("1/x", ["x"]);
    expect(Number.isNaN(safeEval(e.evaluate, { x: 0 }))).toBe(true);
    const l = compileExpression("log(x)", ["x"]);
    expect(Number.isNaN(safeEval(l.evaluate, { x: -1 }))).toBe(true);
  });
  it("extreme values are clipped to NaN", () => {
    const e = compileExpression("exp(x)", ["x"]);
    expect(Number.isNaN(safeEval(e.evaluate, { x: 800 }))).toBe(true);
  });
  it("sampling splits curves at discontinuities", () => {
    const e = compileExpression("tan(x)", ["x"]);
    const r = sampleExplicit(e.evaluate, {}, -3, 3, 600, 10);
    expect(r.segments.length).toBeGreaterThanOrEqual(3);
  });
  it("produces TeX", () => {
    expect(compileExpression("sqrt(x)/2", ["x"]).tex).toContain("sqrt");
  });
});
