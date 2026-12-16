import { describe, expect, it } from "vitest";
import { GENERATORS, applyEasing, defaultParams, ease, isComposition, resolveLayer, sampleLayer, sonifyLayer, type Layer } from "@/lib/composer/generators";

const layer: Layer = { id: "a", generator: "lissajous", params: defaultParams("lissajous"), color: "gold", opacity: 1, scale: 1, rotation: 0, lineWidth: 1.5, keyframes: [{ target: "a", from: 1, to: 5 }, { target: "rotation", from: 0, to: Math.PI }] };

describe("composer", () => {
  it("ease is monotone with fixed endpoints", () => {
    expect(ease(0)).toBe(0);
    expect(ease(1)).toBe(1);
    expect(ease(0.5)).toBe(0.5);
    for (let u = 0; u < 1; u += 0.05) expect(ease(u + 0.05)).toBeGreaterThanOrEqual(ease(u));
  });
  it("keyframes interpolate parameters and transforms", () => {
    expect(resolveLayer(layer, 0).params.a).toBe(1);
    expect(resolveLayer(layer, 1).params.a).toBe(5);
    expect(resolveLayer(layer, 0.5).params.a).toBe(3);
    expect(resolveLayer(layer, 1).rotation).toBeCloseTo(Math.PI);
    expect(layer.params.a).toBe(3); // input not mutated
  });
  it("every generator stays within the scaled unit disc", () => {
    for (const g of Object.values(GENERATORS)) {
      const pts = sampleLayer({ ...layer, generator: g.id, params: defaultParams(g.id), keyframes: [], scale: 2 }, 800);
      for (const [x, y] of pts) expect(Math.hypot(x, y)).toBeLessThanOrEqual(2 * Math.SQRT2 + 1e-9);
    }
  });
  it("rotation preserves distances from the origin", () => {
    const a = sampleLayer({ ...layer, keyframes: [] }, 50);
    const b = sampleLayer({ ...layer, keyframes: [], rotation: 1.1 }, 50);
    a.forEach((p, i) => expect(Math.hypot(...p)).toBeCloseTo(Math.hypot(...b[i]), 12));
  });
  it("validates saved compositions", () => {
    expect(isComposition({ version: 1, duration: 10, layers: [layer] })).toBe(true);
    expect(isComposition({ version: 2, duration: 10, layers: [] })).toBe(false);
    expect(isComposition({ version: 1, duration: 10, layers: [{ ...layer, generator: "evil" }] })).toBe(false);
  });
  it("timed segments: from before the window, interpolate inside, hold after", () => {
    const L: Layer = { ...layer, keyframes: [{ target: "a", from: 1, to: 3, start: 0.2, end: 0.4, easing: "linear" }, { target: "a", from: 3, to: 7, start: 0.6, end: 1, easing: "linear" }] };
    expect(resolveLayer(L, 0).params.a).toBe(1);
    expect(resolveLayer(L, 0.3).params.a).toBeCloseTo(2);
    expect(resolveLayer(L, 0.5).params.a).toBe(3);
    expect(resolveLayer(L, 0.8).params.a).toBeCloseTo(5);
    expect(resolveLayer(L, 1).params.a).toBe(7);
  });
  it("easings fix the endpoints", () => {
    for (const e of ["smooth", "linear", "in", "out", "hold"] as const) {
      expect(applyEasing(e, 0)).toBe(0);
      expect(applyEasing(e, 1)).toBe(1);
    }
    expect(applyEasing("hold", 0.99)).toBe(0);
  });
  it("sonification maps height to pitch within two octaves and opacity to level", () => {
    for (let u = 0; u < 1; u += 0.07) {
      const s = sonifyLayer({ ...layer, keyframes: [], opacity: 0.4 }, u);
      expect(s.freq).toBeGreaterThanOrEqual(220 - 1e-9);
      expect(s.freq).toBeLessThanOrEqual(880 + 1e-9);
      expect(Math.abs(s.pan)).toBeLessThanOrEqual(1);
      expect(s.level).toBe(0.4);
    }
  });
});
