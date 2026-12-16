import type { Mat, Vec } from "@/lib/linear-algebra/matrix";
import { lstsq } from "@/lib/linear-algebra/decompositions";
import type { Rng } from "@/lib/math/random";
import { mse } from "@/lib/statistics/descriptive";

export interface Point2 {
  x: number;
  y: number;
}

/**
 * Inputs are mapped to [-1, 1] before building polynomial features so the
 * Vandermonde matrix stays well conditioned for higher degrees.
 */
export interface FeatureScaling {
  center: number;
  halfRange: number;
}

export function scalingFor(xs: Vec, domain?: [number, number]): FeatureScaling {
  const lo = domain ? domain[0] : Math.min(...xs);
  const hi = domain ? domain[1] : Math.max(...xs);
  const half = (hi - lo) / 2 || 1;
  return { center: (hi + lo) / 2, halfRange: half };
}

export function polynomialFeatures(x: number, degree: number, s: FeatureScaling): Vec {
  const u = (x - s.center) / s.halfRange;
  const row = [1];
  for (let p = 1; p <= degree; p++) row.push(row[p - 1] * u);
  return row;
}

export interface PolyModel {
  degree: number;
  /** Coefficients in the scaled variable u = (x − c)/h. */
  coef: Vec;
  scaling: FeatureScaling;
  method: string;
}

export function predictPoly(m: PolyModel, x: number): number {
  const phi = polynomialFeatures(x, m.degree, m.scaling);
  let s = 0;
  for (let i = 0; i < phi.length; i++) s += phi[i] * m.coef[i];
  return s;
}

/** Least-squares polynomial fit through Householder QR (SVD fallback when rank deficient). */
export function fitPolynomial(points: Point2[], degree: number, domain?: [number, number]): PolyModel {
  const scaling = scalingFor(
    points.map((p) => p.x),
    domain,
  );
  const X = points.map((p) => polynomialFeatures(p.x, degree, scaling));
  const y = points.map((p) => p.y);
  const r = lstsq(X, y);
  return { degree, coef: r.x, scaling, method: r.method === "qr" ? "Householder QR" : "SVD (rank-deficient)" };
}

/**
 * Batch gradient descent on the mean squared error, for comparison with the direct solver.
 * Returns the model and the training-loss history.
 */
export function fitPolynomialGD(
  points: Point2[],
  degree: number,
  lr: number,
  iterations: number,
  domain?: [number, number],
): { model: PolyModel; history: number[] } {
  const scaling = scalingFor(
    points.map((p) => p.x),
    domain,
  );
  const X = points.map((p) => polynomialFeatures(p.x, degree, scaling));
  const y = points.map((p) => p.y);
  const n = X.length;
  const w = new Array<number>(degree + 1).fill(0);
  const history: number[] = [];
  for (let it = 0; it < iterations; it++) {
    const g = new Array<number>(degree + 1).fill(0);
    let loss = 0;
    for (let i = 0; i < n; i++) {
      let pred = 0;
      for (let j = 0; j <= degree; j++) pred += X[i][j] * w[j];
      const r = pred - y[i];
      loss += r * r;
      for (let j = 0; j <= degree; j++) g[j] += (2 / n) * r * X[i][j];
    }
    history.push(loss / n);
    for (let j = 0; j <= degree; j++) w[j] -= lr * g[j];
  }
  return { model: { degree, coef: w, scaling, method: "Gradient descent" }, history };
}

export function evaluate(m: PolyModel, pts: Point2[]): number {
  if (pts.length === 0) return NaN;
  return mse(
    pts.map((p) => predictPoly(m, p.x)),
    pts.map((p) => p.y),
  );
}

export type TrueFunctionId = "sine" | "cubic" | "linear";

export const TRUE_FUNCTIONS: Record<TrueFunctionId, { f: (x: number) => number; tex: string }> = {
  sine: { f: (x) => Math.sin(1.5 * x), tex: "f(x) = \\sin(1.5x)" },
  cubic: { f: (x) => 0.25 * x ** 3 - 0.8 * x, tex: "f(x) = 0.25x^3 - 0.8x" },
  linear: { f: (x) => 0.7 * x + 0.3, tex: "f(x) = 0.7x + 0.3" },
};

/** Sample n points x ~ U(lo, hi), y = f(x) + ε, ε ~ N(0, σ²). */
export function sampleDataset(rng: Rng, n: number, noise: number, f: (x: number) => number, domain: [number, number] = [-3, 3]): Point2[] {
  return Array.from({ length: n }, () => {
    const x = rng.uniform(domain[0], domain[1]);
    return { x, y: f(x) + rng.normal(0, noise) };
  });
}

export interface BiasVarianceRow {
  degree: number;
  bias2: number;
  variance: number;
  noise: number;
  /** Average test MSE across repeated datasets (estimates bias² + variance + σ²). */
  testMse: number;
  trainMse: number;
}

/**
 * Monte Carlo bias–variance estimate: draw many independent training sets from the
 * same distribution, fit each one, and examine the spread of predictions on a grid.
 */
export function biasVarianceStudy(
  rng: Rng,
  degrees: number[],
  opts: { datasets: number; n: number; noise: number; f: (x: number) => number; domain?: [number, number]; gridSize?: number },
): BiasVarianceRow[] {
  const domain = opts.domain ?? [-3, 3];
  const G = opts.gridSize ?? 60;
  const grid = Array.from({ length: G }, (_, i) => domain[0] + ((domain[1] - domain[0]) * (i + 0.5)) / G);
  const sets = Array.from({ length: opts.datasets }, () => sampleDataset(rng, opts.n, opts.noise, opts.f, domain));
  return degrees.map((degree) => {
    const preds: number[][] = [];
    let train = 0;
    let test = 0;
    for (const s of sets) {
      const m = fitPolynomial(s, degree, domain);
      const p = grid.map((x) => predictPoly(m, x));
      preds.push(p);
      train += evaluate(m, s);
      // fresh noisy test targets at the grid points
      test += grid.reduce((acc, x, i) => acc + (p[i] - (opts.f(x) + rng.normal(0, opts.noise))) ** 2, 0) / G;
    }
    let bias2 = 0;
    let vari = 0;
    grid.forEach((x, i) => {
      const col = preds.map((p) => p[i]);
      const avg = col.reduce((a, b) => a + b, 0) / col.length;
      bias2 += (avg - opts.f(x)) ** 2;
      vari += col.reduce((a, b) => a + (b - avg) ** 2, 0) / col.length;
    });
    return {
      degree,
      bias2: bias2 / G,
      variance: vari / G,
      noise: opts.noise ** 2,
      testMse: test / sets.length,
      trainMse: train / sets.length,
    };
  });
}

/** Simple linear regression closed form for y = w x + b (used for the residual animation). */
export function simpleLinear(points: Point2[]): { w: number; b: number } {
  const r = fitPolynomial(points, 1, [-1, 1]);
  // with domain [-1,1] the scaling is the identity: u = x
  return { b: r.coef[0], w: r.coef[1] };
}

export function sse(points: Point2[], w: number, b: number): number {
  return points.reduce((s, p) => s + (w * p.x + b - p.y) ** 2, 0);
}

export function designMatrix(points: Point2[], degree: number, s: FeatureScaling): Mat {
  return points.map((p) => polynomialFeatures(p.x, degree, s));
}
