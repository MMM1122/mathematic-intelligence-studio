import { describe, expect, it } from "vitest";
import { dft, evaluateSeries, presetShape, squareWavePartialSum } from "@/lib/simulations/fourier";
import { integrateLorenz, LORENZ_CLASSIC, distance3, rk4Step } from "@/lib/simulations/lorenz";
import { SnapshotHistory } from "@/lib/simulations/history";
import { migrate, mergeItems, parseLibrary, serialize, type LibraryItem } from "@/lib/storage/library";
import { toCSV } from "@/lib/storage/export";

describe("Fourier", () => {
  it("full DFT series reproduces the samples", () => {
    const pts = presetShape("trefoil", 64);
    const c = dft(pts);
    pts.forEach((p, n) => {
      const z = evaluateSeries(c, n / pts.length);
      expect(z.re).toBeCloseTo(p.re, 9);
      expect(z.im).toBeCloseTo(p.im, 9);
    });
  });
  it("square wave partial sums approach ±1 away from jumps", () => {
    expect(squareWavePartialSum(Math.PI / 2, 200)).toBeCloseTo(1, 2);
    expect(squareWavePartialSum(-Math.PI / 2, 200)).toBeCloseTo(-1, 2);
  });
});

describe("Lorenz", () => {
  it("RK4 converges at fourth order on a short horizon", () => {
    const s0: [number, number, number] = [1, 1, 1];
    const ref = integrateLorenz(s0, LORENZ_CLASSIC, 0.0001, 1000).at(-1)!;
    const e1 = distance3(integrateLorenz(s0, LORENZ_CLASSIC, 0.01, 10).at(-1)!, ref);
    const e2 = distance3(integrateLorenz(s0, LORENZ_CLASSIC, 0.005, 20).at(-1)!, ref);
    expect(e1 / e2).toBeGreaterThan(10); // ≈ 16 for 4th order
  });
  it("is deterministic", () => {
    expect(rk4Step([1, 2, 3], 0.01, LORENZ_CLASSIC)).toEqual(rk4Step([1, 2, 3], 0.01, LORENZ_CLASSIC));
  });
  it("shows sensitivity to initial conditions", () => {
    const a = integrateLorenz([1, 1, 1], LORENZ_CLASSIC, 0.01, 6000).at(-1)!;
    const b = integrateLorenz([1 + 1e-8, 1, 1], LORENZ_CLASSIC, 0.01, 6000).at(-1)!;
    expect(distance3(a, b)).toBeGreaterThan(1);
  });
});

describe("snapshot history", () => {
  it("steps back to exact stored states and replays them forward", () => {
    const h = new SnapshotHistory<number>();
    h.reset(0);
    let calls = 0;
    const inc = (s: number) => (calls++, s + Math.random());
    const a = h.forward(inc);
    const b = h.forward(inc);
    expect(h.back()).toBe(a);
    expect(h.forward(inc)).toBe(b);
    expect(calls).toBe(2);
  });
});

describe("library storage", () => {
  const item: LibraryItem = { id: "1", kind: "note", title: "t", createdAt: "2026-01-01", updatedAt: "2026-01-01" };
  it("round-trips through JSON", () => {
    expect(parseLibrary(serialize([item])).items).toEqual([item]);
  });
  it("migrates version-0 arrays and filters invalid entries", () => {
    expect(migrate([item, { bad: true }]).items).toEqual([item]);
  });
  it("rejects foreign files and future versions", () => {
    expect(() => migrate({ schema: "x" })).toThrow();
    expect(() => migrate({ schema: "math-in-motion/library", version: 99, items: [] })).toThrow();
  });
  it("merges by newest update", () => {
    const newer = { ...item, title: "new", updatedAt: "2026-02-01" };
    expect(mergeItems([item], [newer])[0].title).toBe("new");
  });
  it("CSV escapes commas and quotes", () => {
    expect(toCSV([{ a: 'x,"y"', b: 1 }])).toBe('a,b\n"x,""y""",1');
  });
});

import { evalTaylor, taylorCoefficients, TAYLOR_FUNCTIONS } from "@/lib/math/taylor";
describe("Taylor approximation", () => {
  it("sin series around 0 matches known coefficients", () => {
    const c = taylorCoefficients("sin", 0, 5);
    [0, 1, 0, -1 / 6, 0, 1 / 120].forEach((v, i) => expect(c[i]).toBeCloseTo(v, 12));
  });
  it("error shrinks with order inside the radius of convergence", () => {
    const x = 0.5;
    const e = (n: number) => Math.abs(evalTaylor(taylorCoefficients("log1p", 0, n), 0, x) - Math.log1p(x));
    expect(e(10)).toBeLessThan(e(2));
  });
  it("diverges outside the radius of convergence", () => {
    const x = 1.5;
    const e = (n: number) => Math.abs(evalTaylor(taylorCoefficients("geometric", 0, n), 0, x) - TAYLOR_FUNCTIONS.geometric.f(x));
    expect(e(20)).toBeGreaterThan(e(2));
  });
  it("derivative formulas agree with finite differences", () => {
    for (const fn of ["sin", "cos", "exp", "log1p", "geometric"] as const) {
      const F = TAYLOR_FUNCTIONS[fn];
      const a = 0.3;
      const h = 1e-5;
      expect(F.deriv(1, a)).toBeCloseTo((F.f(a + h) - F.f(a - h)) / (2 * h), 5);
    }
  });
});
