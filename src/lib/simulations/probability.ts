/** Random walks, Brownian motion and Markov chains. Deterministic given the seed. */
import type { Rng } from "@/lib/math/random";

/** One ±1 step (with P(+1) = p) for every walker. */
export function walkStep(pos: Int32Array, p: number, rng: Rng): Int32Array {
  const out = new Int32Array(pos.length);
  for (let i = 0; i < pos.length; i++) out[i] = pos[i] + (rng.next() < p ? 1 : -1);
  return out;
}
/** Exact distribution of the position after t steps: P(S_t = 2k − t) = C(t,k) p^k (1−p)^{t−k}. */
export function walkDistribution(t: number, p: number): { x: number; prob: number }[] {
  const out: { x: number; prob: number }[] = [];
  let logC = 0;
  for (let k = 0; k <= t; k++) {
    if (k > 0) logC += Math.log(t - k + 1) - Math.log(k);
    const lp = logC + (p > 0 ? k * Math.log(p) : k === 0 ? 0 : -Infinity) + (p < 1 ? (t - k) * Math.log(1 - p) : k === t ? 0 : -Infinity);
    out.push({ x: 2 * k - t, prob: Math.exp(lp) });
  }
  return out;
}

export interface Particle2 { x: number; y: number }
/** Brownian increments: each coordinate gains N(0, 2DΔt). */
export function brownianStep(ps: Particle2[], D: number, dt: number, rng: Rng, drift: [number, number] = [0, 0]): Particle2[] {
  const s = Math.sqrt(2 * D * dt);
  return ps.map((q) => ({ x: q.x + drift[0] * dt + s * rng.normal(), y: q.y + drift[1] * dt + s * rng.normal() }));
}
export function meanSquaredDisplacement(ps: Particle2[], origin: Particle2[]): number {
  let s = 0;
  for (let i = 0; i < ps.length; i++) s += (ps[i].x - origin[i].x) ** 2 + (ps[i].y - origin[i].y) ** 2;
  return s / ps.length;
}

// ---------- Markov chains
export type Matrix = number[][];
export function rowNormalize(P: Matrix): Matrix {
  return P.map((r) => {
    const s = r.reduce((a, b) => a + b, 0);
    return s > 0 ? r.map((v) => v / s) : r.map((_, j) => (j === 0 ? 1 : 0));
  });
}
export function distStep(pi: number[], P: Matrix): number[] {
  return P[0].map((_, j) => pi.reduce((s, pk, k) => s + pk * P[k][j], 0));
}
/** Stationary distribution via the linear system π(P − I) = 0, Σπ = 1 (Gaussian elimination). */
export function stationary(P: Matrix): number[] | null {
  const n = P.length;
  // Aᵀ π = b with rows: (P − I)ᵀ for the first n−1 equations, then all-ones
  const A: number[][] = [];
  for (let j = 0; j < n - 1; j++) A.push(P.map((row, i) => row[j] - (i === j ? 1 : 0)));
  A.push(new Array(n).fill(1));
  const b = new Array(n).fill(0);
  b[n - 1] = 1;
  for (let c = 0; c < n; c++) {
    let piv = c;
    for (let r = c + 1; r < n; r++) if (Math.abs(A[r][c]) > Math.abs(A[piv][c])) piv = r;
    if (Math.abs(A[piv][c]) < 1e-12) return null;
    [A[c], A[piv]] = [A[piv], A[c]];
    [b[c], b[piv]] = [b[piv], b[c]];
    for (let r = 0; r < n; r++) {
      if (r === c) continue;
      const f = A[r][c] / A[c][c];
      for (let k = c; k < n; k++) A[r][k] -= f * A[c][k];
      b[r] -= f * b[c];
    }
  }
  return b.map((v, i) => v / A[i][i]);
}
export function sampleNext(state: number, P: Matrix, rng: Rng): number {
  const u = rng.next();
  let s = 0;
  for (let j = 0; j < P[state].length; j++) {
    s += P[state][j];
    if (u < s) return j;
  }
  return P[state].length - 1;
}
export function totalVariation(a: number[], b: number[]): number {
  return 0.5 * a.reduce((s, v, i) => s + Math.abs(v - b[i]), 0);
}
