import { describe, expect, it } from "vitest";
import { OBJECTIVES, finiteDifferenceGradient, makeObjective } from "@/lib/optimization/objectives";
import { analyzeQuadratic, classifyQuadraticRegime, gradientDescentStep, momentumStep, runOptimizer } from "@/lib/optimization/gradient-descent";

describe("objective gradients", () => {
  const pts = [
    [0.3, -0.7],
    [-1.2, 0.9],
    [1.5, 1.1],
    [0.01, 2.2],
  ];
  for (const meta of OBJECTIVES) {
    it(`${meta.id}: analytic gradient matches finite differences`, () => {
      const obj = makeObjective(meta.id, meta.defaultParam);
      for (const w of pts) {
        const g = obj.grad(w);
        const fd = finiteDifferenceGradient(obj.f, w);
        g.forEach((v, i) => expect(v).toBeCloseTo(fd[i], 4));
      }
    });
    it(`${meta.id}: analytic Hessian matches finite differences of the gradient`, () => {
      const obj = makeObjective(meta.id, meta.defaultParam);
      const w = [0.4, -0.3];
      const H = obj.hessian(w);
      for (let j = 0; j < 2; j++) {
        const col = finiteDifferenceGradient((x) => obj.grad(x)[j], w);
        col.forEach((v, i) => expect(H[j][i]).toBeCloseTo(v, 4));
      }
    });
  }
  it("stationary points have zero gradient", () => {
    for (const meta of OBJECTIVES) {
      const obj = makeObjective(meta.id, meta.defaultParam);
      for (const s of obj.stationary) obj.grad(s.w).forEach((g) => expect(Math.abs(g)).toBeLessThan(1e-12));
    }
  });
});

describe("gradient descent updates", () => {
  it("implements w ← w − η∇L exactly", () => {
    expect(gradientDescentStep([1, 2], [0.5, -1], 0.1)).toEqual([0.95, 2.1]);
  });
  it("momentum with β = 0 equals gradient descent", () => {
    const r = momentumStep([1, 2], [0, 0], [0.5, -1], 0.1, 0);
    expect(r.w).toEqual(gradientDescentStep([1, 2], [0.5, -1], 0.1));
  });
  it("converges on a quadratic when η < 2/λmax", () => {
    const obj = makeObjective("anisotropic", 10);
    const a = analyzeQuadratic(obj.hessian([0, 0]));
    expect(a.maxStableLr).toBeCloseTo(0.2, 12);
    const run = runOptimizer(obj, [2, 1], { lr: 0.19, maxIterations: 2000 });
    expect(run[run.length - 1].status).toBe("converged");
  });
  it("diverges on a quadratic when η > 2/λmax", () => {
    const obj = makeObjective("anisotropic", 10);
    const run = runOptimizer(obj, [2, 1], { lr: 0.21, maxIterations: 2000 });
    expect(run[run.length - 1].status).toBe("diverged");
  });
  it("error contracts by exactly (1 − ηλ) per coordinate on a diagonal quadratic", () => {
    const obj = makeObjective("anisotropic", 4);
    const run = runOptimizer(obj, [1, 1], { lr: 0.1, maxIterations: 3 });
    expect(run[1].w[0]).toBeCloseTo(0.9, 12);
    expect(run[1].w[1]).toBeCloseTo(0.6, 12);
  });
  it("classifies regimes", () => {
    const H = [[1, 0], [0, 10]];
    expect(classifyQuadraticRegime(H, 0.05)).toBe("converging-monotone");
    expect(classifyQuadraticRegime(H, 0.15)).toBe("converging-oscillating");
    expect(classifyQuadraticRegime(H, 0.2)).toBe("borderline");
    expect(classifyQuadraticRegime(H, 0.3)).toBe("diverging");
  });
  it("counts evaluations", () => {
    const run = runOptimizer(makeObjective("isotropic", 1), [1, 1], { lr: 0.5, maxIterations: 5 });
    const last = run[run.length - 1];
    expect(last.gradEvals).toBe(last.iteration + 1);
  });
  it("gradient descent started exactly on a saddle stays there (zero gradient)", () => {
    const run = runOptimizer(makeObjective("saddle", 1), [0, 0], { lr: 0.1, maxIterations: 10 });
    expect(run[run.length - 1].w).toEqual([0, 0]);
  });
  it("momentum reaches the Rosenbrock minimum region", () => {
    const run = runOptimizer(makeObjective("rosenbrock", 10), [-1.2, 1], { lr: 0.005, momentum: 0.9, maxIterations: 20000, tolerance: 1e-6 });
    const w = run[run.length - 1].w;
    expect(w[0]).toBeCloseTo(1, 3);
    expect(w[1]).toBeCloseTo(1, 3);
  });
});
