import { describe, expect, it } from "vitest";
import { escapeTime, fractalTree, inMainCardioidOrBulb, julia, mandelbrot, treeLength } from "@/lib/simulations/fractals";

describe("fractals", () => {
  it("Mandelbrot membership of known points", () => {
    expect(mandelbrot(0, 0, 500)).toBe(Infinity);
    expect(mandelbrot(-1, 0, 500)).toBe(Infinity);
    expect(mandelbrot(1, 0, 500)).toBeLessThan(10);
    expect(mandelbrot(-2.1, 0, 500)).toBeLessThan(10);
  });
  it("cardioid test agrees with iteration", () => {
    for (const [x, y] of [[0.1, 0.1], [-0.5, 0.3], [-1.05, 0.05]]) {
      expect(inMainCardioidOrBulb(x, y)).toBe(true);
      expect(mandelbrot(x, y, 2000)).toBe(Infinity);
    }
  });
  it("Julia set for c = 0 is the closed unit disc", () => {
    expect(julia(0.99, 0, [0, 0], 300)).toBe(Infinity);
    expect(julia(1.01, 0, [0, 0], 300)).toBeLessThan(300);
  });
  it("smooth count increases as the start approaches the boundary", () => {
    expect(escapeTime(0, 0, 0.3, 0, 1000)).toBeGreaterThan(escapeTime(0, 0, 0.5, 0, 1000));
  });
  it("tree has 2^(D+1) − 1 branches and the exact total length", () => {
    const tr = fractalTree(6, 0.4, 0.7);
    expect(tr).toHaveLength(127);
    const L = tr.reduce((s, b) => s + Math.hypot(b.x2 - b.x1, b.y2 - b.y1), 0);
    expect(L).toBeCloseTo(treeLength(6, 0.7), 10);
  });
});
