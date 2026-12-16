import { describe, expect, it } from "vitest";
import { createRng } from "@/lib/math/random";
import { pca, project, projectedVariance, reconstruct, reconstructionError, topComponents } from "@/lib/statistics/pca";
import { covarianceMatrix, variance } from "@/lib/statistics/descriptive";
import { svd } from "@/lib/linear-algebra/decompositions";
import { dot } from "@/lib/linear-algebra/matrix";

function cloud(seed: number, n = 200) {
  const rng = createRng(seed);
  return Array.from({ length: n }, () => {
    const a = rng.normal(0, 2);
    const b = rng.normal(0, 0.5);
    return [3 + 0.8 * a - 0.6 * b, -1 + 0.6 * a + 0.8 * b];
  });
}

describe("random seed reproducibility", () => {
  it("identical seeds give identical sequences", () => {
    const a = createRng(42);
    const b = createRng(42);
    for (let i = 0; i < 100; i++) expect(a.normal()).toBe(b.normal());
  });
  it("different seeds give different sequences", () => {
    expect(createRng(1).next()).not.toBe(createRng(2).next());
  });
  it("normal samples have approximately the right moments", () => {
    const r = createRng(9);
    const xs = Array.from({ length: 20000 }, () => r.normal(1, 2));
    const m = xs.reduce((a, b) => a + b, 0) / xs.length;
    expect(m).toBeCloseTo(1, 1);
    expect(Math.sqrt(variance(xs))).toBeCloseTo(2, 1);
  });
});

describe("PCA", () => {
  const X = cloud(5);
  const p = pca(X);
  it("components are orthonormal", () => {
    const [u1, u2] = topComponents(p, 2);
    expect(dot(u1, u1)).toBeCloseTo(1, 10);
    expect(dot(u1, u2)).toBeCloseTo(0, 10);
  });
  it("first component is close to the generating direction (0.8, 0.6)", () => {
    const [u1] = topComponents(p, 1);
    expect(Math.abs(dot(u1, [0.8, 0.6]))).toBeGreaterThan(0.99);
  });
  it("eigenvalues equal the variance of the projected scores", () => {
    const Z = project(p.centered, topComponents(p, 2));
    expect(variance(Z.map((z) => z[0]))).toBeCloseTo(p.eigenvalues[0], 8);
    expect(variance(Z.map((z) => z[1]))).toBeCloseTo(p.eigenvalues[1], 8);
  });
  it("explained variance ratios sum to 1", () => {
    expect(p.explainedVarianceRatio.reduce((a, b) => a + b, 0)).toBeCloseTo(1, 12);
  });
  it("PCA via covariance eigenvectors agrees with SVD of the centred data", () => {
    const { S, V } = svd(p.centered);
    const n = X.length;
    expect((S[0] * S[0]) / (n - 1)).toBeCloseTo(p.eigenvalues[0], 8);
    const v1 = V.map((r) => r[0]);
    expect(Math.abs(dot(v1, topComponents(p, 1)[0]))).toBeCloseTo(1, 8);
  });
  it("reconstruction with all components is exact", () => {
    const dirs = topComponents(p, 2);
    const Xh = reconstruct(project(p.centered, dirs), dirs, p.mean);
    expect(reconstructionError(X, Xh)).toBeLessThan(1e-20);
  });
  it("1-component reconstruction error equals (n−1)/n × discarded eigenvalue", () => {
    const dirs = topComponents(p, 1);
    const Xh = reconstruct(project(p.centered, dirs), dirs, p.mean);
    const n = X.length;
    expect(reconstructionError(X, Xh)).toBeCloseTo((p.eigenvalues[1] * (n - 1)) / n, 8);
  });
  it("no unit direction captures more variance than the first component", () => {
    const S = covarianceMatrix(X);
    for (let k = 0; k < 360; k += 3) {
      const a = (k * Math.PI) / 180;
      expect(projectedVariance(S, [Math.cos(a), Math.sin(a)])).toBeLessThanOrEqual(p.eigenvalues[0] + 1e-9);
    }
  });
  it("handles 3D → 2D", () => {
    const rng = createRng(11);
    const X3 = Array.from({ length: 100 }, () => {
      const a = rng.normal(0, 3);
      const b = rng.normal(0, 1);
      return [a, b, 0.5 * a + 0.01 * rng.normal()];
    });
    const q = pca(X3);
    expect(q.explainedVarianceRatio[0] + q.explainedVarianceRatio[1]).toBeGreaterThan(0.999);
  });
});
