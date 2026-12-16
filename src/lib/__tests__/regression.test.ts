import { describe, expect, it } from "vitest";
import { createRng } from "@/lib/math/random";
import { biasVarianceStudy, evaluate, fitPolynomial, fitPolynomialGD, predictPoly, sampleDataset, simpleLinear, TRUE_FUNCTIONS } from "@/lib/ml/regression";
import { fitLasso, fitOLS, fitRidge, lassoKKTViolation, lassoLambdaMax, makeRegressionData, regularizationPath, softThreshold } from "@/lib/ml/regularization";
import { matvec, transpose, norm2 } from "@/lib/linear-algebra/matrix";

describe("regression", () => {
  it("recovers an exact line", () => {
    const pts = [-2, -1, 0, 1, 2].map((x) => ({ x, y: 3 * x - 1 }));
    const { w, b } = simpleLinear(pts);
    expect(w).toBeCloseTo(3, 10);
    expect(b).toBeCloseTo(-1, 10);
  });
  it("polynomial of degree n−1 interpolates n points", () => {
    const pts = [-2, -1, 0, 1, 2.5].map((x) => ({ x, y: Math.sin(x) }));
    const m = fitPolynomial(pts, 4);
    pts.forEach((p) => expect(predictPoly(m, p.x)).toBeCloseTo(p.y, 8));
  });
  it("training error never increases with degree (nested models)", () => {
    const rng = createRng(4);
    const pts = sampleDataset(rng, 25, 0.3, TRUE_FUNCTIONS.sine.f);
    let prev = Infinity;
    for (let d = 0; d <= 10; d++) {
      const e = evaluate(fitPolynomial(pts, d, [-3, 3]), pts);
      expect(e).toBeLessThanOrEqual(prev + 1e-9);
      prev = e;
    }
  });
  it("gradient descent approaches the QR least-squares solution", () => {
    const rng = createRng(8);
    const pts = sampleDataset(rng, 30, 0.2, TRUE_FUNCTIONS.linear.f);
    const exact = fitPolynomial(pts, 1, [-3, 3]);
    const { model } = fitPolynomialGD(pts, 1, 0.3, 2000, [-3, 3]);
    model.coef.forEach((c, i) => expect(c).toBeCloseTo(exact.coef[i], 6));
  });
  it("bias–variance study: bias falls and variance rises with degree", () => {
    const rows = biasVarianceStudy(createRng(1), [1, 6], { datasets: 80, n: 40, noise: 0.3, f: TRUE_FUNCTIONS.sine.f });
    expect(rows[0].bias2).toBeGreaterThan(rows[1].bias2);
    expect(rows[1].variance).toBeGreaterThan(rows[0].variance);
  });
  it("handles numerical edge case: duplicated x values with high degree", () => {
    const pts = [0, 0, 0, 1, 1].map((x, i) => ({ x, y: i }));
    const m = fitPolynomial(pts, 4);
    expect(m.coef.every(Number.isFinite)).toBe(true);
  });
});

describe("ridge and lasso", () => {
  const data = makeRegressionData(createRng(12), { nTrain: 40, nTest: 200, noise: 0.5, correlation: 0.5, trueW: [3, -2, 0, 0, 1.5, 0] });
  it("ridge with λ → 0 equals OLS", () => {
    const a = fitOLS(data.Xtrain, data.ytrain).w;
    const b = fitRidge(data.Xtrain, data.ytrain, 1e-12).w;
    a.forEach((v, i) => expect(b[i]).toBeCloseTo(v, 6));
  });
  it("ridge satisfies (XcᵀXc + λI)w = Xcᵀyc", () => {
    const lambda = 5;
    const m = fitRidge(data.Xtrain, data.ytrain, lambda);
    const n = data.Xtrain.length;
    const mx = data.Xtrain[0].map((_, j) => data.Xtrain.reduce((s, r) => s + r[j], 0) / n);
    const my = data.ytrain.reduce((a, b) => a + b, 0) / n;
    const Xc = data.Xtrain.map((r) => r.map((v, j) => v - mx[j]));
    const yc = data.ytrain.map((v) => v - my);
    const lhs = matvec(transpose(Xc), matvec(Xc, m.w)).map((v, i) => v + lambda * m.w[i]);
    const rhs = matvec(transpose(Xc), yc);
    lhs.forEach((v, i) => expect(v).toBeCloseTo(rhs[i], 8));
  });
  it("ridge coefficients shrink monotonically in norm and are typically all non-zero", () => {
    const path = regularizationPath("ridge", data, [0.1, 1, 10, 100]);
    for (let i = 1; i < path.length; i++) expect(path[i].l2).toBeLessThan(path[i - 1].l2);
    expect(path[3].nonzero).toBe(6);
  });
  it("soft-thresholding", () => {
    expect(softThreshold(3, 1)).toBe(2);
    expect(softThreshold(-3, 1)).toBe(-2);
    expect(softThreshold(0.5, 1)).toBe(0);
  });
  it("lasso satisfies the KKT conditions", () => {
    for (const lambda of [0.5, 5, 20]) {
      const m = fitLasso(data.Xtrain, data.ytrain, lambda);
      expect(lassoKKTViolation(data.Xtrain, data.ytrain, m, lambda)).toBeLessThan(1e-6);
    }
  });
  it("lasso produces exact zeros, and all zeros at λ ≥ λmax", () => {
    const lmax = lassoLambdaMax(data.Xtrain, data.ytrain);
    expect(fitLasso(data.Xtrain, data.ytrain, lmax * 1.0001).w.every((v) => v === 0)).toBe(true);
    const mid = fitLasso(data.Xtrain, data.ytrain, lmax * 0.3);
    expect(mid.w.some((v) => v === 0)).toBe(true);
    expect(mid.w.some((v) => v !== 0)).toBe(true);
  });
  it("lasso with λ = 0 matches OLS", () => {
    const a = fitOLS(data.Xtrain, data.ytrain).w;
    const b = fitLasso(data.Xtrain, data.ytrain, 0, { tol: 1e-13, maxIter: 100000 }).w;
    a.forEach((v, i) => expect(b[i]).toBeCloseTo(v, 5));
    expect(norm2(a)).toBeGreaterThan(0);
  });
});
