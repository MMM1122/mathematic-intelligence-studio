import type { M2, V2 } from "@/lib/linear-algebra/maps2d";
import { clamp } from "@/lib/math/numeric";

/** The one mathematical state shared by the Dot Product and Projection modules. */
export interface VectorPair {
  a: V2;
  b: V2;
}

export const MAX_COMPONENT = 1e6;
/** Relative size below which a computed quantity is reported as exactly zero (floating-point noise). */
export const ZERO_TOL = 1e-12;
/** Relative tolerance used to classify directions as parallel or orthogonal. */
export const DIR_TOL = 1e-9;

export type PairRelation = "zero-vector" | "orthogonal" | "parallel" | "opposite" | "acute" | "obtuse";

export interface PairAnalysis extends VectorPair {
  terms: V2;
  dot: number;
  aa: number;
  bb: number;
  na: number;
  nb: number;
  /** a₁b₂ − a₂b₁, used only for orientation and stable angles. */
  cross: number;
  cos: number | null;
  /** Angle in [0, π]; null when either vector is zero. */
  theta: number | null;
  relation: PairRelation;
  aHat: V2 | null;
  bHat: V2 | null;
  /** Signed scalar projection of a on b. Null when b = 0. */
  s: number | null;
  /** t* = a·b / b·b. */
  tStar: number | null;
  p: V2 | null;
  r: V2 | null;
  rDotB: number | null;
  /** Rank-one projection matrix bbᵀ/(bᵀb). */
  P: M2 | null;
}

const snap = (x: number, scale: number) => (Math.abs(x) <= ZERO_TOL * scale ? 0 : x);

/** Reject non-finite input, clamp extremes and flush denormal-sized components to zero. */
export function cleanComponent(x: number): number {
  if (!Number.isFinite(x)) return 0;
  const c = clamp(x, -MAX_COMPONENT, MAX_COMPONENT);
  return Math.abs(c) < 1e-9 ? 0 : c;
}
export const cleanVector = (v: V2): V2 => [cleanComponent(v[0]), cleanComponent(v[1])];

export function dot2(a: V2, b: V2): number {
  return snap(a[0] * b[0] + a[1] * b[1], Math.abs(a[0] * b[0]) + Math.abs(a[1] * b[1]));
}

export function analyzePair({ a, b }: VectorPair): PairAnalysis {
  const terms: V2 = [a[0] * b[0], a[1] * b[1]];
  const dot = dot2(a, b);
  const aa = a[0] * a[0] + a[1] * a[1];
  const bb = b[0] * b[0] + b[1] * b[1];
  const na = Math.hypot(a[0], a[1]);
  const nb = Math.hypot(b[0], b[1]);
  const cross = a[0] * b[1] - a[1] * b[0];
  const both = na > 0 && nb > 0;
  // atan2 stays accurate near 0 and π, where arccos loses digits
  const theta = both ? Math.atan2(Math.abs(cross), dot) : null;
  let relation: PairRelation = "zero-vector";
  if (both) {
    const k = na * nb;
    if (Math.abs(dot) <= DIR_TOL * k) relation = "orthogonal";
    else if (Math.abs(cross) <= DIR_TOL * k) relation = dot > 0 ? "parallel" : "opposite";
    else relation = dot > 0 ? "acute" : "obtuse";
  }
  const base = {
    a, b, terms, dot, aa, bb, na, nb, cross, theta, relation,
    cos: both ? clamp(dot / (na * nb), -1, 1) : null,
    aHat: na > 0 ? ([a[0] / na, a[1] / na] as V2) : null,
    bHat: nb > 0 ? ([b[0] / nb, b[1] / nb] as V2) : null,
  };
  if (!(nb > 0)) return { ...base, s: null, tStar: null, p: null, r: null, rDotB: null, P: null };
  const tStar = dot / bb;
  const p: V2 = [tStar * b[0], tStar * b[1]];
  const r: V2 = [snap(a[0] - p[0], na), snap(a[1] - p[1], na)];
  return {
    ...base,
    s: dot / nb,
    tStar,
    p,
    r,
    rDotB: snap(r[0] * b[0] + r[1] * b[1], Math.max(na * nb, Number.MIN_VALUE)),
    P: [
      [(b[0] * b[0]) / bb, (b[0] * b[1]) / bb],
      [(b[1] * b[0]) / bb, (b[1] * b[1]) / bb],
    ],
  };
}

/** f(t) = ‖a − t b‖² with its derivatives and the candidate point t b. */
export function objectiveAt({ a, b }: VectorPair, t: number) {
  const q: V2 = [t * b[0], t * b[1]];
  const r: V2 = [a[0] - q[0], a[1] - q[1]];
  const bb = b[0] * b[0] + b[1] * b[1];
  return { q, r, f: r[0] * r[0] + r[1] * r[1], d: -2 * dot2(a, b) + 2 * t * bb, d2: 2 * bb };
}

export function normalize2(v: V2): V2 | null {
  const m = Math.hypot(v[0], v[1]);
  return m > 0 ? [v[0] / m, v[1] / m] : null;
}
/** Rescale v to length m. Null for the zero vector, which has no direction to keep. */
export function withMagnitude(v: V2, m: number): V2 | null {
  const u = normalize2(v);
  return u ? cleanVector([u[0] * m, u[1] * m]) : null;
}
/** Rotate `moving` so that its angle to `fixed` is theta ∈ [0, π], staying on the same side. */
export function withAngle(moving: V2, fixed: V2, theta: number): V2 | null {
  const m = Math.hypot(moving[0], moving[1]);
  const f = Math.hypot(fixed[0], fixed[1]);
  if (!(m > 0) || !(f > 0)) return null;
  const side = fixed[0] * moving[1] - fixed[1] * moving[0] < 0 ? -1 : 1;
  const u: V2 = [fixed[0] / f, fixed[1] / f];
  const c = Math.cos(theta);
  const s = side * Math.sin(theta);
  // remove noise relative to the vector's own length
  const z = (x: number) => (Math.abs(x) < 1e-12 * m ? 0 : x);
  return cleanVector([z(m * (c * u[0] - s * u[1])), z(m * (s * u[0] + c * u[1]))]);
}
export function rotate2(v: V2, ang: number): V2 {
  const c = Math.cos(ang);
  const s = Math.sin(ang);
  return [c * v[0] - s * v[1], s * v[0] + c * v[1]];
}
