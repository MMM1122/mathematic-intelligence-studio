import { describe, expect, it } from "vitest";
import { median, runRace, sampleStarts, raceRows } from "@/lib/research/optimization-race";
import { battleRows, lambdaSensitivity, makeTrueWeights, runBattle } from "@/lib/research/regularization-battle";

describe("optimization race", () => {
  const base = { objective: "anisotropic" as const, param: 20, lr: 0.09, beta: 0.8, maxIterations: 2000, tolerance: 1e-6, trials: 12, seed: 7, startSpread: 1 };

  it("uses the same start for both methods in a trial and is reproducible", () => {
    const a = runRace(base);
    const b = runRace(base);
    expect(a.runs.map((r) => r.iterations)).toEqual(b.runs.map((r) => r.iterations));
    for (let t = 0; t < base.trials; t++) expect(a.runs[2 * t].start).toEqual(a.runs[2 * t + 1].start);
    expect(sampleStarts(base)).toHaveLength(12);
  });

  it("momentum is faster on an ill-conditioned quadratic (known result for suitable η, β)", () => {
    const r = runRace(base);
    expect(r.summary.gd.converged).toBe(12);
    expect(r.summary.momentum.converged).toBe(12);
    // Not guaranteed per start point: a start near the slow eigenvector can favour GD.
    expect(r.paired.momentumFaster).toBeGreaterThanOrEqual(9);
    expect(r.summary.momentum.medianIterations).toBeLessThan(r.summary.gd.medianIterations);
  });

  it("reports divergence instead of hiding it", () => {
    // λmax = κ = 20 for the anisotropic quadratic, so η = 0.11 > 2/20 diverges for GD.
    const r = runRace({ ...base, lr: 0.11, trials: 3 });
    expect(r.summary.gd.diverged).toBe(3);
  });

  it("median and CSV rows", () => {
    expect(median([3, 1, 2])).toBe(2);
    expect(median([4, 1, 2, 3])).toBe(2.5);
    expect(Number.isNaN(median([]))).toBe(true);
    const rows = raceRows(runRace({ ...base, trials: 2 }));
    expect(rows).toHaveLength(4);
    expect(rows[0]).not.toHaveProperty("path");
  });
});

describe("regularization battle", () => {
  const cfg = { features: 20, sparsity: 3, nTrain: 30, nTest: 200, noise: 1, correlation: 0.3, lambdaRidge: 5, lambdaLasso: 5, trials: 8, seed: 3 };

  it("true weights are sparse with the requested support", () => {
    const w = makeTrueWeights(10, 3);
    expect(w.filter((v) => v !== 0)).toHaveLength(3);
  });

  it("all estimators see identical data; ridge and lasso beat OLS when n is close to p", () => {
    const r = runBattle(cfg);
    expect(r.runs).toHaveLength(24);
    expect(r.summary.ridge.meanTestMse).toBeLessThan(r.summary.ols.meanTestMse);
    expect(r.summary.lasso.meanTestMse).toBeLessThan(r.summary.ols.meanTestMse);
    // OLS never has a lower training error than its own optimum: penalised fits train worse.
    expect(r.summary.ols.meanTrainMse).toBeLessThanOrEqual(r.summary.ridge.meanTrainMse + 1e-9);
    expect(r.summary.lasso.meanNonzero).toBeLessThan(cfg.features);
    expect(r.summary.ols.wins + r.summary.ridge.wins + r.summary.lasso.wins).toBe(cfg.trials);
  });

  it("λ → 0 recovers OLS and the sensitivity curve is reproducible", () => {
    const s = lambdaSensitivity({ ...cfg, nTrain: 60 }, [1e-8, 1, 10], 4);
    expect(s.ridge[0]).toBeCloseTo(s.ols, 4);
    expect(lambdaSensitivity({ ...cfg, nTrain: 60 }, [1e-8, 1, 10], 4)).toEqual(s);
    expect(Object.keys(battleRows(runBattle({ ...cfg, trials: 1 }))[0])).toContain("w20");
  });
});
