import { it, expect } from "vitest";
import { trainPair, noiseComparison } from "@/lib/ml/training";
import { autodiff } from "@/lib/ml/autodiff";
import { image, initialKernel, window2d, cnnSample, cnnFit, type WindowOptions } from "@/lib/ml/windows";
import { lectures, href, sets } from "@/data/cpsc340/curriculum";
import { practice, topic } from "@/data/cpsc340/practice";
it("matches sample budgets and restores actual best weights", () => {
  for (const classes of [2, 3]) {
    const r = trainPair(7, classes, 6, 0.2, true, false, true, 20);
    expect(r[0].history[0].train).toBe(r[1].history[0].train);
    for (const m of r) expect(m.final.val).toBeCloseTo(Math.min(...m.history.map((h) => h.val)), 10);
    expect(r[1].history[1].updates).toBe(8);
  }
  expect(Math.abs(noiseComparison(3).at(-1)![1])).toBeLessThan(0.00001);
});
it("distinguishes correlation, convolution, padding and stride", () => {
  const w = window2d(image, initialKernel, 0, 1, false, 0, 0);
  expect(w.Z).toHaveLength(3);
  expect(w.Z[0]).toHaveLength(3);
  expect(window2d(image, initialKernel, 0, 1, true, 0, 0).Z[0][0]).toBe(-w.Z[0][0]);
  expect(w.Z[0][0]).toBe(3);
  expect(window2d(image, initialKernel, 1, 2, false, 0, 0).Z).toHaveLength(3);
});
it("checks a shared kernel gradient across windows", () => {
  const opts: WindowOptions = [1, 1, true, 2, 1],
    r = cnnFit(initialKernel, opts, 7, 2);
  const loss = (h: number) =>
    cnnSample(
      r.X,
      r.y,
      r.K.map((a, i) => a.map((x, j) => (i === 0 && j === 1 ? x + h : x))),
      r.W,
      opts,
    ).loss;
  const h = 1e-5,
    d = (loss(h) - loss(-h)) / (2 * h);
  expect(Math.abs(d - r.dK[0][1])).toBeLessThan(1e-7 + 1e-6 * Math.abs(d));
});
it("accumulates both paths through u", () => {
  const r = autodiff(2, 3, 0, 7);
  expect(r.values).toEqual([2, 3, 6, 36, 42]);
  expect(r.adj).toEqual([39, 26, 13, 1, 1]);
  expect(r.tangent[4]).toBe(39);
  expect(autodiff(2, 3, 1, 7).tangent[4]).toBe(26);
  expect(autodiff(2, 3, 0, 5).adj[2]).toBe(1);
  expect(r.diff).toBeCloseTo(39, 7);
});
it("resolves every lecture target and all six practice groups", () => {
  for (const l of lectures) for (const k of l.targets) expect(href(k), k).toBeTruthy();
  for (const s of sets) expect(Object.keys(practice).some((k) => topic(k)?.set === s)).toBe(true);
  for (const k of Object.keys(practice)) expect(href(k, "reconstruct")).toBeTruthy();
});
