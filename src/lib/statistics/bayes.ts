/** Conditional probability, Bayesian updating and maximum likelihood. */
import { density, logBeta } from "./distributions";

/** Diagnostic test: posterior P(D | +) and natural-frequency counts per N people. */
export function diagnostic(prevalence: number, sensitivity: number, specificity: number, N = 1000) {
  const sick = prevalence * N;
  const tp = sensitivity * sick;
  const fn = sick - tp;
  const healthy = N - sick;
  const tn = specificity * healthy;
  const fp = healthy - tn;
  const pPos = (tp + fp) / N;
  return { tp, fn, fp, tn, pPos, ppv: tp + fp > 0 ? tp / (tp + fp) : NaN, npv: tn + fn > 0 ? tn / (tn + fn) : NaN };
}

/** Beta(α,β) prior + k successes in n Bernoulli trials → Beta(α+k, β+n−k). */
export function betaPosterior(alpha: number, beta: number, k: number, n: number) {
  const a = alpha + k, b = beta + n - k;
  return {
    a, b,
    mean: a / (a + b),
    map: a > 1 && b > 1 ? (a - 1) / (a + b - 2) : a >= b ? 1 : 0,
    mle: n > 0 ? k / n : NaN,
  };
}
export function betaPdf(x: number, a: number, b: number): number {
  return density("beta", { alpha: a, beta: b }, x);
}
/** Central credible interval by numerically integrating the Beta pdf on a fine grid. */
export function betaInterval(a: number, b: number, mass = 0.95, grid = 4000): [number, number] {
  const xs: number[] = [], cdf: number[] = [];
  let s = 0;
  for (let i = 0; i <= grid; i++) {
    const x = i / grid;
    const y = x === 0 || x === 1 ? 0 : betaPdf(x, a, b);
    if (i > 0) s += (y + (xs.length ? betaPdf(Math.max(1e-12, xs[xs.length - 1]), a, b) : 0)) / (2 * grid);
    xs.push(x);
    cdf.push(s);
  }
  const tot = cdf[cdf.length - 1];
  const lo = (1 - mass) / 2, hi = 1 - lo;
  const find = (q: number) => xs[cdf.findIndex((c) => c / tot >= q)] ?? 1;
  return [find(lo), find(hi)];
}
/** Log marginal likelihood of k successes in n ordered trials under a Beta(α,β) prior. */
export function logEvidence(alpha: number, beta: number, k: number, n: number): number {
  return logBeta(alpha + k, beta + n - k) - logBeta(alpha, beta);
}

/** Gaussian log-likelihood and its maximiser. */
export function gaussianLogLik(data: number[], mu: number, sigma: number): number {
  const n = data.length;
  let ss = 0;
  for (const x of data) ss += (x - mu) ** 2;
  return -n * Math.log(sigma * Math.sqrt(2 * Math.PI)) - ss / (2 * sigma * sigma);
}
export function gaussianMLE(data: number[]): { mu: number; sigma: number } {
  const n = data.length;
  const mu = data.reduce((a, b) => a + b, 0) / n;
  const v = data.reduce((a, x) => a + (x - mu) ** 2, 0) / n; // MLE divides by n (biased)
  return { mu, sigma: Math.sqrt(v) };
}
/** Bernoulli log-likelihood of p given k successes in n trials. */
export function bernoulliLogLik(p: number, k: number, n: number): number {
  if (p <= 0) return k === 0 ? 0 : -Infinity;
  if (p >= 1) return k === n ? 0 : -Infinity;
  return k * Math.log(p) + (n - k) * Math.log(1 - p);
}
