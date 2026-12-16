import type { Mat, Vec } from "@/lib/linear-algebra/matrix";
import { lstsq } from "@/lib/linear-algebra/decompositions";
import { norm1, norm2 } from "@/lib/linear-algebra/matrix";
import type { Rng } from "@/lib/math/random";
import { columnMeans, mean } from "@/lib/statistics/descriptive";

/**
 * Conventions used everywhere in the studio (the intercept b is never penalised):
 *   OLS:   minimise ½‖y − b − Xw‖²
 *   Ridge: minimise ½‖y − b − Xw‖² + (λ/2)‖w‖²₂
 *   Lasso: minimise ½‖y − b − Xw‖² + λ‖w‖₁
 */
export interface LinearModel {
  w: Vec;
  b: number;
  iterations?: number;
}

function centerData(X: Mat, y: Vec) {
  const mx = columnMeans(X);
  const my = mean(y);
  return { Xc: X.map((r) => r.map((v, j) => v - mx[j])), yc: y.map((v) => v - my), mx, my };
}

function intercept(mx: Vec, my: number, w: Vec): number {
  return my - mx.reduce((s, m, j) => s + m * w[j], 0);
}

export function fitOLS(X: Mat, y: Vec): LinearModel {
  const { Xc, yc, mx, my } = centerData(X, y);
  const w = lstsq(Xc, yc).x;
  return { w, b: intercept(mx, my, w) };
}

/**
 * Ridge via the augmented least-squares system [Xc; √λ I] w ≈ [yc; 0],
 * solved with Householder QR. This avoids forming (XᵀX + λI)⁻¹ explicitly.
 */
export function fitRidge(X: Mat, y: Vec, lambda: number): LinearModel {
  if (lambda <= 0) return fitOLS(X, y);
  const { Xc, yc, mx, my } = centerData(X, y);
  const p = X[0].length;
  const s = Math.sqrt(lambda);
  const A = [...Xc, ...Array.from({ length: p }, (_, i) => Array.from({ length: p }, (_, j) => (i === j ? s : 0)))];
  const rhs = [...yc, ...new Array<number>(p).fill(0)];
  const w = lstsq(A, rhs).x;
  return { w, b: intercept(mx, my, w) };
}

export function softThreshold(z: number, t: number): number {
  if (z > t) return z - t;
  if (z < -t) return z + t;
  return 0;
}

/** Lasso by cyclic coordinate descent with exact soft-thresholding updates. */
export function fitLasso(X: Mat, y: Vec, lambda: number, opts: { maxIter?: number; tol?: number; warmStart?: Vec } = {}): LinearModel {
  const { Xc, yc, mx, my } = centerData(X, y);
  const n = Xc.length;
  const p = Xc[0].length;
  const maxIter = opts.maxIter ?? 5000;
  const tol = opts.tol ?? 1e-10;
  const w = opts.warmStart ? opts.warmStart.slice() : new Array<number>(p).fill(0);
  const colSq = Array.from({ length: p }, (_, j) => Xc.reduce((s, r) => s + r[j] * r[j], 0));
  const r = yc.map((v, i) => v - Xc[i].reduce((s, x, j) => s + x * w[j], 0));
  let it = 0;
  for (; it < maxIter; it++) {
    let maxDelta = 0;
    for (let j = 0; j < p; j++) {
      if (colSq[j] === 0) continue;
      let rho = 0;
      for (let i = 0; i < n; i++) rho += Xc[i][j] * (r[i] + Xc[i][j] * w[j]);
      const wNew = softThreshold(rho, lambda) / colSq[j];
      const d = wNew - w[j];
      if (d !== 0) {
        for (let i = 0; i < n; i++) r[i] -= Xc[i][j] * d;
        w[j] = wNew;
        maxDelta = Math.max(maxDelta, Math.abs(d));
      }
    }
    if (maxDelta < tol) break;
  }
  return { w, b: intercept(mx, my, w), iterations: it + 1 };
}

export function predictLinear(m: LinearModel, X: Mat): Vec {
  return X.map((r) => m.b + r.reduce((s, x, j) => s + x * m.w[j], 0));
}

