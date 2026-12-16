import type { Mat, Vec } from "@/lib/linear-algebra/matrix";

export function mean(xs: Vec): number {
  if (xs.length === 0) return NaN;
  let s = 0;
  for (const x of xs) s += x;
  return s / xs.length;
}

/** Variance with denominator n − ddof (ddof = 1 gives the unbiased sample variance). */
export function variance(xs: Vec, ddof = 1): number {
  const n = xs.length;
  if (n - ddof <= 0) return NaN;
  const m = mean(xs);
  let s = 0;
  for (const x of xs) s += (x - m) ** 2;
  return s / (n - ddof);
}

/** Column means of an n×d data matrix (rows are observations). */
export function columnMeans(X: Mat): Vec {
  const n = X.length;
  const d = X[0]?.length ?? 0;
  const mu = new Array<number>(d).fill(0);
  for (const row of X) for (let j = 0; j < d; j++) mu[j] += row[j];
  return mu.map((v) => v / n);
}

export function center(X: Mat, mu = columnMeans(X)): Mat {
  return X.map((r) => r.map((v, j) => v - mu[j]));
}

/** Sample covariance Σ = XcᵀXc/(n − 1) of an n×d data matrix. */
export function covarianceMatrix(X: Mat, ddof = 1): Mat {
  const n = X.length;
  const d = X[0]?.length ?? 0;
  const Xc = center(X);
  const S: Mat = Array.from({ length: d }, () => new Array<number>(d).fill(0));
  for (const r of Xc) for (let i = 0; i < d; i++) for (let j = i; j < d; j++) S[i][j] += r[i] * r[j];
  for (let i = 0; i < d; i++)
    for (let j = i; j < d; j++) {
      S[i][j] /= n - ddof;
      S[j][i] = S[i][j];
    }
  return S;
}

export function correlation(xs: Vec, ys: Vec): number {
  const mx = mean(xs);
  const my = mean(ys);
  let sxy = 0;
  let sxx = 0;
  let syy = 0;
  for (let i = 0; i < xs.length; i++) {
    sxy += (xs[i] - mx) * (ys[i] - my);
    sxx += (xs[i] - mx) ** 2;
    syy += (ys[i] - my) ** 2;
  }
  return sxy / Math.sqrt(sxx * syy);
}

export function mse(pred: Vec, y: Vec): number {
  let s = 0;
  for (let i = 0; i < y.length; i++) s += (pred[i] - y[i]) ** 2;
  return s / y.length;
}
