import { describe, expect, it } from "vitest";
import {
  LIFE_RULES, PATTERNS, boidsStep, grayScottStep, gridHash, initBoids, initGrayScott, lifeStep, polarization, population, stamp, sum,
} from "@/lib/simulations/emergence";
import { mulberry32 } from "@/lib/math/random";

const conway = LIFE_RULES.conway.rule;
const W = 16, H = 16;

describe("Game of Life", () => {
  it("block is a still life", () => {
    const g = stamp(W, H, PATTERNS.block, 5, 5);
    expect(gridHash(lifeStep(g, W, H, conway))).toBe(gridHash(g));
  });
  it("blinker has period 2", () => {
    const g = stamp(W, H, PATTERNS.blinker, 5, 5);
    const g1 = lifeStep(g, W, H, conway);
    expect(gridHash(g1)).not.toBe(gridHash(g));
    expect(gridHash(lifeStep(g1, W, H, conway))).toBe(gridHash(g));
  });
  it("glider moves one cell diagonally every 4 generations, wrapping on the torus", () => {
    let g = stamp(W, H, PATTERNS.glider, 14, 14);
    for (let i = 0; i < 4; i++) g = lifeStep(g, W, H, conway);
    expect(gridHash(g)).toBe(gridHash(stamp(W, H, PATTERNS.glider, 15, 15)));
    expect(population(g)).toBe(5);
  });
});

describe("Boids", () => {
  it("strong alignment raises polarisation from a random start", () => {
    let b = initBoids(60, 200, 200, 3);
    const p0 = polarization(b);
    const rand = mulberry32(1);
    for (let t = 0; t < 400; t++) b = boidsStep(b, 200, 200, { separation: 1, alignment: 3, cohesion: 1, radius: 60, sepRadius: 8, maxSpeed: 2, noise: 0 }, rand);
    expect(p0).toBeLessThan(0.4);
    expect(polarization(b)).toBeGreaterThan(0.8);
  });
  it("speeds stay within [maxSpeed/2, maxSpeed] and positions stay on the torus", () => {
    let b = initBoids(30, 100, 80, 7);
    const rand = mulberry32(2);
    for (let t = 0; t < 50; t++) b = boidsStep(b, 100, 80, { separation: 2, alignment: 1, cohesion: 1, radius: 30, sepRadius: 6, maxSpeed: 3, noise: 0.3 }, rand);
    for (const q of b) {
      const s = Math.hypot(q.vx, q.vy);
      expect(s).toBeLessThanOrEqual(3 + 1e-9);
      expect(s).toBeGreaterThanOrEqual(1.5 - 1e-9);
      expect(q.x).toBeGreaterThanOrEqual(0);
      expect(q.x).toBeLessThan(100);
    }
  });
});

describe("Gray–Scott", () => {
  it("the uniform state u = 1, v = 0 is a fixed point", () => {
    const s = { W: 8, H: 8, u: new Float32Array(64).fill(1), v: new Float32Array(64) };
    const n = grayScottStep(s, { F: 0.04, k: 0.06, Du: 1, Dv: 0.5, dt: 1 });
    expect(Math.max(...n.u.map((x) => Math.abs(x - 1)))).toBeLessThan(1e-7);
    expect(Math.max(...n.v)).toBe(0);
  });
  it("pure diffusion (F = k = 0, v = 0) conserves total u", () => {
    const s = initGrayScott(32, 32, 5);
    s.v.fill(0);
    let t = s;
    for (let i = 0; i < 20; i++) t = grayScottStep(t, { F: 0, k: 0, Du: 1, Dv: 0.5, dt: 1 });
    expect(sum(t.u)).toBeCloseTo(sum(s.u), 1);
  });
  it("stays bounded in [0, 1] for a standard preset", () => {
    let s = initGrayScott(48, 48, 9);
    for (let i = 0; i < 300; i++) s = grayScottStep(s, { F: 0.0367, k: 0.0649, Du: 1, Dv: 0.5, dt: 1 });
    expect(Math.min(...s.u)).toBeGreaterThanOrEqual(0);
    expect(Math.max(...s.u)).toBeLessThanOrEqual(1.0001);
    expect(Math.max(...s.v)).toBeGreaterThan(0.05); // pattern survived
  });
});
