import type { Rng } from "@/lib/math/random";

/** log Γ(x) for x > 0: shift to x ≥ 10 with Γ(x+1) = xΓ(x), then Stirling's series. */
export function logGamma(x: number): number {
  let shift = 0;
  while (x < 10) {
    shift += Math.log(x);
    x += 1;
  }
  const x2 = 1 / (x * x);
  const series = (1 / x) * (1 / 12 - x2 * (1 / 360 - x2 * (1 / 1260 - x2 * (1 / 1680 - x2 / 1188))));
  return (x - 0.5) * Math.log(x) - x + 0.5 * Math.log(2 * Math.PI) + series - shift;
}

/** Volume of the unit d-ball divided by the volume of its bounding cube [−1, 1]^d (exact). */
export function ballToCubeRatio(d: number): number {
  return Math.exp((d / 2) * Math.log(Math.PI) - logGamma(d / 2 + 1) - d * Math.log(2));
}

/** Fraction of a d-ball's volume within distance ε of its surface: 1 − (1 − ε)^d (exact). */
export function shellFraction(d: number, eps: number): number {
  return 1 - Math.pow(1 - eps, d);
}

export interface DistanceStats {
  d: number;
  mean: number;
  sd: number;
  min: number;
  max: number;
  /** (max − min) / min over all pairs: relative contrast. */
  contrast: number;
  /** Pairwise distances divided by their mean (for the histogram). */
  normalised: number[];
}

/** Pairwise Euclidean distances between n uniform points in [0, 1]^d. */
export function distanceStats(rng: Rng, n: number, d: number): DistanceStats {
  const X = Array.from({ length: n }, () => Array.from({ length: d }, () => rng.next()));
  const D: number[] = [];
  for (let i = 0; i < n; i++)
    for (let j = i + 1; j < n; j++) {
      let s = 0;
      for (let k = 0; k < d; k++) s += (X[i][k] - X[j][k]) ** 2;
      D.push(Math.sqrt(s));
    }
  const mean = D.reduce((a, b) => a + b, 0) / D.length;
  const sd = Math.sqrt(D.reduce((s, v) => s + (v - mean) ** 2, 0) / D.length);
  const min = Math.min(...D);
  const max = Math.max(...D);
  return { d, mean, sd, min, max, contrast: (max - min) / min, normalised: D.map((v) => v / mean) };
}

/**
 * k-NN accuracy when 2 informative features are joined by `noiseDims` irrelevant ones,
 * and when one informative feature is expressed in units `unitScale` times larger
 * (with and without standardisation).
 */
export function knnExperiment(rng: Rng, opts: { nTrain: number; nTest: number; noiseDims: number; unitScale: number; k: number; standardise: boolean }) {
  const gen = (n: number) => {
    const X: number[][] = [];
    const y: number[] = [];
    for (let i = 0; i < n; i++) {
      const c = i % 2;
      const a = (c ? 0.9 : -0.9) + rng.normal(0, 0.7);
      const b = (c ? 0.9 : -0.9) + rng.normal(0, 0.7);
      // irrelevant feature in huge units: dominates raw Euclidean distance
      const row = [a, b * 1, rng.normal(0, 1) * opts.unitScale];
      for (let k = 0; k < opts.noiseDims; k++) row.push(rng.normal(0, 1));
      X.push(row);
      y.push(c);
    }
    return { X, y };
  };
  const tr = gen(opts.nTrain);
  const te = gen(opts.nTest);
  const dcount = tr.X[0].length;
  const mu = new Array(dcount).fill(0);
  const sd = new Array(dcount).fill(1);
  if (opts.standardise) {
    for (let j = 0; j < dcount; j++) {
      mu[j] = tr.X.reduce((s, r) => s + r[j], 0) / tr.X.length;
      sd[j] = Math.sqrt(tr.X.reduce((s, r) => s + (r[j] - mu[j]) ** 2, 0) / tr.X.length) || 1;
    }
  }
  const z = (r: number[]) => r.map((v, j) => (v - mu[j]) / sd[j]);
  const Ztr = tr.X.map(z);
  let ok = 0;
  te.X.forEach((x, i) => {
    const q = z(x);
    const nn = Ztr.map((r, j) => ({ d: r.reduce((s, v, k) => s + (v - q[k]) ** 2, 0), y: tr.y[j] })).sort((a, b) => a.d - b.d).slice(0, opts.k);
    const vote = nn.reduce((s, o) => s + o.y, 0) / nn.length >= 0.5 ? 1 : 0;
    if (vote === te.y[i]) ok++;
  });
  return ok / te.X.length;
}