export function mseLinear(m: LinearModel, X: Mat, y: Vec): number {
  const p = predictLinear(m, X);
  return p.reduce((s, v, i) => s + (v - y[i]) ** 2, 0) / y.length;
}

/** Smallest λ for which the lasso solution is exactly zero: λ_max = ‖Xcᵀ yc‖∞. */
export function lassoLambdaMax(X: Mat, y: Vec): number {
  const { Xc, yc } = centerData(X, y);
  const p = Xc[0].length;
  let mx = 0;
  for (let j = 0; j < p; j++) mx = Math.max(mx, Math.abs(Xc.reduce((s, r, i) => s + r[j] * yc[i], 0)));
  return mx;
}

/** KKT residual of the lasso optimality conditions (0 at an exact solution). */
export function lassoKKTViolation(X: Mat, y: Vec, m: LinearModel, lambda: number): number {
  const { Xc, yc } = centerData(X, y);
  const r = yc.map((v, i) => v - Xc[i].reduce((s, x, j) => s + x * m.w[j], 0));
  let worst = 0;
  m.w.forEach((wj, j) => {
    const c = Xc.reduce((s, row, i) => s + row[j] * r[i], 0);
    if (wj !== 0) worst = Math.max(worst, Math.abs(c - lambda * Math.sign(wj)));
    else worst = Math.max(worst, Math.max(0, Math.abs(c) - lambda));
  });
  return worst;
}

export interface RegDataset {
  Xtrain: Mat;
  ytrain: Vec;
  Xtest: Mat;
  ytest: Vec;
  trueW: Vec;
}

/**
 * Synthetic data: features x ~ N(0, Σ) with Σ_ij = ρ^|i−j| (AR(1) correlation),
 * y = xᵀw* + ε with a sparse w*.
 */
export function makeRegressionData(
  rng: Rng,
  opts: { nTrain: number; nTest: number; noise: number; correlation: number; trueW: Vec },
): RegDataset {
  const p = opts.trueW.length;
  const rho = opts.correlation;
  const sample = (): Vec => {
    const x: Vec = [];
    for (let j = 0; j < p; j++) {
      const z = rng.normal();
      x.push(j === 0 ? z : rho * x[j - 1] + Math.sqrt(1 - rho * rho) * z);
    }
    return x;
  };
  const gen = (n: number) => {
    const X = Array.from({ length: n }, sample);
    const y = X.map((x) => x.reduce((s, v, j) => s + v * opts.trueW[j], 0) + rng.normal(0, opts.noise));
    return { X, y };
  };
  const tr = gen(opts.nTrain);
  const te = gen(opts.nTest);
  return { Xtrain: tr.X, ytrain: tr.y, Xtest: te.X, ytest: te.y, trueW: opts.trueW };
}

export interface PathPoint {
  lambda: number;
  w: Vec;
  trainMse: number;
  testMse: number;
  l1: number;
  l2: number;
  nonzero: number;
}

export function regularizationPath(kind: "ridge" | "lasso", d: RegDataset, lambdas: number[]): PathPoint[] {
  let warm: Vec | undefined;
  return lambdas.map((lambda) => {
    const m = kind === "ridge" ? fitRidge(d.Xtrain, d.ytrain, lambda) : fitLasso(d.Xtrain, d.ytrain, lambda, { warmStart: warm });
    warm = m.w;
    return {
      lambda,
      w: m.w,
      trainMse: mseLinear(m, d.Xtrain, d.ytrain),
      testMse: mseLinear(m, d.Xtest, d.ytest),
      l1: norm1(m.w),
      l2: norm2(m.w),
      nonzero: m.w.filter((v) => Math.abs(v) > 1e-10).length,
    };
  });
}

/** Unpenalised loss ½‖yc − Xc w‖² as a function of w (for contour plots). */
export function makeLossFunction(X: Mat, y: Vec): (w: Vec) => number {
  const { Xc, yc } = centerData(X, y);
  return (w) => 0.5 * Xc.reduce((s, r, i) => s + (yc[i] - r.reduce((a, x, j) => a + x * w[j], 0)) ** 2, 0);
}
