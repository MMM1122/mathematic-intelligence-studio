import { describe, expect, it } from "vitest";
import { GENERATORS, applyEasing, defaultParams, ease, isComposition, layerVisible, localTime, lorenzTrajectory, perturbation, resolveLayer, sampleLayer, sonifyLayer, type Layer } from "@/lib/composer/generators";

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

describe("composer timing, offset, seed and chaos", () => {
  const base: Layer = { id: "b", generator: "rose", params: defaultParams("rose"), color: "gold", opacity: 1, scale: 1, rotation: 0, lineWidth: 1, keyframes: [{ target: "scale", from: 0, to: 1 }] };
  it("layer window maps the global timeline onto layer-local time", () => {
    const l = { ...base, start: 0.5, end: 1 };
    expect(layerVisible(l, 0.4)).toBe(false);
    expect(layerVisible(l, 0.6)).toBe(true);
    expect(localTime(l, 0.5)).toBe(0);
    expect(localTime(l, 0.75)).toBeCloseTo(0.5);
    expect(resolveLayer(l, 0.75).scale).toBeCloseTo(0.5);
  });
  it("speed runs the layer clock faster and then holds", () => {
    const l = { ...base, speed: 2 };
    expect(localTime(l, 0.25)).toBeCloseTo(0.5);
    expect(localTime(l, 0.9)).toBe(1);
  });
  it("offsets translate every sample", () => {
    const a = sampleLayer(base, 50);
    const b = sampleLayer({ ...base, offsetX: 0.3, offsetY: -0.2 }, 50);
    a.forEach(([x, y], i) => {
      expect(b[i][0] - x).toBeCloseTo(0.3);
      expect(b[i][1] - y).toBeCloseTo(-0.2);
    });
  });
  it("perturbation is deterministic per seed and bounded by its amplitude", () => {
    const p1 = perturbation(5, 0.2);
    const p2 = perturbation(5, 0.2);
    const p3 = perturbation(6, 0.2);
    expect(p1(0.37)).toEqual(p2(0.37));
    expect(p1(0.37)).not.toEqual(p3(0.37));
    for (let v = 0; v <= 1; v += 0.01) {
      const [x, y] = p1(v);
      expect(Math.abs(x)).toBeLessThanOrEqual(0.2 + 1e-12);
      expect(Math.abs(y)).toBeLessThanOrEqual(0.2 + 1e-12);
    }
    expect(perturbation(5, 0)(0.3)).toEqual([0, 0]);
  });
  it("Lorenz trajectories stay in the unit disc and diverge from a 1e-6 change", () => {
    const a = lorenzTrajectory(10, 28, 2.67, 0.1);
    const b = lorenzTrajectory(10, 28, 2.67, 0.100001);
    expect(a.every(([x, y]) => Math.hypot(x, y) <= 1 + 1e-9)).toBe(true);
    expect(Math.hypot(a[10][0] - b[10][0], a[10][1] - b[10][1])).toBeLessThan(1e-4);
    const far = Math.max(...a.slice(4000).map(([x, y], i) => Math.hypot(x - b[4000 + i][0], y - b[4000 + i][1])));
    expect(far).toBeGreaterThan(0.2);
  });
});
