import { type Mat, type Vec, clone, zeros, identity, transpose, matvec, norm2, det, shape } from "./matrix";

export interface EigResult {
  /** Eigenvalues sorted in descending order. */
  values: Vec;
  /** Eigenvectors stored as columns: vectors[i][k] is component i of eigenvector k. */
  vectors: Mat;
}

/**
 * Symmetric eigen-decomposition by the cyclic Jacobi method.
 * Accurate for the small, dense matrices used in the studio (n ≤ ~30).
 */
export function eigSymmetric(S: Mat, maxSweeps = 100): EigResult {
  const [n, n2] = shape(S);
  if (n !== n2) throw new Error("eigSymmetric: matrix must be square");
  const A = clone(S);
  const V = identity(n);
  for (let sweep = 0; sweep < maxSweeps; sweep++) {
    let off = 0;
    for (let p = 0; p < n; p++) for (let q = p + 1; q < n; q++) off += A[p][q] ** 2;
    if (off < 1e-30) break;
    for (let p = 0; p < n; p++) {
      for (let q = p + 1; q < n; q++) {
        if (Math.abs(A[p][q]) < 1e-300) continue;
        const theta = (A[q][q] - A[p][p]) / (2 * A[p][q]);
        const t = Math.sign(theta || 1) / (Math.abs(theta) + Math.sqrt(theta * theta + 1));
        const c = 1 / Math.sqrt(t * t + 1);
        const s = t * c;
        for (let k = 0; k < n; k++) {
          const akp = A[k][p];
          const akq = A[k][q];
          A[k][p] = c * akp - s * akq;
          A[k][q] = s * akp + c * akq;
        }
        for (let k = 0; k < n; k++) {
          const apk = A[p][k];
          const aqk = A[q][k];
          A[p][k] = c * apk - s * aqk;
          A[q][k] = s * apk + c * aqk;
        }
        for (let k = 0; k < n; k++) {
          const vkp = V[k][p];
          const vkq = V[k][q];
          V[k][p] = c * vkp - s * vkq;
          V[k][q] = s * vkp + c * vkq;
        }
      }
    }
  }
  const order = Array.from({ length: n }, (_, i) => i).sort((a, b) => A[b][b] - A[a][a]);
  const values = order.map((i) => A[i][i]);
  const vectors = zeros(n, n);
  order.forEach((src, k) => {
    // deterministic sign: make the largest-magnitude component positive
    let big = 0;
    for (let i = 0; i < n; i++) if (Math.abs(V[i][src]) > Math.abs(V[big][src])) big = i;
    const sgn = V[big][src] < 0 ? -1 : 1;
    for (let i = 0; i < n; i++) vectors[i][k] = sgn * V[i][src];
  });
  return { values, vectors };
}

export interface SVDResult {
  /** m×r left singular vectors (columns), r = min(m, n). */
  U: Mat;
  /** Singular values, descending, length r. */
  S: Vec;
  /** n×r right singular vectors (columns). */
  V: Mat;
}

/** Complete a set of orthonormal columns (some possibly zero) to an orthonormal set. */
function completeOrthonormal(U: Mat, valid: boolean[]): void {
  const [m, r] = shape(U);
  for (let k = 0; k < r; k++) {
    if (valid[k]) continue;
    for (let e = 0; e < m; e++) {
      const v = new Array<number>(m).fill(0);
      v[e] = 1;
      for (let j = 0; j < r; j++) {
        if (!valid[j]) continue;
        let d = 0;
        for (let i = 0; i < m; i++) d += U[i][j] * v[i];
        for (let i = 0; i < m; i++) v[i] -= d * U[i][j];
      }
      const nv = norm2(v);
      if (nv > 1e-8) {
        for (let i = 0; i < m; i++) U[i][k] = v[i] / nv;
        valid[k] = true;
        break;
      }
    }
  }
}

/**
 * Thin singular value decomposition A = U diag(S) Vᵀ by one-sided Jacobi
 * (Hestenes) rotations. Numerically stable; handles rank deficiency.
 */
export function svd(A: Mat): SVDResult {
  const [m, n] = shape(A);
  if (m < n) {
    const t = svd(transpose(A));
    return { U: t.V, S: t.S, V: t.U };
  }
  const U = clone(A);
  const V = identity(n);
  for (let sweep = 0; sweep < 80; sweep++) {
    let rotated = false;
    for (let p = 0; p < n - 1; p++) {
      for (let q = p + 1; q < n; q++) {
        let alpha = 0;
        let beta = 0;
        let gamma = 0;
        for (let i = 0; i < m; i++) {
          alpha += U[i][p] * U[i][p];
          beta += U[i][q] * U[i][q];
          gamma += U[i][p] * U[i][q];
        }
        if (Math.abs(gamma) <= 1e-15 * Math.sqrt(alpha * beta) || gamma === 0) continue;
        rotated = true;
        const zeta = (beta - alpha) / (2 * gamma);
        const t = (zeta >= 0 ? 1 : -1) / (Math.abs(zeta) + Math.sqrt(1 + zeta * zeta));
        const c = 1 / Math.sqrt(1 + t * t);
        const s = c * t;
        for (let i = 0; i < m; i++) {
          const up = U[i][p];
          const uq = U[i][q];
          U[i][p] = c * up - s * uq;
          U[i][q] = s * up + c * uq;
        }
        for (let i = 0; i < n; i++) {
          const vp = V[i][p];
          const vq = V[i][q];
          V[i][p] = c * vp - s * vq;
          V[i][q] = s * vp + c * vq;
        }
      }
    }
    if (!rotated) break;
  }
  const sig = Array.from({ length: n }, (_, j) => norm2(U.map((r) => r[j])));
  const order = Array.from({ length: n }, (_, i) => i).sort((a, b) => sig[b] - sig[a]);
  const smax = Math.max(...sig, 0);
  const tol = Math.max(m, n) * Number.EPSILON * smax;
  const Uo = zeros(m, n);
  const Vo = zeros(n, n);
  const S: Vec = [];
  const valid: boolean[] = [];
  order.forEach((src, k) => {
    const s = sig[src];
    const ok = s > tol && s > 0;
    S.push(ok ? s : 0);
    valid.push(ok);
    for (let i = 0; i < m; i++) Uo[i][k] = ok ? U[i][src] / s : 0;
    for (let i = 0; i < n; i++) Vo[i][k] = V[i][src];
  });
  completeOrthonormal(Uo, valid);
  return { U: Uo, S, V: Vo };
}

