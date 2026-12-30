import type { Rng } from "@/lib/math/random";

/** 2-D binary classification utilities. Labels are 0 / 1 everywhere. */
export interface Dataset2D {
  X: [number, number][];
  y: number[];
}

export type DatasetId = "blobs" | "moons" | "circles" | "xor";

export function makeDataset(id: DatasetId, n: number, noise: number, rng: Rng): Dataset2D {
  const X: [number, number][] = [];
  const y: number[] = [];
  for (let i = 0; i < n; i++) {
    const c = i % 2;
    let p: [number, number];
    if (id === "blobs") {
      p = c ? [1, 0.8] : [-1, -0.8];
      p = [p[0] + rng.normal(0, 0.6 + noise), p[1] + rng.normal(0, 0.6 + noise)];
    } else if (id === "moons") {
      const t = rng.uniform(0, Math.PI);
      p = c ? [1 - Math.cos(t) - 0.5, 0.5 - Math.sin(t)] : [Math.cos(t) - 0.5, Math.sin(t)];
      p = [1.3 * p[0] + rng.normal(0, 0.1 + noise), 1.3 * p[1] - 0.25 + rng.normal(0, 0.1 + noise)];
    } else if (id === "circles") {
      const t = rng.uniform(0, 2 * Math.PI);
      const r = c ? 0.6 : 1.6;
      p = [r * Math.cos(t) + rng.normal(0, 0.1 + noise), r * Math.sin(t) + rng.normal(0, 0.1 + noise)];
    } else {
      const sx = rng.next() < 0.5 ? -1 : 1;
      const sy = c ? -sx : sx;
      p = [sx * rng.uniform(0.2, 1.6) + rng.normal(0, noise), sy * rng.uniform(0.2, 1.6) + rng.normal(0, noise)];
    }
    X.push(p);
    y.push(c);
  }
  return { X, y };
}

export function accuracy(pred: number[], y: number[]): number {
  let ok = 0;
  for (let i = 0; i < y.length; i++) if (pred[i] === y[i]) ok++;
  return y.length ? ok / y.length : NaN;
}

// ---------------- k-NN ----------------
export function knnPredictProba(train: Dataset2D, k: number, p: [number, number], scale: [number, number] = [1, 1],metric="L2"): number {
  const kk = Math.max(1, Math.min(k, train.X.length));
  const d=train.X.map((q,i)=>{const a=Math.abs((q[0]-p[0])*scale[0]),b=Math.abs((q[1]-p[1])*scale[1]);return {d:metric==="L1"?a+b:metric==="L∞"?Math.max(a,b):a*a+b*b,y:train.y[i]}})
  d.sort((a, b) => a.d - b.d);
  let s = 0;
  for (let i = 0; i < kk; i++) s += d[i].y;
  return s / kk;
}

// ---------------- Feature maps ----------------
export type FeatureMap = "linear" | "quadratic" | "rbf";

/**
 * Explicit feature maps φ(x). "rbf" uses Gaussian bumps centred on landmark points
 * (the training inputs): φ_j(x) = exp(−‖x − z_j‖² / (2σ²)). Fitting a linear model on these
 * features is the primal form of a kernel method restricted to the landmarks.
 */
export function makeFeatureMap(kind: FeatureMap, landmarks: [number, number][] = [], sigma = 0.5): (x: [number, number]) => number[] {
  if (kind === "linear") return (x) => [1, x[0], x[1]];
  if (kind === "quadratic") return (x) => [1, x[0], x[1], x[0] * x[0], x[0] * x[1], x[1] * x[1]];
  const s2 = 2 * sigma * sigma;
  return (x) => [1, ...landmarks.map((z) => Math.exp(-((x[0] - z[0]) ** 2 + (x[1] - z[1]) ** 2) / s2))];
}

export const sigmoid = (z: number) => (z >= 0 ? 1 / (1 + Math.exp(-z)) : Math.exp(z) / (1 + Math.exp(z)));

// ---------------- Logistic regression ----------------
export interface LinearClassifier {
  w: number[];
  phi: (x: [number, number]) => number[];
}

/** Mean negative log-likelihood + (λ/2)‖w_{1:}‖² (bias not penalised). */
export function logisticLoss(w: number[], F: number[][], y: number[], lambda: number): number {
  let s = 0;
  for (let i = 0; i < F.length; i++) {
    const z = dotv(w, F[i]);
    // log(1 + e^{z}) − y z, computed stably
    s += (z > 0 ? z + Math.log1p(Math.exp(-z)) : Math.log1p(Math.exp(z))) - y[i] * z;
  }
  let r = 0;
  for (let j = 1; j < w.length; j++) r += w[j] * w[j];
  return s / F.length + (lambda / 2) * r;
}

export function logisticGrad(w: number[], F: number[][], y: number[], lambda: number): number[] {
  const g = new Array(w.length).fill(0);
  for (let i = 0; i < F.length; i++) {
    const e = sigmoid(dotv(w, F[i])) - y[i];
    for (let j = 0; j < w.length; j++) g[j] += (e * F[i][j]) / F.length;
  }
  for (let j = 1; j < w.length; j++) g[j] += lambda * w[j];
  return g;
}

/** Hinge loss (labels ±1) with L2 penalty: mean max(0, 1 − y wᵀφ) + (λ/2)‖w_{1:}‖². */
export function hingeLoss(w: number[], F: number[][], y: number[], lambda: number): number {
  let s = 0;
  for (let i = 0; i < F.length; i++) s += Math.max(0, 1 - (2 * y[i] - 1) * dotv(w, F[i]));
  let r = 0;
  for (let j = 1; j < w.length; j++) r += w[j] * w[j];
  return s / F.length + (lambda / 2) * r;
}

