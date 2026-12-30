import { createRng } from "@/lib/math/random";
import { mean, variance } from "@/lib/statistics/descriptive";
import { fitOLS, fitLasso, fitRidge, mseLinear } from "./regularization";
import { softmax } from "./scores";
export const corpus = ["sun leaf", "leaf rain", "sun", "moon star", "star", "moon"];
export function bernoulli(docs: string[], y: number[], query: string, a: number) {
  const words = (s: string) => s.toLowerCase().split(/\s+/).filter(Boolean);
  const vocab = [...new Set(docs.flatMap(words))],
    encode = (s: string) => vocab.map((w) => Number(words(s).includes(w)));
  const X = docs.map(encode),
    x = encode(query);
  const classes = [0, 1].map((c) => {
    const D = X.filter((_, i) => y[i] === c),
      n = D.length;
    if (!n) throw RangeError("Missing class / 类别缺失");
    const theta = x.map((_, j) => (D.reduce((s, r) => s + r[j], 0) + a) / (n + 2 * a));
    const terms = x.map((b, j) => (b ? Math.log(theta[j]) : Math.log1p(-theta[j])));
    const prior = n / docs.length;
    return { prior, theta, terms, log: Math.log(prior) + terms.reduce((a, b) => a + b, 0) };
  });
  const z = classes.map((c) => c.log);
  return { X, x, vocab, classes, posterior: z.every((v) => v === -Infinity) ? null : softmax(z) };
}
export function mapCost(y: number[], w: number, noise: number, prior: number, s: number, t: number) {
  const nll = y.reduce(
    (a, x) => a + (noise ? Math.abs(x - w) / s + Math.log(2 * s) : 0.5 * ((x - w) / s) ** 2 + Math.log(s * Math.sqrt(2 * Math.PI))),
    0,
  );
  const penalty = !prior
    ? 0
    : prior === 1
      ? 0.5 * (w / t) ** 2 + Math.log(t * Math.sqrt(2 * Math.PI))
      : Math.abs(w) / t + Math.log(2 * t);
  return { nll, penalty, total: nll + penalty, lambda: prior ? (noise ? s : s * s) / (prior === 1 ? t * t : t) : 0 };
}
export function selection(seed: number, size: number, lambda: number) {
  const rng = createRng(seed);
  const X = Array.from({ length: 36 }, () => {
    const x = rng.normal();
    return [x, x + 0.15 * rng.normal(), rng.normal(), rng.normal(), rng.normal(), rng.normal()];
  });
  const y = X.map((r) => r[0] + 0.55 * r[5] + rng.normal(0, 1.1));
  const ids = y.map((_, i) => i),
    cols = X[0].map((_, j) => j);
  const subsets = Array.from({ length: 63 }, (_, i) => cols.filter((j) => (i + 1) & (1 << j))).filter((a) => a.length === size);
  function fit(train: number[], features: number[], valid = train, method = 0) {
    const rows = (idx: number[]) => idx.map((i) => features.map((j) => X[i][j])),
      labels = (idx: number[]) => idx.map((i) => y[i]);
    const model = [fitOLS, fitLasso, fitRidge][method](rows(train), labels(train), lambda);
    const mse = mseLinear(model, rows(valid), labels(valid)),
      n = train.length,
      k = features.length + 2;
    const dev = n * (Math.log(2 * Math.PI * mse) + 1);
    return { features, mse, w: model.w, aic: dev + 2 * k, bic: dev + k * Math.log(n) };
  }
  function choose(train: number[], forward: boolean) {
    const best = (sets: number[][]) => sets.map((s) => fit(train, s)).sort((a, b) => a.mse - b.mse)[0].features;
    if (!forward) return best(subsets);
    let chosen: number[] = [];
    while (chosen.length < size) chosen = best(cols.filter((j) => !chosen.includes(j)).map((j) => [...chosen, j]));
    return chosen;
  }
  return [0, 1, 2, 3].map((method) => {
    const select = (idx: number[]) => (method < 2 ? choose(idx, method === 1) : cols);
    const all = select(ids),
      algo = Math.max(0, method - 1);
    const cv = [0, 1, 2].map((k) => {
      const tr = ids.filter((i) => i % 3 !== k),
        v = ids.filter((i) => i % 3 === k);
      return [fit(tr, select(tr), v, algo).mse, fit(tr, all, v, algo).mse];
    });
    return { ...fit(ids, all, ids, algo), cv: mean(cv.map((r) => r[0])), leak: mean(cv.map((r) => r[1])) };
  });
}
export type Row = [number | null, number, string, string];
export const sample: Row[] = [
  [1, 4, "A", "sun"],
  [2, 2, "B", "rain"],
  [3, 6, "A", "sun"],
  [4, 5, "B", "rain sun"],
  [7, 8, "A", "sun"],
  [8, 9, "B", "rain"],
  [2, 3, "C", "snow"],
  [null, 7, "B", "sun"],
];
export function describe(rows: Row[]) {
  const xs = rows.flatMap((r) => (r[0] === null ? [] : [r[0]])).sort((a, b) => a - b);
  if (!xs.length) return null;
  function quantile(p: number) {
    const u = (xs.length - 1) * p,
      k = Math.floor(u);
    return xs[k] + (xs[Math.ceil(u)] - xs[k]) * (u - k);
  }
  const q = [0, 0.25, 0.5, 0.75, 1].map(quantile);
  return { xs, q, mean: mean(xs), sd: Math.sqrt(variance(xs, 0)), iqr: q[3] - q[1] };
}
export function transform(rows: Row[], flags: number[]) {
  const train = rows.slice(0, 6),
    s = describe(train);
  if (!s || (flags[0] && !s.sd)) return null;
  const categories = [...new Set(train.map((r) => r[2]))],
    vocab = [...new Set(train.flatMap((r) => r[3].split(" ")).filter(Boolean))];
  const X = rows.map(([x, y, c, text]) => {
    const input = x ?? (flags[1] ? s.mean : null),
      v = input === null ? null : flags[0] ? (input - s.mean) / s.sd : input;
    return [
      v,
      y,
      ...(flags[2] ? categories.map((z) => +(c === z)) : []),
      ...(flags[3] ? [v === null ? null : v * y] : []),
      ...(flags[4] ? vocab.map((w) => +text.split(" ").includes(w)) : []),
    ];
  });
  return { X, categories, vocab, s };
}
