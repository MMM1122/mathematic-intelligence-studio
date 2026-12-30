import { it, expect } from "vitest";
import { robust, residualLoss } from "@/lib/ml/robust";
import { ensemble } from "@/lib/ml/ensembles";
import { makeDataset, knnPredictProba } from "@/lib/ml/classification";
import { multi, gram, softmax, kernelFit, kernelLoss, perceptron } from "@/lib/ml/scores";
import { bernoulli, selection, mapCost, sample, transform, describe } from "@/lib/ml/features";
import { createRng } from "@/lib/math/random";
import { fitOLS } from "@/lib/ml/regularization";
function derivative(loss: (x: number) => number, x: number, value: number) {
  const h = 1e-5,
    delta = (loss(x + h) - loss(x - h)) / (2 * h);
  expect(Math.abs(delta - value)).toBeLessThan(1e-7 + 1e-6 * Math.abs(value));
}
it("uses square root weights, handles singular fits and smooth derivatives", () => {
  const X = [
    [1, 2],
    [2, 4],
    [3, 12],
  ];
  expect(robust(X, 1, [1, 1, 1])!.m).toBeCloseTo(fitOLS([[1], [2], [3]], [2, 4, 12]).w[0]);
  expect(robust(X, 1, [1, 1, 0])!.m).toBeCloseTo(2);
  expect(robust(X, 1, [0, 0, 0])).toBeNull();
  expect(
    robust(
      [
        [0, 0],
        [0, 1],
      ],
      0,
    ),
  ).toBeNull();
  expect(residualLoss(1000, 2).loss).toBe(1000);
  derivative((x) => residualLoss(x, 2).loss, 2, Math.tanh(2));
});
it("replays forest, restricts OOB, normalizes boosts and stops stumps", () => {
  const d = makeDataset("moons", 24, 0.1, createRng(7));
  for (const k of [1, 2, 3, 4]) {
    const model = ensemble(d, k, 6, 3, 0.5, 7);
    expect(model.rounds).toEqual(ensemble(d, k, 6, 3, 0.5, 7).rounds);
    for (const r of model.rounds) expect(r.weights.reduce((a, b) => a + b, 0)).toBeCloseTo(1);
    if (k < 3)
      model.oob.forEach((votes, i) =>
        expect(votes).toEqual(model.models.flatMap((h, t) => (model.rounds[t].counts[i] ? [] : [h(d.X[i])]))),
      );
  }
  expect(
    ensemble(
      {
        X: [
          [0, 0],
          [0, 0],
        ],
        y: [0, 1],
      },
      3,
      4,
      1,
      1,
      2,
    ).stop,
  ).toBe("weak");
  expect(
    ensemble(
      {
        X: [
          [0, 0],
          [0, 1],
        ],
        y: [0, 1],
      },
      3,
      4,
      1,
      1,
      2,
    ).stop,
  ).toBe("perfect");
});
it("checks the sample axis in Softmax and intercept gradient", () => {
  expect(softmax([10001, 10002, 10003])).toEqual(softmax([1, 2, 3]));
  const m = (x: number, b = 0) => multi([[1], [2]], [0, 2], [[x, 0, 1]], [0, b, 0]);
  const r = m(2);
  r.P.forEach((p) => expect(p.reduce((a, b) => a + b, 0)).toBeCloseTo(1));
  derivative((x) => m(x).loss, 2, r.dW[0][0]);
  derivative((x) => m(2, x).loss, 0, r.db[1]);
  expect(perceptron([[1, 2]], [-1], 1).w).toEqual([-1, -1, -2]);
});
it("checks kernel symmetry, covariance penalty and near duplicates", () => {
  const X = [
      [1, 2],
      [1, 2 + 1e-10],
      [2, 3],
    ],
    y = [0, 1, 0],
    K = gram(X, X, 2, 1);
  K.forEach((r, i) => r.forEach((v, j) => expect(v).toBe(i === j ? 1 : K[j][i])));
  expect(gram([[0, 1]], X, 2, 1)).toHaveLength(1);
  expect(gram([[0, 1]], X, 2, 1)[0]).toHaveLength(3);
  expect(() => gram(X, X, 2, 0)).toThrow();
  const fun = (x: number) => kernelLoss(K, y, [1, x, -2], 1, 0.1);
  derivative((x) => fun(x).loss, 1, fun(1).grad[1]);
  expect(kernelFit(X, y, 2, 0.5, 2, 0.01).alpha.every(Number.isFinite)).toBe(true);
});
it("distinguishes impossible events from OOV and counts binary outcomes", () => {
  expect(bernoulli(["a", "b"], [0, 1], "a b", 0).posterior).toBeNull();
  expect(bernoulli(["a", "b"], [0, 1], "a a c", 1).classes[0].theta).toEqual([2 / 3, 1 / 3]);
  expect(mapCost([0], 1, 0, 1, 3, 2).lambda).toBe(2.25);
});
it("counts variance and intercept in BIC and compares CV in folds", () => {
  const r = selection(5, 2, 2);
  expect(r[0].mse).toBeLessThanOrEqual(r[1].mse + 1e-10);
  expect(r[0].bic - r[0].aic).toBeCloseTo(4 * (Math.log(36) - 2));
  expect(r.every((x) => Number.isFinite(x.cv))).toBe(true);
});
it("fits transforms inside training and uses stable distance ties", () => {
  const out = transform(sample, [1, 1, 1, 0, 1])!;
  expect(out.categories).toEqual(["A", "B"]);
  expect(out.vocab).not.toContain("snow");
  expect(out.X[7][0]).toBe(0);
  expect(describe([])).toBeNull();
  const d = {
    X: [
      [2, 0],
      [1.1, 1.1],
    ] as [number, number][],
    y: [0, 1],
  };
  expect(knnPredictProba(d, 1, [0, 0], [1, 1], "L1")).toBe(0);
  expect(knnPredictProba(d, 1, [0, 0], [1, 1], "L∞")).toBe(1);
});
