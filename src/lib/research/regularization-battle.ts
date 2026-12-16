import type { Vec } from "@/lib/linear-algebra/matrix";
import { createRng } from "@/lib/math/random";
import { fitLasso, fitOLS, fitRidge, makeRegressionData, mseLinear, type LinearModel } from "@/lib/ml/regularization";

/**
 * Controlled comparison of OLS, ridge and lasso. Every method sees the identical
 * train/test split in every trial; only the estimator changes.
 */
export interface BattleConfig {
  features: number;
  /** Number of non-zero entries in the true weight vector. */
  sparsity: number;
  nTrain: number;
  nTest: number;
  noise: number;
  correlation: number;
  lambdaRidge: number;
  lambdaLasso: number;
  trials: number;
  seed: number;
}

export type Estimator = "ols" | "ridge" | "lasso";
export const ESTIMATORS: Estimator[] = ["ols", "ridge", "lasso"];

export interface BattleRun {
  trial: number;
  estimator: Estimator;
  trainMse: number;
  testMse: number;
  nonzero: number;
  /** ‖ŵ − w*‖₂ */
  coefError: number;
  /** Support recovery against the true sparse w*. */
  truePositives: number;
  falsePositives: number;
  w: Vec;
}

export interface EstimatorSummary {
  estimator: Estimator;
  meanTestMse: number;
  sdTestMse: number;
  meanTrainMse: number;
  meanNonzero: number;
  meanCoefError: number;
  /** Trials in which this estimator had the lowest test MSE. */
  wins: number;
}

export interface BattleResult {
  config: BattleConfig;
  trueW: Vec;
  runs: BattleRun[];
  summary: Record<Estimator, EstimatorSummary>;
}

const ZERO = 1e-8;

export function makeTrueWeights(features: number, sparsity: number): Vec {
  const k = Math.max(0, Math.min(features, sparsity));
  // Deterministic, alternating-sign, decaying magnitudes so runs are comparable.
  return Array.from({ length: features }, (_, j) => (j < k ? (j % 2 === 0 ? 1 : -1) * (2 - (1.5 * j) / Math.max(1, k)) : 0));
}

export function fitEstimator(e: Estimator, X: number[][], y: Vec, cfg: Pick<BattleConfig, "lambdaRidge" | "lambdaLasso">): LinearModel {
  if (e === "ols") return fitOLS(X, y);
  if (e === "ridge") return fitRidge(X, y, cfg.lambdaRidge);
  return fitLasso(X, y, cfg.lambdaLasso, { maxIter: 2000, tol: 1e-9 });
}

function sd(xs: number[]): number {
  if (xs.length < 2) return 0;
  const m = xs.reduce((a, b) => a + b, 0) / xs.length;
  return Math.sqrt(xs.reduce((s, x) => s + (x - m) ** 2, 0) / (xs.length - 1));
}

export function runBattle(cfg: BattleConfig): BattleResult {
  const rng = createRng(cfg.seed);
  const trueW = makeTrueWeights(cfg.features, cfg.sparsity);
  const runs: BattleRun[] = [];
  for (let trial = 0; trial < cfg.trials; trial++) {
    const d = makeRegressionData(rng, { nTrain: cfg.nTrain, nTest: cfg.nTest, noise: cfg.noise, correlation: cfg.correlation, trueW });
    for (const estimator of ESTIMATORS) {
      const m = fitEstimator(estimator, d.Xtrain, d.ytrain, cfg);
      const nz = m.w.map((v) => Math.abs(v) > ZERO);
      runs.push({
        trial,
        estimator,
        trainMse: mseLinear(m, d.Xtrain, d.ytrain),
        testMse: mseLinear(m, d.Xtest, d.ytest),
        nonzero: nz.filter(Boolean).length,
        coefError: Math.sqrt(m.w.reduce((s, v, j) => s + (v - trueW[j]) ** 2, 0)),
        truePositives: nz.filter((z, j) => z && trueW[j] !== 0).length,
        falsePositives: nz.filter((z, j) => z && trueW[j] === 0).length,
        w: m.w,
      });
    }
  }
  const summary = {} as Record<Estimator, EstimatorSummary>;
  for (const e of ESTIMATORS) {
    const mine = runs.filter((r) => r.estimator === e);
    const avg = (f: (r: BattleRun) => number) => mine.reduce((s, r) => s + f(r), 0) / Math.max(1, mine.length);
    summary[e] = {
      estimator: e,
      meanTestMse: avg((r) => r.testMse),
      sdTestMse: sd(mine.map((r) => r.testMse)),
      meanTrainMse: avg((r) => r.trainMse),
      meanNonzero: avg((r) => r.nonzero),
      meanCoefError: avg((r) => r.coefError),
      wins: 0,
    };
  }
  for (let t = 0; t < cfg.trials; t++) {
    const trio = runs.slice(3 * t, 3 * t + 3);
    const best = trio.reduce((a, b) => (b.testMse < a.testMse ? b : a));
    summary[best.estimator].wins++;
  }
  return { config: cfg, trueW, runs, summary };
}

/**
 * Sensitivity to λ: mean test MSE over `trials` fresh splits for each λ.
 * The same splits are reused for every λ and for both penalties.
 */
export function lambdaSensitivity(cfg: BattleConfig, lambdas: number[], trials = Math.min(cfg.trials, 10)) {
  const rng = createRng(cfg.seed);
  const trueW = makeTrueWeights(cfg.features, cfg.sparsity);
  const data = Array.from({ length: trials }, () =>
    makeRegressionData(rng, { nTrain: cfg.nTrain, nTest: cfg.nTest, noise: cfg.noise, correlation: cfg.correlation, trueW }),
  );
  const ols = data.reduce((s, d) => s + mseLinear(fitOLS(d.Xtrain, d.ytrain), d.Xtest, d.ytest), 0) / trials;
  const curve = (kind: "ridge" | "lasso") =>
    lambdas.map((l) => data.reduce((s, d) => s + mseLinear(kind === "ridge" ? fitRidge(d.Xtrain, d.ytrain, l) : fitLasso(d.Xtrain, d.ytrain, l), d.Xtest, d.ytest), 0) / trials);
  return { lambdas, ridge: curve("ridge"), lasso: curve("lasso"), ols };
}

export function battleRows(r: BattleResult): Record<string, unknown>[] {
  return r.runs.map(({ w, ...rest }) => ({ ...rest, ...Object.fromEntries(w.map((v, j) => [`w${j + 1}`, v])) }));
}
