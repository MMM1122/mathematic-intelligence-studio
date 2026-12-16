import { describe, expect, it } from "vitest";
import { createRng } from "@/lib/math/random";
import { ballToCubeRatio, distanceStats, knnExperiment, logGamma, shellFraction } from "@/lib/ml/high-dim";

describe("high-dimensional geometry", () => {
  it("log-gamma matches known values", () => {
    expect(Math.exp(logGamma(5))).toBeCloseTo(24, 8);
    expect(Math.exp(logGamma(0.5))).toBeCloseTo(Math.sqrt(Math.PI), 10);
  });
  it("ball/cube ratio: π/4 in 2-D, π/6 in 3-D, vanishing in high d", () => {
    expect(ballToCubeRatio(2)).toBeCloseTo(Math.PI / 4, 12);
    expect(ballToCubeRatio(3)).toBeCloseTo(Math.PI / 6, 12);
    expect(ballToCubeRatio(20)).toBeLessThan(1e-7);
  });
  it("almost all volume of a high-dimensional ball is near its surface", () => {
    expect(shellFraction(2, 0.05)).toBeCloseTo(0.0975, 6);
    expect(shellFraction(500, 0.01)).toBeGreaterThan(0.99);
  });
  it("relative contrast of distances shrinks with dimension", () => {
    const lo = distanceStats(createRng(1), 60, 2);
    const hi = distanceStats(createRng(1), 60, 500);
    expect(hi.contrast).toBeLessThan(lo.contrast / 10);
    expect(hi.sd / hi.mean).toBeLessThan(lo.sd / lo.mean);
  });
  it("standardisation rescues k-NN from a feature in huge units", () => {
    const base = { nTrain: 200, nTest: 200, noiseDims: 0, unitScale: 1000, k: 5 };
    const raw = knnExperiment(createRng(3), { ...base, standardise: false });
    const std = knnExperiment(createRng(3), { ...base, standardise: true });
    expect(raw).toBeLessThan(0.65);
    expect(std).toBeGreaterThan(0.8);
  });
});
