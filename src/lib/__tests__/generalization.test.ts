import { describe, expect, it } from "vitest";
import { createRng } from "@/lib/math/random";
import { covariateShift, cvPolynomial, kFolds, leakageDemo } from "@/lib/ml/generalization";
import { sampleDataset, TRUE_FUNCTIONS } from "@/lib/ml/regression";

describe("generalization", () => {
  it("k folds partition the data into near-equal parts", () => {
    const f = kFolds(23, 5, createRng(1));
    const counts = [0, 1, 2, 3, 4].map((k) => f.filter((v) => v === k).length);
    expect(counts.reduce((a, b) => a + b)).toBe(23);
    expect(Math.max(...counts) - Math.min(...counts)).toBeLessThanOrEqual(1);
  });

  it("training error falls with degree while CV error does not keep falling", () => {
    const rng = createRng(3);
    const dom: [number, number] = [-3, 3];
    const pts = sampleDataset(rng, 30, 0.4, TRUE_FUNCTIONS.sine.f, dom);
    const fresh = sampleDataset(rng, 500, 0.4, TRUE_FUNCTIONS.sine.f, dom);
    const rows = cvPolynomial(pts, [1, 3, 5, 9, 12], kFolds(30, 5, rng), 5, fresh, dom);
    for (let i = 1; i < rows.length; i++) expect(rows[i].trainMse).toBeLessThanOrEqual(rows[i - 1].trainMse + 1e-9);
    const best = rows.reduce((a, b) => (b.cvMse < a.cvMse ? b : a));
    expect(best.degree).toBeLessThan(12);
    expect(rows[rows.length - 1].cvMse).toBeGreaterThan(best.cvMse);
  });

  it("feature selection outside CV is optimistic on pure-noise labels; inside CV is not", () => {
    let leaky = 0;
    let honest = 0;
    let base = 0;
    for (let s = 0; s < 5; s++) {
      const r = leakageDemo(createRng(10 + s), 50, 300, 8, 5);
      leaky += r.leakyCv / 5;
      honest += r.honestCv / 5;
      base += r.baseline / 5;
    }
    expect(leaky).toBeLessThan(0.75 * base);
    expect(honest).toBeGreaterThan(0.9 * base);
  });

  it("error grows under covariate shift for a flexible model", () => {
    const { rows } = covariateShift(createRng(4), TRUE_FUNCTIONS.sine.f, 7, 0.2, [0, 1, 2]);
    expect(rows[2].shiftedMse).toBeGreaterThan(rows[0].shiftedMse * 5);
  });
});
