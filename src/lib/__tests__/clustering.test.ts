import { describe, expect, it } from "vitest";
import { createRng } from "@/lib/math/random";
import { agglomerative, assign, cutTree, inertia, initCentroids, kmeans, leafOrder, makeBlobs, randIndex, update } from "@/lib/ml/clustering";

describe("k-means", () => {
  const { X, truth } = makeBlobs(createRng(2), 150, 3, 0.25);
  it("objective never increases (alternating minimisation)", () => {
    const r = kmeans(X, 3, "random-points", createRng(9));
    for (let i = 1; i < r.history.length; i++) expect(r.history[i]).toBeLessThanOrEqual(r.history[i - 1] + 1e-9);
  });
  it("update step moves each centre to its cluster mean (minimises inertia for fixed z)", () => {
    const C = initCentroids(X, 3, "kmeans++", createRng(1));
    const z = assign(X, C);
    const { C: C2 } = update(X, z, C);
    expect(inertia(X, z, C2)).toBeLessThanOrEqual(inertia(X, z, C) + 1e-9);
  });
  it("recovers well-separated blobs with k-means++", () => {
    const r = kmeans(X, 3, "kmeans++", createRng(4));
    expect(randIndex(r.z, truth)).toBeGreaterThan(0.95);
  });
  it("reports an empty cluster instead of inventing a centre", () => {
    const { empty } = update([[0, 0], [1, 1]], [0, 0], [[0, 0], [99, 99]]);
    expect(empty).toEqual([1]);
  });
});

describe("agglomerative", () => {
  const X: [number, number][] = [[0, 0], [0, 0.1], [5, 5], [5, 5.2], [10, 0]];
  it("merges the closest pair first and heights are monotone for single linkage", () => {
    const m = agglomerative(X, "single");
    expect(m).toHaveLength(4);
    expect(m[0].height).toBeCloseTo(0.1);
    for (let i = 1; i < m.length; i++) expect(m[i].height).toBeGreaterThanOrEqual(m[i - 1].height);
  });
  it("cutting at k gives k clusters and leaf order is a permutation", () => {
    for (const link of ["single", "complete", "average"] as const) {
      const m = agglomerative(X, link);
      expect(new Set(cutTree(5, m, 3)).size).toBe(3);
      expect([...leafOrder(5, m)].sort()).toEqual([0, 1, 2, 3, 4]);
    }
    const z = cutTree(5, agglomerative(X, "average"), 3);
    expect(z[0]).toBe(z[1]);
    expect(z[2]).toBe(z[3]);
    expect(z[4]).not.toBe(z[0]);
  });
});
