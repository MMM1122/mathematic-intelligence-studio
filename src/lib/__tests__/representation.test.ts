import { ratingMask } from "@/lib/ml/factors";
import { it, expect } from "vitest";
import { dbscan, outliers, densityData } from "@/lib/ml/density";
import { distances, metric, paths, stress, tsne } from "@/lib/ml/manifold";
import { lowRank, comparePCA, recommend, ratings } from "@/lib/ml/factors";
import { reconstructionError } from "@/lib/statistics/pca";
it("counts self, noise, and undefined spreads", () => {
  const d = dbscan(
    [
      [0, 0],
      [1, 0],
      [2, 0],
      [9, 0],
    ],
    1,
    3,
  );
  expect(d.labels).toEqual([0, 0, 0, -1]);
  expect(d.core).toEqual([false, true, false, false]);
  expect(outliers(densityData(4, 3), 1, 0)[0].slice(0, 2)).toEqual([null, null]);
  expect(outliers(densityData(4, 4), 1, 0)[0][1]).toBeNull();
});
it("bounds dictionary columns, handles zero inputs and tied singular values", () => {
  for (const kind of [1, 2, 3]) {
    const r = lowRank(
      [
        [0, 0],
        [0, 0],
      ],
      1,
      kind,
      4,
    );
    expect(r.error).toBe(0);
  }
  const X = [
    [1, 1],
    [1, -1],
    [-1, 1],
    [-1, -1],
  ];
  expect(comparePCA(X, 2, 2).error).toBeCloseTo(0, 10);
  expect(comparePCA(X, 1, 2).ratio).toBeCloseTo(0.5);
  const A = [
      [1, 0],
      [0, 2],
      [0, 0],
    ],
    r = lowRank(A, 2, 2, 4);
  expect([...r.B.flat(), ...r.H.flat()].every((x) => x >= 0)).toBe(true);
  expect(Math.hypot(...r.B.map((row) => row[0]))).toBeLessThanOrEqual(1 + 1e-10);
  expect(r.error).toBeCloseTo(reconstructionError(A, r.recon));
});
it("respects masks even when an observed rating is zero", () => {
  const M = ratings.map((r) => r.map(() => 1));
  M[0][0] = 0;
  M[1][1] = 2;
  const fit = (R: number[][]) => recommend(R, M, 2, 0.1, 0);
  const r = fit(ratings),
    copy = ratings.map((row) => row.slice());
  copy[0][0] = 10000;
  copy[1][1] = 0;
  expect(fit(copy).prediction).toEqual(r.prediction);
  copy[0][2] = 1;
  expect(fit(copy).prediction).not.toEqual(r.prediction);
  expect(
    recommend(
      copy,
      M.map((row) => row.map(() => 0)),
      1,
      0.2,
      0,
    ).rmse,
  ).toBeNull();
});
it("detects disconnected graphs and runs both optimization objectives", () => {
  const D = distances([[0], [1], [9], [10]]);
  expect(paths(D, 1).G[0][3]).toBe(Infinity);
  expect(stress(D, metric(D, 20))).toBeCloseTo(0);
  const t = tsne(D, 2, 7, 80);
  expect(t.kl).toBeLessThan(tsne(D, 2, 7, 0).kl);
  expect(t.Z).toEqual(tsne(D, 2, 7, 80).Z);
});

it("changes only the overridden cell when editing a seeded mask", () => {
  const roles = ratings.map((row) => row.map(() => 3));
  const expected = ratingMask(roles, 0.43, 9);
  expected[0][0] = roles[0][0] = expected[0][0] === 1 ? 2 : 1;
  expect(ratingMask(roles, 0.43, 9)).toEqual(expected);
});
