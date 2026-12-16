/** Dense, row-major matrices as arrays of rows. Pure functions; inputs are never mutated. */
export type Vec = number[];
export type Mat = number[][];

export function zeros(m: number, n: number): Mat {
  return Array.from({ length: m }, () => new Array<number>(n).fill(0));
}

export function identity(n: number): Mat {
  const I = zeros(n, n);
  for (let i = 0; i < n; i++) I[i][i] = 1;
  return I;
}

export function shape(A: Mat): [number, number] {
  return [A.length, A.length ? A[0].length : 0];
}

export function clone(A: Mat): Mat {
  return A.map((r) => r.slice());
}

export function transpose(A: Mat): Mat {
  const [m, n] = shape(A);
  const T = zeros(n, m);
  for (let i = 0; i < m; i++) for (let j = 0; j < n; j++) T[j][i] = A[i][j];
  return T;
}

export function matmul(A: Mat, B: Mat): Mat {
  const [m, k] = shape(A);
  const [k2, n] = shape(B);
  if (k !== k2) throw new Error(`matmul: inner dimensions differ (${m}×${k} · ${k2}×${n})`);
  const C = zeros(m, n);
  for (let i = 0; i < m; i++)
    for (let p = 0; p < k; p++) {
      const a = A[i][p];
      if (a === 0) continue;
      for (let j = 0; j < n; j++) C[i][j] += a * B[p][j];
    }
  return C;
}

export function matvec(A: Mat, x: Vec): Vec {
  return A.map((row) => {
    if (row.length !== x.length) throw new Error("matvec: dimension mismatch");
    let s = 0;
    for (let j = 0; j < x.length; j++) s += row[j] * x[j];
    return s;
  });
}

export function add(A: Mat, B: Mat): Mat {
  return A.map((r, i) => r.map((v, j) => v + B[i][j]));
}

export function sub(A: Mat, B: Mat): Mat {
  return A.map((r, i) => r.map((v, j) => v - B[i][j]));
}

export function scale(A: Mat, s: number): Mat {
  return A.map((r) => r.map((v) => v * s));
}

export function dot(a: Vec, b: Vec): number {
  let s = 0;
  for (let i = 0; i < a.length; i++) s += a[i] * b[i];
  return s;
}

export function norm2(a: Vec): number {
  // scaled to avoid overflow
  let mx = 0;
  for (const v of a) mx = Math.max(mx, Math.abs(v));
  if (mx === 0) return 0;
  let s = 0;
  for (const v of a) s += (v / mx) ** 2;
  return mx * Math.sqrt(s);
}

export function norm1(a: Vec): number {
  return a.reduce((s, v) => s + Math.abs(v), 0);
}

export function normInf(a: Vec): number {
  return a.reduce((s, v) => Math.max(s, Math.abs(v)), 0);
}

export function frobenius(A: Mat): number {
  return norm2(A.flat());
}

export function vadd(a: Vec, b: Vec): Vec {
  return a.map((v, i) => v + b[i]);
}
export function vsub(a: Vec, b: Vec): Vec {
  return a.map((v, i) => v - b[i]);
}
export function vscale(a: Vec, s: number): Vec {
  return a.map((v) => v * s);
}

export function column(A: Mat, j: number): Vec {
  return A.map((r) => r[j]);
}

/** Determinant via LU with partial pivoting. */
export function det(A: Mat): number {
  const [m, n] = shape(A);
  if (m !== n) throw new Error("det: matrix must be square");
  const U = clone(A);
  let d = 1;
  for (let k = 0; k < n; k++) {
    let p = k;
    for (let i = k + 1; i < n; i++) if (Math.abs(U[i][k]) > Math.abs(U[p][k])) p = i;
    if (U[p][k] === 0) return 0;
    if (p !== k) {
      [U[p], U[k]] = [U[k], U[p]];
      d = -d;
    }
    d *= U[k][k];
    for (let i = k + 1; i < n; i++) {
      const f = U[i][k] / U[k][k];
      for (let j = k; j < n; j++) U[i][j] -= f * U[k][j];
    }
  }
  return d;
}

export function maxAbsDiff(A: Mat, B: Mat): number {
  let mx = 0;
  for (let i = 0; i < A.length; i++)
    for (let j = 0; j < A[i].length; j++) mx = Math.max(mx, Math.abs(A[i][j] - B[i][j]));
  return mx;
}

export function diag(v: Vec): Mat {
  const D = zeros(v.length, v.length);
  v.forEach((x, i) => (D[i][i] = x));
  return D;
}

/** Linear interpolation between two matrices of the same shape. */
export function lerpMat(A: Mat, B: Mat, t: number): Mat {
  return A.map((r, i) => r.map((v, j) => v + (B[i][j] - v) * t));
}
