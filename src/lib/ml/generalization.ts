import type { Rng } from "@/lib/math/random";
import { evaluate, fitPolynomial, sampleDataset, type Point2 } from "@/lib/ml/regression";
import { fitOLS, mseLinear } from "@/lib/ml/regularization";

/** Shuffle indices 0..n−1 with the given RNG and deal them into k folds (sizes differ by ≤ 1). */
export function kFolds(n: number, k: number, rng: Rng): number[] {
  const idx = Array.from({ length: n }, (_, i) => i);
  for (let i = n - 1; i > 0; i--) {
    const j = rng.int(i + 1);
    [idx[i], idx[j]] = [idx[j], idx[i]];
  }
  const fold = new Array<number>(n);
  idx.forEach((v, pos) => (fold[v] = pos % k));
  return fold;
}

export interface CvRow {
  degree: number;
  trainMse: number;
  cvMse: number;
  cvSe: number;
  /** MSE on a large fresh sample from the same distribution (unavailable in practice). */
  freshMse: number;
  foldMse: number[];
}

/** k-fold cross-validation of polynomial degree; the fitted scaling uses training folds only. */
export function cvPolynomial(points: Point2[], degrees: number[], fold: number[], k: number, fresh: Point2[], domain: [number, number]): CvRow[] {
  return degrees.map((degree) => {
    const foldMse: number[] = [];
    for (let f = 0; f < k; f++) {
      const tr = points.filter((_, i) => fold[i] !== f);
      const va = points.filter((_, i) => fold[i] === f);
      if (!va.length || tr.length <= degree) {
        foldMse.push(NaN);
        continue;
      }
      foldMse.push(evaluate(fitPolynomial(tr, degree, domain), va));
    }
    const ok = foldMse.filter(Number.isFinite);
    const cv = ok.reduce((a, b) => a + b, 0) / Math.max(1, ok.length);
    const sd = Math.sqrt(ok.reduce((s, v) => s + (v - cv) ** 2, 0) / Math.max(1, ok.length - 1));
    const full = fitPolynomial(points, degree, domain);
    return { degree, trainMse: evaluate(full, points), cvMse: ok.length ? cv : NaN, cvSe: sd / Math.sqrt(Math.max(1, ok.length)), freshMse: evaluate(full, fresh), foldMse };
  });
}

// ---------------- Leakage: feature selection outside vs inside the CV loop ----------------

function corrAbs(X: number[][], y: number[], j: number): number {
  const n = y.length;
  let mx = 0;
  let my = 0;
  for (let i = 0; i < n; i++) {
    mx += X[i][j];
    my += y[i];
  }
  mx /= n;
  my /= n;
  let sxy = 0;
  let sxx = 0;
  let syy = 0;
  for (let i = 0; i < n; i++) {
    const a = X[i][j] - mx;
    const b = y[i] - my;
    sxy += a * b;
    sxx += a * a;
    syy += b * b;
  }
  return sxx > 0 && syy > 0 ? Math.abs(sxy) / Math.sqrt(sxx * syy) : 0;
}

export function topFeatures(X: number[][], y: number[], m: number): number[] {
  const p = X[0].length;
  return Array.from({ length: p }, (_, j) => j)
    .map((j) => ({ j, c: corrAbs(X, y, j) }))
    .sort((a, b) => b.c - a.c)
    .slice(0, m)
    .map((o) => o.j);
}

export interface LeakageResult {
  leakyCv: number;
  honestCv: number;
  freshTest: number;
  /** MSE of always predicting the training mean on fresh data: the best possible here, since y is pure noise. */
  baseline: number;
}

/**
 * The labels are pure noise, independent of all p features, so no model can beat
 * predicting the mean. Selecting the m most correlated features on ALL rows before
 * cross-validation leaks label information into every validation fold.
 */
export function leakageDemo(rng: Rng, n: number, p: number, m: number, k: number): LeakageResult {
  const gen = (rows: number) => ({
    X: Array.from({ length: rows }, () => Array.from({ length: p }, () => rng.normal())),
    y: Array.from({ length: rows }, () => rng.normal()),
  });
  const d = gen(n);
  const fresh = gen(1000);
  const fold = kFolds(n, k, rng);
  const sub = (X: number[][], cols: number[]) => X.map((r) => cols.map((c) => r[c]));
  const cv = (selectInside: boolean) => {
    const global = selectInside ? [] : topFeatures(d.X, d.y, m);
    let s = 0;
    for (let f = 0; f < k; f++) {
      const tri = d.y.map((_, i) => i).filter((i) => fold[i] !== f);
      const vai = d.y.map((_, i) => i).filter((i) => fold[i] === f);
      const Xtr = tri.map((i) => d.X[i]);
      const ytr = tri.map((i) => d.y[i]);
      const cols = selectInside ? topFeatures(Xtr, ytr, m) : global;
      const model = fitOLS(sub(Xtr, cols), ytr);
      s += mseLinear(model, sub(vai.map((i) => d.X[i]), cols), vai.map((i) => d.y[i])) * vai.length;
    }
    return s / n;
  };
  const cols = topFeatures(d.X, d.y, m);
  const model = fitOLS(sub(d.X, cols), d.y);
  const ybar = d.y.reduce((a, b) => a + b, 0) / n;
  return {
    leakyCv: cv(false),
    honestCv: cv(true),
    freshTest: mseLinear(model, sub(fresh.X, cols), fresh.y),
    baseline: fresh.y.reduce((s, v) => s + (v - ybar) ** 2, 0) / fresh.y.length,
  };
}

// ---------------- Covariate shift ----------------

export interface ShiftRow {
  shift: number;
  inDistMse: number;
  shiftedMse: number;
}

/**
 * Train on x ~ U(−1.5, 1.5); test on x ~ U(−1.5 + s, 1.5 + s). The conditional y | x is
 * unchanged (pure covariate shift), yet error grows once test inputs leave the training range.
 */
export function covariateShift(rng: Rng, f: (x: number) => number, degree: number, noise: number, shifts: number[], n = 60): { train: Point2[]; rows: ShiftRow[]; model: ReturnType<typeof fitPolynomial> } {
  const train = sampleDataset(rng, n, noise, f, [-1.5, 1.5]);
  const model = fitPolynomial(train, degree, [-1.5, 1.5]);
  const inDist = sampleDataset(rng, 500, noise, f, [-1.5, 1.5]);
  const rows = shifts.map((s) => ({ shift: s, inDistMse: evaluate(model, inDist), shiftedMse: evaluate(model, sampleDataset(rng, 500, noise, f, [-1.5 + s, 1.5 + s])) }));
  return { train, rows, model };
}
