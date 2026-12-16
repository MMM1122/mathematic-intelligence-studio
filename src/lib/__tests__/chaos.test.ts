import { describe, expect, it } from "vitest";
import { DEFAULT_PENDULUM as P, bifurcation, detectPeriod, implicitMidpoint, lyapunov, momentaFromVelocities, pendulumEnergy, pendulumRHS, rk4, type PState } from "@/lib/simulations/chaos";

describe("double pendulum", () => {
  it("Hamilton's equations: dθ/dt = ∂H/∂p and dp/dt = −∂H/∂θ (finite differences)", () => {
    const s: PState = [0.7, -1.2, 0.9, -0.4];
    const f = pendulumRHS(s, P);
    const h = 1e-6;
    const dH = (i: number) => {
      const a = [...s] as PState;
      const b = [...s] as PState;
      a[i] += h;
      b[i] -= h;
      return (pendulumEnergy(a, P) - pendulumEnergy(b, P)) / (2 * h);
    };
    expect(f[0]).toBeCloseTo(dH(2), 6);
    expect(f[1]).toBeCloseTo(dH(3), 6);
    expect(f[2]).toBeCloseTo(-dH(0), 5);
    expect(f[3]).toBeCloseTo(-dH(1), 5);
  });

  it("momenta from velocities invert the θ' equations", () => {
    const [p1, p2] = momentaFromVelocities(0.3, -0.5, 1.1, -0.7, P);
    const f = pendulumRHS([0.3, -0.5, p1, p2], P);
    expect(f[0]).toBeCloseTo(1.1, 10);
    expect(f[1]).toBeCloseTo(-0.7, 10);
  });

  it("small-angle motion stays near the bottom", () => {
    let s: PState = [0.05, 0.05, 0, 0];
    for (let i = 0; i < 2000; i++) s = rk4(s, 0.005, P);
    expect(Math.abs(s[0])).toBeLessThan(0.2);
  });

  it("implicit midpoint keeps energy error bounded over a long chaotic run with a large step", () => {
    const dt = 0.02;
    let a: PState = [2.2, 2.6, 0, 0];
    let b: PState = [...a];
    const E0 = pendulumEnergy(a, P);
    let maxMid = 0;
    for (let i = 0; i < 5000; i++) {
      a = implicitMidpoint(a, dt, P);
      b = rk4(b, dt, P);
      maxMid = Math.max(maxMid, Math.abs(pendulumEnergy(a, P) - E0));
    }
    expect(maxMid / Math.abs(E0)).toBeLessThan(0.05);
    expect(Number.isFinite(pendulumEnergy(b, P))).toBe(true);
  });
});

describe("logistic map", () => {
  it("fixed point 1 − 1/r is attracting for 1 < r < 3", () => {
    const last = bifurcation(2.8, 2.8, 1)[0].xs.at(-1)!;
    expect(last).toBeCloseTo(1 - 1 / 2.8, 6);
    expect(detectPeriod(2.8)).toBe(1);
  });
  it("period doubling: 2 at r = 3.2, 4 at r = 3.5", () => {
    expect(detectPeriod(3.2)).toBe(2);
    expect(detectPeriod(3.5)).toBe(4);
  });
  it("Lyapunov exponent: negative when periodic, ≈ ln 2 at r = 4", () => {
    expect(lyapunov(3.2)).toBeLessThan(0);
    expect(lyapunov(4, 200000)).toBeCloseTo(Math.log(2), 1);
    expect(detectPeriod(3.9)).toBe(0);
  });
});
