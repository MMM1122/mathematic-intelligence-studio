import type { Mat, Vec } from "@/lib/linear-algebra/matrix";
import { dot, matvec } from "@/lib/linear-algebra/matrix";
import { eigSymmetric } from "@/lib/linear-algebra/decompositions";
import { center, columnMeans, covarianceMatrix } from "./descriptive";

export interface PCAResult {
  mean: Vec;
  centered: Mat;
  covariance: Mat;
  /** Principal directions as columns (d×d), sorted by decreasing variance. */
  components: Mat;
  /** Eigenvalues of the covariance = variance captured along each component. */
  eigenvalues: Vec;
  explainedVarianceRatio: Vec;
}

export function pca(X: Mat): PCAResult {
  if (X.length < 2) throw new Error("PCA needs at least two observations");
  const mu = columnMeans(X);
  const Xc = center(X, mu);
  const S = covarianceMatrix(X);
  const { values, vectors } = eigSymmetric(S);
  const clipped = values.map((v) => Math.max(v, 0));
  const total = clipped.reduce((a, b) => a + b, 0);
  return {
    mean: mu,
    centered: Xc,
    covariance: S,
    components: vectors,
    eigenvalues: clipped,
    explainedVarianceRatio: clipped.map((v) => (total > 0 ? v / total : 0)),
  };
}

/** Columns 0..k-1 of the component matrix, as an array of d-vectors. */
export function topComponents(p: PCAResult, k: number): Vec[] {
  return Array.from({ length: k }, (_, c) => p.components.map((r) => r[c]));
}

/** Scores Z = Xc W (n×k) for orthonormal directions W given as vectors. */
export function project(Xc: Mat, directions: Vec[]): Mat {
  return Xc.map((x) => directions.map((u) => dot(x, u)));
}

/** Reconstruction x̂ = μ + Σ_k z_k u_k. */
export function reconstruct(Z: Mat, directions: Vec[], mu: Vec): Mat {
  return Z.map((z) => mu.map((m, j) => m + directions.reduce((s, u, k) => s + z[k] * u[j], 0)));
}

/** Mean squared reconstruction error (sum over coordinates, averaged over points). */
export function reconstructionError(X: Mat, Xhat: Mat): number {
  let s = 0;
  for (let i = 0; i < X.length; i++) for (let j = 0; j < X[i].length; j++) s += (X[i][j] - Xhat[i][j]) ** 2;
  return s / X.length;
}

/** Sample variance of the data projected onto a unit vector u: uᵀΣu. */
export function projectedVariance(S: Mat, u: Vec): number {
  return dot(u, matvec(S, u));
}