/** A subgradient of the hinge objective (0 is used at the kink). */
export function hingeSubgrad(w: number[], F: number[][], y: number[], lambda: number): number[] {
  const g = new Array(w.length).fill(0);
  for (let i = 0; i < F.length; i++) {
    const t = 2 * y[i] - 1;
    if (t * dotv(w, F[i]) < 1) for (let j = 0; j < w.length; j++) g[j] -= (t * F[i][j]) / F.length;
  }
  for (let j = 1; j < w.length; j++) g[j] += lambda * w[j];
  return g;
}

export function dotv(a: number[], b: number[]): number {
  let s = 0;
  for (let i = 0; i < a.length; i++) s += a[i] * b[i];
  return s;
}

// ---------------- Decision tree ----------------
export type Impurity = "gini" | "entropy";
export type TreeNode =
  | { leaf: true; p: number; n: number }
  | { leaf: false; feature: 0 | 1; threshold: number; gain: number; left: TreeNode; right: TreeNode; n: number; p: number };

export function impurity(p: number, kind: Impurity): number {
  if (p <= 0 || p >= 1) return 0;
  return kind === "gini" ? 2 * p * (1 - p) : -(p * Math.log2(p) + (1 - p) * Math.log2(1 - p));
}

export function fitTree(d: Dataset2D, maxDepth: number, minLeaf: number, kind: Impurity, idx = d.y.map((_, i) => i), depth = 0, featureRng?:Rng): TreeNode {
  const n = idx.length;
  const pos = idx.reduce((s, i) => s + d.y[i], 0);
  const p = n ? pos / n : 0.5;
  if (depth >= maxDepth || n < 2 * minLeaf || pos === 0 || pos === n) return { leaf: true, p, n };
  const parent = impurity(p, kind);
  let best: { f: 0 | 1; t: number; gain: number } | null = null;
  const features:(0|1)[]=featureRng?[featureRng.next()<.5?0:1]:[0,1]
  for (const f of features) {
    const sorted = [...idx].sort((a, b) => d.X[a][f] - d.X[b][f]);
    let lp = 0;
    for (let k = 0; k < n - 1; k++) {
      lp += d.y[sorted[k]];
      const nl = k + 1;
      if (nl < minLeaf || n - nl < minLeaf) continue;
      const a = d.X[sorted[k]][f];
      const b = d.X[sorted[k + 1]][f];
      if (a === b) continue;
      const gain = parent - (nl / n) * impurity(lp / nl, kind) - ((n - nl) / n) * impurity((pos - lp) / (n - nl), kind);
      if (!best || gain > best.gain + 1e-12) best = { f, t: (a + b) / 2, gain };
    }
  }
  if (!best || best.gain <= 1e-12) return { leaf: true, p, n };
  const L = idx.filter((i) => d.X[i][best!.f] <= best!.t);
  const R = idx.filter((i) => d.X[i][best!.f] > best!.t);
  return { leaf: false, feature: best.f, threshold: best.t, gain: best.gain, n, p, left: fitTree(d, maxDepth, minLeaf, kind, L, depth + 1,featureRng), right: fitTree(d, maxDepth, minLeaf, kind, R, depth + 1,featureRng) };
}

export function treeProba(t: TreeNode, x: [number, number]): number {
  let node = t;
  while (!node.leaf) node = x[node.feature] <= node.threshold ? node.left : node.right;
  return node.p;
}

export function treeDepth(t: TreeNode): number {
  return t.leaf ? 0 : 1 + Math.max(treeDepth(t.left), treeDepth(t.right));
}

export function treeLeaves(t: TreeNode): number {
  return t.leaf ? 1 : treeLeaves(t.left) + treeLeaves(t.right);
}

// ---------------- Gaussian naive Bayes ----------------
export interface GaussianNB {
  prior: [number, number];
  mean: [[number, number], [number, number]];
  var: [[number, number], [number, number]];
}

/** Each feature is modelled as an independent Gaussian within each class (the "naive" assumption). */
export function fitGaussianNB(d: Dataset2D, varSmoothing = 1e-3): GaussianNB {
  const out: GaussianNB = { prior: [0, 0], mean: [[0, 0], [0, 0]], var: [[0, 0], [0, 0]] };
  for (const c of [0, 1] as const) {
    const pts = d.X.filter((_, i) => d.y[i] === c);
    out.prior[c] = pts.length / d.X.length;
    for (const f of [0, 1] as const) {
      const m = pts.reduce((s, p) => s + p[f], 0) / Math.max(1, pts.length);
      const v = pts.reduce((s, p) => s + (p[f] - m) ** 2, 0) / Math.max(1, pts.length);
      out.mean[c][f] = m;
      out.var[c][f] = v + varSmoothing;
    }
  }
  return out;
}

export function nbProba(m: GaussianNB, x: [number, number]): number {
  const logp = ([0, 1] as const).map((c) => {
    if (m.prior[c] === 0) return -Infinity;
    let s = Math.log(m.prior[c]);
    for (const f of [0, 1] as const) s += -0.5 * Math.log(2 * Math.PI * m.var[c][f]) - (x[f] - m.mean[c][f]) ** 2 / (2 * m.var[c][f]);
    return s;
  });
  const mx = Math.max(logp[0], logp[1]);
  const e0 = Math.exp(logp[0] - mx);
  const e1 = Math.exp(logp[1] - mx);
  return e1 / (e0 + e1);
}