/**
 * 2×2 SVD with a presentation-friendly orientation: V is chosen to be a proper
 * rotation (det V = +1). Any reflection in A therefore appears in U, so the
 * animation Vᵀ → Σ → U shows a pure rotation, a stretch, then a rotation or reflection.
 */
export function svd2x2(A: Mat): SVDResult {
  const r = svd(A);
  if (det(r.V) < 0) {
    for (let i = 0; i < 2; i++) {
      r.V[i][1] = -r.V[i][1];
      r.U[i][1] = -r.U[i][1];
    }
  }
  return r;
}

/** Numerical rank from singular values with a relative tolerance. */
export function rank(A: Mat, relTol?: number): number {
  const { S } = svd(A);
  const [m, n] = shape(A);
  const tol = relTol ?? Math.max(m, n) * 1e-12;
  const smax = S[0] ?? 0;
  if (smax === 0) return 0;
  return S.filter((s) => s > tol * smax).length;
}

export interface QRResult {
  /** Householder vectors and R packed for least-squares solves. */
  R: Mat;
  /** Apply Qᵀ to a vector. */
  applyQt: (b: Vec) => Vec;
}

/** Householder QR of an m×n matrix (m ≥ n). */
export function qr(A: Mat): QRResult {
  const [m, n] = shape(A);
  if (m < n) throw new Error("qr: requires m ≥ n");
  const R = clone(A);
  const vs: Vec[] = [];
  for (let k = 0; k < n; k++) {
    const x = R.slice(k).map((r) => r[k]);
    const nx = norm2(x);
    const v = x.slice();
    v[0] += (x[0] >= 0 ? 1 : -1) * nx;
    const nv = norm2(v);
    if (nv === 0) {
      vs.push(v.map(() => 0));
      continue;
    }
    for (let i = 0; i < v.length; i++) v[i] /= nv;
    vs.push(v);
    for (let j = k; j < n; j++) {
      let d = 0;
      for (let i = k; i < m; i++) d += v[i - k] * R[i][j];
      for (let i = k; i < m; i++) R[i][j] -= 2 * v[i - k] * d;
    }
  }
  const applyQt = (b: Vec): Vec => {
    const y = b.slice();
    vs.forEach((v, k) => {
      let d = 0;
      for (let i = k; i < m; i++) d += v[i - k] * y[i];
      for (let i = k; i < m; i++) y[i] -= 2 * v[i - k] * d;
    });
    return y;
  };
  return { R, applyQt };
}

export interface LstsqResult {
  x: Vec;
  method: "qr" | "svd";
  rank: number;
}

/**
 * Least squares min ‖Ax − b‖₂. Uses Householder QR (no normal equations, no inverse).
 * If A is numerically rank deficient, falls back to the SVD minimum-norm solution.
 */
export function lstsq(A: Mat, b: Vec): LstsqResult {
  const [m, n] = shape(A);
  if (m >= n) {
    const { R, applyQt } = qr(A);
    const diagR = Array.from({ length: n }, (_, i) => Math.abs(R[i][i]));
    const rmax = Math.max(...diagR, 0);
    const deficient = rmax === 0 || diagR.some((d) => d <= 1e-10 * rmax);
    if (!deficient) {
      const y = applyQt(b);
      const x = new Array<number>(n).fill(0);
      for (let i = n - 1; i >= 0; i--) {
        let s = y[i];
        for (let j = i + 1; j < n; j++) s -= R[i][j] * x[j];
        x[i] = s / R[i][i];
      }
      return { x, method: "qr", rank: n };
    }
  }
  return pinvSolve(A, b);
}

/** Minimum-norm least-squares solution through the SVD pseudo-inverse. */
export function pinvSolve(A: Mat, b: Vec, relTol = 1e-10): LstsqResult {
  const { U, S, V } = svd(A);
  const smax = S[0] ?? 0;
  const Ut = transpose(U);
  const c = matvec(Ut, b);
  const n = V.length;
  const x = new Array<number>(n).fill(0);
  let r = 0;
  S.forEach((s, k) => {
    if (s > relTol * smax && s > 0) {
      r++;
      const coef = c[k] / s;
      for (let i = 0; i < n; i++) x[i] += coef * V[i][k];
    }
  });
  return { x, method: "svd", rank: r };
}
