/**
 * Double pendulum (point masses on massless rods) in canonical Hamiltonian form,
 * state s = [θ1, θ2, p1, p2]. Angles measured from the downward vertical.
 */
export interface PendulumParams {
  m1: number;
  m2: number;
  l1: number;
  l2: number;
  g: number;
}
export type PState = [number, number, number, number];

export const DEFAULT_PENDULUM: PendulumParams = { m1: 1, m2: 1, l1: 1, l2: 1, g: 9.81 };

/** Angular velocities ω = M(Δ)⁻¹ p, with mass matrix M = [[(m1+m2)l1², m2 l1 l2 cosΔ], [m2 l1 l2 cosΔ, m2 l2²]]. */
function velocities(s: PState, P: PendulumParams): [number, number] {
  const c = Math.cos(s[0] - s[1]);
  const a = (P.m1 + P.m2) * P.l1 * P.l1;
  const b = P.m2 * P.l1 * P.l2 * c;
  const d = P.m2 * P.l2 * P.l2;
  const det = a * d - b * b;
  return [(d * s[2] - b * s[3]) / det, (a * s[3] - b * s[2]) / det];
}

/**
 * Hamilton's equations. With T = ½ pᵀM⁻¹p, ∂T/∂θ1 = −∂T/∂θ2 = m2 l1 l2 ω1 ω2 sin(θ1 − θ2).
 */
export function pendulumRHS(s: PState, P: PendulumParams): PState {
  const [w1, w2] = velocities(s, P);
  const k = P.m2 * P.l1 * P.l2 * w1 * w2 * Math.sin(s[0] - s[1]);
  return [w1, w2, -(P.m1 + P.m2) * P.g * P.l1 * Math.sin(s[0]) - k, -P.m2 * P.g * P.l2 * Math.sin(s[1]) + k];
}

/** Hamiltonian H = T + V, with velocities recovered from momenta via the mass matrix. */
export function pendulumEnergy(s: PState, P: PendulumParams): number {
  const [t1, t2, p1, p2] = s;
  const { m1, m2, l1, l2, g } = P;
  const c = Math.cos(t1 - t2);
  const a = (m1 + m2) * l1 * l1;
  const b = m2 * l1 * l2 * c;
  const d = m2 * l2 * l2;
  const det = a * d - b * b;
  const w1 = (d * p1 - b * p2) / det;
  const w2 = (a * p2 - b * p1) / det;
  const T = 0.5 * (p1 * w1 + p2 * w2);
  const V = -(m1 + m2) * g * l1 * Math.cos(t1) - m2 * g * l2 * Math.cos(t2);
  return T + V;
}

/** Momenta from angular velocities (for setting initial conditions at rest or with spin). */
export function momentaFromVelocities(t1: number, t2: number, w1: number, w2: number, P: PendulumParams): [number, number] {
  const c = Math.cos(t1 - t2);
  return [(P.m1 + P.m2) * P.l1 * P.l1 * w1 + P.m2 * P.l1 * P.l2 * c * w2, P.m2 * P.l2 * P.l2 * w2 + P.m2 * P.l1 * P.l2 * c * w1];
}

const axpy = (a: PState, k: number, b: PState): PState => [a[0] + k * b[0], a[1] + k * b[1], a[2] + k * b[2], a[3] + k * b[3]];

export function rk4(s: PState, dt: number, P: PendulumParams): PState {
  const k1 = pendulumRHS(s, P);
  const k2 = pendulumRHS(axpy(s, dt / 2, k1), P);
  const k3 = pendulumRHS(axpy(s, dt / 2, k2), P);
  const k4 = pendulumRHS(axpy(s, dt, k3), P);
  return [0, 1, 2, 3].map((i) => s[i] + (dt / 6) * (k1[i] + 2 * k2[i] + 2 * k3[i] + k4[i])) as PState;
}

/**
 * Implicit midpoint rule, s' = s + dt·F((s + s')/2), solved by fixed-point iteration.
 * In canonical coordinates it is symplectic: energy error stays bounded instead of drifting
 * (it is not exactly conserved).
 */
export function implicitMidpoint(s: PState, dt: number, P: PendulumParams, tol = 1e-13, maxIter = 50): PState {
  let next = rk4(s, dt, P);
  for (let it = 0; it < maxIter; it++) {
    const mid: PState = [0, 1, 2, 3].map((i) => (s[i] + next[i]) / 2) as PState;
    const cand = axpy(s, dt, pendulumRHS(mid, P));
    const err = Math.max(...cand.map((v, i) => Math.abs(v - next[i])));
    next = cand;
    if (err < tol) break;
  }
  return next;
}

export function bobPositions(s: PState, P: PendulumParams): [[number, number], [number, number]] {
  const x1 = P.l1 * Math.sin(s[0]);
  const y1 = -P.l1 * Math.cos(s[0]);
  return [
    [x1, y1],
    [x1 + P.l2 * Math.sin(s[1]), y1 - P.l2 * Math.cos(s[1])],
  ];
}

// ---------------- Logistic map ----------------

export const logistic = (r: number, x: number) => r * x * (1 - x);

/** Long-run values of x for each r: iterate `burn` times, then record `keep` values. */
export function bifurcation(rMin: number, rMax: number, cols: number, burn = 600, keep = 160, x0 = 0.5): { r: number; xs: number[] }[] {
  const out: { r: number; xs: number[] }[] = [];
  for (let c = 0; c < cols; c++) {
    const r = rMin + ((rMax - rMin) * c) / Math.max(1, cols - 1);
    let x = x0;
    for (let i = 0; i < burn; i++) x = logistic(r, x);
    const xs: number[] = [];
    for (let i = 0; i < keep; i++) {
      x = logistic(r, x);
      xs.push(x);
    }
    out.push({ r, xs });
  }
  return out;
}

/** Lyapunov exponent λ(r) = lim (1/N) Σ log|f'(x_n)| = lim (1/N) Σ log|r(1 − 2x_n)|. Negative: stable; positive: chaos. */
export function lyapunov(r: number, n = 4000, burn = 500, x0 = 0.4): number {
  let x = x0;
  for (let i = 0; i < burn; i++) x = logistic(r, x);
  let s = 0;
  for (let i = 0; i < n; i++) {
    s += Math.log(Math.max(1e-300, Math.abs(r * (1 - 2 * x))));
    x = logistic(r, x);
  }
  return s / n;
}

/** Smallest period p ≤ maxP such that the orbit repeats to tolerance (0 if none: chaotic or long period). */
export function detectPeriod(r: number, maxP = 64, tol = 1e-6): number {
  let x = 0.4;
  for (let i = 0; i < 5000; i++) x = logistic(r, x);
  const orbit = [x];
  for (let i = 0; i < maxP; i++) orbit.push((x = logistic(r, x)));
  for (let p = 1; p <= maxP; p++) if (Math.abs(orbit[p] - orbit[0]) < tol) return p;
  return 0;
}
