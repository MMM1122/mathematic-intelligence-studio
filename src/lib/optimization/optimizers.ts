/**
 * Optimizers compared on two problems:
 * - "regression": least squares for y ≈ w·x + b on a seeded dataset (supports mini-batches);
 * - "rosenbrock": a deterministic curved valley.
 * Methods: gradient descent, SGD, momentum, Newton (with optional damping),
 * and projected gradient descent for a norm or box constraint.
 */
import { createRng, type Rng } from "@/lib/math/random";

export type V2 = [number, number];
export type ProblemId = "regression" | "rosenbrock";
export type Method = "gd" | "sgd" | "momentum" | "newton";
export type Constraint = "none" | "ball" | "box";

export interface Problem {
  id: ProblemId;
  f: (w: V2) => number;
  grad: (w: V2, idx?: number[]) => V2;
  hess: (w: V2) => [[number, number], [number, number]];
  n: number;
  domain: [number, number, number, number];
  data?: { x: number[]; y: number[] };
}

export function makeRegression(seed: number, n = 60, trueW = 1.5, trueB = -0.5, noise = 0.4): Problem {
  const rng = createRng(seed);
  const x = Array.from({ length: n }, () => rng.uniform(-2, 2));
  const y = x.map((xi) => trueW * xi + trueB + rng.normal(0, noise));
  const f = (w: V2) => x.reduce((s, xi, i) => s + (w[0] * xi + w[1] - y[i]) ** 2, 0) / n;
  const grad = (w: V2, idx?: number[]): V2 => {
    const I = idx ?? x.map((_, i) => i);
    let g0 = 0, g1 = 0;
    for (const i of I) {
      const r = w[0] * x[i] + w[1] - y[i];
      g0 += 2 * r * x[i];
      g1 += 2 * r;
    }
    return [g0 / I.length, g1 / I.length];
  };
  const sxx = x.reduce((s, v) => s + v * v, 0) / n, sx = x.reduce((s, v) => s + v, 0) / n;
  const hess = (): [[number, number], [number, number]] => [[2 * sxx, 2 * sx], [2 * sx, 2]];
  return { id: "regression", f, grad, hess, n, domain: [-2, 4, -3, 3], data: { x, y } };
}

export const ROSENBROCK: Problem = {
  id: "rosenbrock",
  n: 1,
  domain: [-2, 2, -1, 3],
  f: ([a, b]) => (1 - a) ** 2 + 10 * (b - a * a) ** 2,
  grad: ([a, b]) => [-2 * (1 - a) - 40 * a * (b - a * a), 20 * (b - a * a)],
  hess: ([a, b]) => [[2 - 40 * b + 120 * a * a, -40 * a], [-40 * a, 20]],
};

export function project(w: V2, c: Constraint, r: number): V2 {
  if (c === "ball") {
    const n = Math.hypot(w[0], w[1]);
    return n <= r ? w : [(w[0] * r) / n, (w[1] * r) / n];
  }
  if (c === "box") return [Math.max(-r, Math.min(r, w[0])), Math.max(-r, Math.min(r, w[1]))];
  return w;
}

export interface OptState {
  w: V2;
  v: V2;
  t: number;
  gradEvals: number; // in units of single-example gradients
  path: V2[];
  losses: number[];
  failed?: string;
}
export interface OptConfig {
  method: Method;
  lr: number;
  beta: number;
  batch: number;
  damping: number; // Newton: w ← w − η (H + μI)⁻¹ g, with η = lr clipped to ≤ 1
  constraint: Constraint;
  radius: number;
}

export function initState(P: Problem, w0: V2): OptState {
  return { w: w0, v: [0, 0], t: 0, gradEvals: 0, path: [w0], losses: [P.f(w0)] };
}

export function step(P: Problem, s: OptState, c: OptConfig, rng: Rng): OptState {
  if (s.failed) return s;
  let g: V2;
  let evals = P.n;
  if (c.method === "sgd" && P.data) {
    const idx = Array.from({ length: Math.min(c.batch, P.n) }, () => rng.int(P.n));
    g = P.grad(s.w, idx);
    evals = idx.length;
  } else g = P.grad(s.w);
  let w: V2;
  let v = s.v;
  if (c.method === "newton") {
    const H = P.hess(s.w);
    const a = H[0][0] + c.damping, b = H[0][1], cc = H[1][0], d = H[1][1] + c.damping;
    const det = a * d - b * cc;
    if (Math.abs(det) < 1e-12) return { ...s, failed: "singular Hessian" };
    const dx: V2 = [(d * g[0] - b * g[1]) / det, (-cc * g[0] + a * g[1]) / det];
    const eta = Math.min(1, c.lr);
    w = [s.w[0] - eta * dx[0], s.w[1] - eta * dx[1]];
  } else if (c.method === "momentum") {
    v = [c.beta * s.v[0] + g[0], c.beta * s.v[1] + g[1]];
    w = [s.w[0] - c.lr * v[0], s.w[1] - c.lr * v[1]];
  } else w = [s.w[0] - c.lr * g[0], s.w[1] - c.lr * g[1]];
  w = project(w, c.constraint, c.radius);
  const loss = P.f(w);
  const failed = !Number.isFinite(loss) || Math.abs(w[0]) > 1e6 ? "diverged" : undefined;
  return { w, v, t: s.t + 1, gradEvals: s.gradEvals + evals, path: [...s.path.slice(-2000), w], losses: [...s.losses.slice(-2000), loss], failed };
}

/** Closed-form least-squares optimum (for regression) via the 2×2 normal equations. */
export function regressionOptimum(P: Problem): V2 {
  const H = P.hess([0, 0]);
  const g0 = P.grad([0, 0]); // = −2 Xᵀy / n
  const det = H[0][0] * H[1][1] - H[0][1] * H[1][0];
  return [-(H[1][1] * g0[0] - H[0][1] * g0[1]) / det, -(-H[1][0] * g0[0] + H[0][0] * g0[1]) / det];
}
