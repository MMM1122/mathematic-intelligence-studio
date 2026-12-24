import { type Mat, type Vec, column, dot, matmul, matvec, norm2, transpose, vscale, vsub, zeros } from "@/lib/linear-algebra/matrix";
import { svd } from "@/lib/linear-algebra/decompositions";

/** Orthogonal projection onto col(A) through the pseudoinverse: P = A A⁺ = U_r U_rᵀ. */
export function subspaceProjection(A: Mat, relTol = 1e-9): { P: Mat; rank: number; fullColumnRank: boolean } {
  const { U, S } = svd(A);
  const smax = S[0] ?? 0;
  const r = smax > 0 ? S.filter((s) => s > relTol * smax).length : 0;
  const m = A.length;
  const P = zeros(m, m);
  for (let k = 0; k < r; k++) for (let i = 0; i < m; i++) for (let j = 0; j < m; j++) P[i][j] += U[i][k] * U[j][k];
  return { P, rank: r, fullColumnRank: r === (A[0]?.length ?? 0) };
}

/** The textbook formula A(AᵀA)⁻¹Aᵀ for two columns. Null when AᵀA is singular. */
export function normalEquationProjection(A: Mat): Mat | null {
  const At = transpose(A);
  const G = matmul(At, A);
  const d = G[0][0] * G[1][1] - G[0][1] * G[1][0];
  if (Math.abs(d) <= 1e-12 * Math.max(G[0][0] * G[1][1], Number.MIN_VALUE)) return null;
  const inv = [[G[1][1] / d, -G[0][1] / d], [-G[1][0] / d, G[0][0] / d]];
  return matmul(matmul(A, inv), At);
}

export function projectOntoColumns(A: Mat, x: Vec) {
  const { P, rank, fullColumnRank } = subspaceProjection(A);
  const p = matvec(P, x);
  const r = vsub(x, p);
  const scale = Math.max(norm2(x), Number.MIN_VALUE);
  const check = Array.from({ length: A[0].length }, (_, j) => {
    const c = column(A, j);
    const v = dot(c, r);
    return Math.abs(v) <= 1e-10 * scale * Math.max(norm2(c), 1) ? 0 : v;
  });
  return { P, rank, fullColumnRank, p, r, check };
}

/** Classical Gram–Schmidt on the columns of A, reporting each removed projection. Dependent columns are skipped. */
export function gramSchmidt(cols: Vec[], tol = 1e-10): { q: (Vec | null)[]; w: Vec[]; removed: Vec[][] } {
  const q: (Vec | null)[] = [];
  const w: Vec[] = [];
  const removed: Vec[][] = [];
  for (const c of cols) {
    let rest = c.slice();
    const rem: Vec[] = [];
    for (const u of q) {
      if (!u) continue;
      const part = vscale(u, dot(c, u));
      rem.push(part);
      rest = vsub(rest, part);
    }
    const len = norm2(rest);
    const ok = len > tol * Math.max(norm2(c), Number.MIN_VALUE);
    w.push(ok ? rest : rest.map(() => 0));
    q.push(ok ? vscale(rest, 1 / len) : null);
    removed.push(rem);
  }
  return { q, w, removed };
}
