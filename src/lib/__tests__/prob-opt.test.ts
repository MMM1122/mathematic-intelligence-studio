import { describe, expect, it } from "vitest";
import { createRng } from "@/lib/math/random";
import { DISTS, bivariateNormal, density, moments, sample, type DistId } from "@/lib/statistics/distributions";
import { betaInterval, betaPosterior, diagnostic, gaussianLogLik, gaussianMLE } from "@/lib/statistics/bayes";
import { ROSENBROCK, initState, makeRegression, project, regressionOptimum, step, type OptConfig } from "@/lib/optimization/optimizers";
import { correlation } from "@/lib/statistics/descriptive";

const defaults = (id: DistId) => Object.fromEntries(DISTS[id].params.map((q) => [q.key, q.def]));

describe("distributions", () => {
  it("pmfs sum to 1 and pdfs integrate to 1, with matching means", () => {
    for (const id of Object.keys(DISTS) as DistId[]) {
      const p = defaults(id);
      let mass = 0, m1 = 0;
      if (DISTS[id].discrete) for (let k = 0; k < 400; k++) { const d = density(id, p, k); mass += d; m1 += k * d; }
      else { const h = 1e-3; for (let x = -15; x < 40; x += h) { const d = density(id, p, x + h / 2); mass += d * h; m1 += (x + h / 2) * d * h; } }
      expect(mass).toBeCloseTo(1, 3);
      expect(m1).toBeCloseTo(moments(id, p).mean, 2);
    }
  });
  it("sample means approach the true mean (seeded)", () => {
    const rng = createRng(11);
    for (const id of Object.keys(DISTS) as DistId[]) {
      const p = defaults(id);
      const { mean, variance } = moments(id, p);
      let s = 0;
      const N = 20000;
      for (let i = 0; i < N; i++) s += sample(id, p, rng);
      expect(Math.abs(s / N - mean)).toBeLessThan(5 * Math.sqrt(variance / N) + 1e-9);
    }
  });
  it("bivariate normal has the requested correlation", () => {
    const pts = bivariateNormal(20000, 0.7, createRng(3));
    expect(correlation(pts.map((q) => q[0]), pts.map((q) => q[1]))).toBeCloseTo(0.7, 1);
  });
});

describe("Bayes and MLE", () => {
  it("base-rate: 1% prevalence, 90% sensitivity, 91% specificity → PPV ≈ 9%", () => {
    const d = diagnostic(0.01, 0.9, 0.91);
    expect(d.ppv).toBeCloseTo(9 / (9 + 89.1), 6);
    expect(d.tp + d.fn + d.fp + d.tn).toBeCloseTo(1000, 9);
  });
  it("Beta posterior is conjugate; MAP→MLE as data grows; interval contains the mean", () => {
    const post = betaPosterior(2, 2, 7, 10);
    expect([post.a, post.b]).toEqual([9, 5]);
    expect(post.map).toBeCloseTo(8 / 12, 12);
    const big = betaPosterior(2, 2, 7000, 10000);
    expect(Math.abs(big.map - big.mle)).toBeLessThan(1e-3);
    const [lo, hi] = betaInterval(post.a, post.b);
    expect(lo).toBeLessThan(post.mean);
    expect(hi).toBeGreaterThan(post.mean);
  });
  it("Gaussian MLE maximises the log-likelihood", () => {
    const rng = createRng(5);
    const data = Array.from({ length: 50 }, () => rng.normal(1, 2));
    const m = gaussianMLE(data);
    const best = gaussianLogLik(data, m.mu, m.sigma);
    for (const [dm, ds] of [[0.1, 0], [-0.1, 0], [0, 0.1], [0, -0.1]]) expect(gaussianLogLik(data, m.mu + dm, m.sigma + ds)).toBeLessThan(best);
  });
});

describe("optimizers", () => {
  const base: OptConfig = { method: "gd", lr: 0.1, beta: 0.9, batch: 8, damping: 0, constraint: "none", radius: 1 };
  it("Newton solves the least-squares quadratic in one step", () => {
    const P = makeRegression(1);
    const s = step(P, initState(P, [3, 2]), { ...base, method: "newton", lr: 1 }, createRng(1));
    const opt = regressionOptimum(P);
    expect(s.w[0]).toBeCloseTo(opt[0], 8);
    expect(s.w[1]).toBeCloseTo(opt[1], 8);
  });
  it("GD converges on regression; SGD gets close but keeps fluctuating", () => {
    const P = makeRegression(2);
    const opt = regressionOptimum(P);
    let g = initState(P, [3, 2]), sg = initState(P, [3, 2]);
    const rng = createRng(4);
    for (let i = 0; i < 400; i++) { g = step(P, g, base, rng); sg = step(P, sg, { ...base, method: "sgd", batch: 4, lr: 0.05 }, rng); }
    expect(Math.hypot(g.w[0] - opt[0], g.w[1] - opt[1])).toBeLessThan(1e-4);
    expect(P.f(sg.w) - P.f(opt)).toBeLessThan(0.1);
    expect(sg.gradEvals).toBeLessThan(g.gradEvals);
  });
  it("damped Newton reaches the Rosenbrock minimum", () => {
    let s = initState(ROSENBROCK, [-1.2, 1]);
    for (let i = 0; i < 60; i++) s = step(ROSENBROCK, s, { ...base, method: "newton", lr: 1, damping: 1 }, createRng(0));
    expect(s.w[0]).toBeCloseTo(1, 4);
  });
  it("projection keeps iterates feasible", () => {
    expect(Math.hypot(...project([3, 4], "ball", 1))).toBeCloseTo(1, 12);
    expect(project([3, -4], "box", 1)).toEqual([1, -1]);
    const P = makeRegression(3);
    let s = initState(P, [0, 0]);
    for (let i = 0; i < 100; i++) s = step(P, s, { ...base, constraint: "ball", radius: 0.5 }, createRng(0));
    expect(Math.hypot(...s.w)).toBeLessThanOrEqual(0.5 + 1e-12);
  });
});
