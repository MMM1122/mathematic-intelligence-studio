import { describe, expect, it } from "vitest";
import { createRng } from "@/lib/math/random";
import { finiteDifferenceGradient } from "@/lib/optimization/objectives";
import {
  accuracy, fitGaussianNB, fitTree, hingeLoss, hingeSubgrad, impurity, knnPredictProba, logisticGrad, logisticLoss, makeDataset, makeFeatureMap, nbProba, sigmoid, treeDepth, treeLeaves, treeProba,
} from "@/lib/ml/classification";

const rng = () => createRng(5);

describe("classification", () => {
  it("datasets are balanced and seeded", () => {
    const a = makeDataset("moons", 100, 0, rng());
    const b = makeDataset("moons", 100, 0, rng());
    expect(a).toEqual(b);
    expect(a.y.filter((v) => v === 1).length).toBe(50);
  });

  it("1-NN has zero training error on distinct points; k = n predicts the base rate", () => {
    const d = makeDataset("xor", 40, 0.05, rng());
    const pred = d.X.map((x) => (knnPredictProba(d, 1, x) >= 0.5 ? 1 : 0));
    expect(accuracy(pred, d.y)).toBe(1);
    expect(knnPredictProba(d, 40, [0, 0])).toBeCloseTo(0.5);
  });

  it("logistic gradient matches finite differences", () => {
    const d = makeDataset("blobs", 30, 0, rng());
    const phi = makeFeatureMap("quadratic");
    const F = d.X.map(phi);
    const w = [0.1, -0.3, 0.2, 0.05, -0.1, 0.3];
    const g = logisticGrad(w, F, d.y, 0.1);
    const fd = finiteDifferenceGradient((v) => logisticLoss(v, F, d.y, 0.1), w);
    g.forEach((v, i) => expect(v).toBeCloseTo(fd[i], 5));
    expect(sigmoid(-800)).toBeGreaterThanOrEqual(0);
    expect(sigmoid(800)).toBe(1);
  });

  it("hinge subgradient matches finite differences away from kinks", () => {
    const d = makeDataset("blobs", 30, 0, rng());
    const F = d.X.map(makeFeatureMap("linear"));
    const w = [0.013, 0.31, -0.17];
    const g = hingeSubgrad(w, F, d.y, 0.05);
    const fd = finiteDifferenceGradient((v) => hingeLoss(v, F, d.y, 0.05), w, 1e-7);
    g.forEach((v, i) => expect(v).toBeCloseTo(fd[i], 4));
  });

  it("impurity is maximal at p = 1/2 and zero for pure nodes", () => {
    expect(impurity(0.5, "entropy")).toBeCloseTo(1);
    expect(impurity(0.5, "gini")).toBeCloseTo(0.5);
    expect(impurity(1, "gini")).toBe(0);
  });

  it("a deep tree fits XOR, a stump cannot", () => {
    const d = makeDataset("xor", 200, 0.02, rng());
    const deep = fitTree(d, 6, 1, "gini");
    const stump = fitTree(d, 1, 1, "gini");
    const acc = (t: typeof deep) => accuracy(d.X.map((x) => (treeProba(t, x) >= 0.5 ? 1 : 0)), d.y);
    expect(acc(deep)).toBeGreaterThan(0.97);
    expect(acc(stump)).toBeLessThan(0.75);
    expect(treeDepth(deep)).toBeLessThanOrEqual(6);
    expect(treeLeaves(stump)).toBeLessThanOrEqual(2);
  });

  it("naive Bayes separates blobs and returns probabilities", () => {
    const d = makeDataset("blobs", 200, 0, rng());
    const m = fitGaussianNB(d);
    expect(m.prior[0] + m.prior[1]).toBeCloseTo(1);
    const p = d.X.map((x) => nbProba(m, x));
    p.forEach((v) => expect(v >= 0 && v <= 1).toBe(true));
    expect(accuracy(p.map((v) => (v >= 0.5 ? 1 : 0)), d.y)).toBeGreaterThan(0.85);
  });

  it("rbf feature map has one bump per landmark plus a bias", () => {
    const phi = makeFeatureMap("rbf", [[0, 0], [1, 1]], 0.5);
    const f = phi([0, 0]);
    expect(f).toHaveLength(3);
    expect(f[1]).toBe(1);
  });
});
