/** 2×2 linear maps: eigen-structure, determinants, change of basis. Pure functions. */
export type V2 = [number, number];
export type M2 = [[number, number], [number, number]];

export function apply(A: M2, v: V2): V2 {
  return [A[0][0] * v[0] + A[0][1] * v[1], A[1][0] * v[0] + A[1][1] * v[1]];
}
export function mul(A: M2, B: M2): M2 {
  return [
    [A[0][0] * B[0][0] + A[0][1] * B[1][0], A[0][0] * B[0][1] + A[0][1] * B[1][1]],
    [A[1][0] * B[0][0] + A[1][1] * B[1][0], A[1][0] * B[0][1] + A[1][1] * B[1][1]],
  ];
}
export function det2(A: M2): number {
  return A[0][0] * A[1][1] - A[0][1] * A[1][0];
}
export function trace2(A: M2): number {
  return A[0][0] + A[1][1];
}
export function inv2(A: M2): M2 | null {
  const d = det2(A);
  if (Math.abs(d) < 1e-12) return null;
  return [[A[1][1] / d, -A[0][1] / d], [-A[1][0] / d, A[0][0] / d]];
}
/** Matrix with columns b1, b2. */
export function fromColumns(b1: V2, b2: V2): M2 {
  return [[b1[0], b2[0]], [b1[1], b2[1]]];
}

export type Eig2 =
  | { kind: "real"; values: [number, number]; vectors: [V2 | null, V2 | null]; defective: boolean }
  | { kind: "complex"; re: number; im: number };

/** Eigen-decomposition from the characteristic polynomial λ² − tr(A)λ + det(A) = 0. */
export function eig2(A: M2, tol = 1e-10): Eig2 {
  const T = trace2(A);
  const D = det2(A);
  const disc = T * T - 4 * D;
  if (disc < -tol) return { kind: "complex", re: T / 2, im: Math.sqrt(-disc) / 2 };
  const s = Math.sqrt(Math.max(0, disc));
  // numerically stable roots
  const l1 = T >= 0 ? (T + s) / 2 : (T - s) / 2;
  const l2 = Math.abs(l1) > tol ? D / l1 : T - l1;
  const vecFor = (l: number): V2 | null => {
    const a = A[0][0] - l, b = A[0][1], c = A[1][0], d = A[1][1] - l;
    const cand: V2[] = [[b, -a], [-d, c]];
    const best = cand.reduce((u, w) => (Math.hypot(...w) > Math.hypot(...u) ? w : u));
    const n = Math.hypot(...best);
    if (n < tol) return null; // A − λI = 0: every vector is an eigenvector
    return [best[0] / n, best[1] / n];
  };
  const values: [number, number] = l1 >= l2 ? [l1, l2] : [l2, l1];
  const v1 = vecFor(values[0]);
  const v2 = Math.abs(values[0] - values[1]) < 1e-9 ? null : vecFor(values[1]);
  const scalar = Math.abs(A[0][1]) < tol && Math.abs(A[1][0]) < tol && Math.abs(A[0][0] - A[1][1]) < tol;
  return { kind: "real", values, vectors: scalar ? [[1, 0], [0, 1]] : [v1, v2], defective: !scalar && Math.abs(values[0] - values[1]) < 1e-9 };
}

/** Coordinates c of v in basis (b1, b2): v = c₁b₁ + c₂b₂. Null when b1, b2 are dependent. */
export function coordsInBasis(b1: V2, b2: V2, v: V2): V2 | null {
  const B = inv2(fromColumns(b1, b2));
  return B ? apply(B, v) : null;
}

/** Rank of a 2×2 matrix with a relative tolerance. */
export function rank2(A: M2, tol = 1e-9): number {
  const s = Math.max(...A.flat().map(Math.abs));
  if (s < tol) return 0;
  return Math.abs(det2(A)) < tol * s * s ? 1 : 2;
}

/** Operator 2-norm (largest singular value) and Frobenius norm. */
export function norms2(A: M2): { spectral: number; frobenius: number; min: number } {
  const a = A[0][0], b = A[0][1], c = A[1][0], d = A[1][1];
  const fro2 = a * a + b * b + c * c + d * d;
  const D = det2(A);
  const disc = Math.sqrt(Math.max(0, fro2 * fro2 - 4 * D * D));
  return { spectral: Math.sqrt((fro2 + disc) / 2), frobenius: Math.sqrt(fro2), min: Math.sqrt(Math.max(0, (fro2 - disc) / 2)) };
}
