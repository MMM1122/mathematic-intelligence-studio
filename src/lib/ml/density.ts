import { createRng } from "@/lib/math/random";
import { makeDataset } from "./classification";
import { kmeans, type P2 } from "./clustering";
import { mean, variance } from "@/lib/statistics/descriptive";
export const distance = (x: number[], y: number[]) => Math.hypot(...x.map((v, j) => v - y[j]));
export function densityData(seed: number, kind: number): P2[] {
  const rng = createRng(seed);
  if (kind === 0) return makeDataset("moons", 60, 0, rng).X;
  if (kind === 3) return Array.from({ length: 8 }, () => [0, 0]);
  if (kind === 4)
    return [
      [0, 0],
      [0, 0],
      [0, 0],
      [0, 0],
      [1, 1],
      [2, 1],
    ];
  const X: P2[] = Array.from({ length: 50 }, (_, i) => {
    const small = i >= (kind === 1 ? 25 : 46),
      s = small && kind === 1 ? 0.48 : 0.16;
    return [rng.normal(small ? 1.5 : -1, s), rng.normal(small ? 0.6 : 0, s)];
  });
  if (kind === 2) X.push([0.25, -1.9]);
  return X;
}
export function dbscan(X: P2[], eps: number, minPts: number) {
  const neighbours = X.map((x) => X.flatMap((y, j) => (distance(x, y) <= eps ? [j] : [])));
  const core = neighbours.map((N) => N.length >= minPts),
    labels = X.map(() => -1),
    steps: number[][] = [];
  let k = 0;
  for (let i = 0; i < X.length; i++) {
    if (!core[i] || labels[i] >= 0) continue;
    const queue = [i];
    labels[i] = k;
    for (const j of queue) {
      for (const n of neighbours[j])
        if (labels[n] === -1) {
          labels[n] = k;
          if (core[n]) queue.push(n);
        }
      steps.push(labels.slice());
    }
    k++;
  }
  return { neighbours, labels, core, steps, count: k };
}
function median(v: number[]) {
  const x = [...v].sort((a, b) => a - b);
  return (x[Math.floor((x.length - 1) / 2)] + x[Math.floor(x.length / 2)]) / 2;
}
export function outliers(X: P2[], k: number, seed: number) {
  const x = X.map((p) => p[0]),
    mu = mean(x),
    sd = Math.sqrt(variance(x, 0)),
    m = median(x),
    mad = median(x.map((v) => Math.abs(v - m)));
  const C = kmeans(X, 2, "random-points", createRng(seed)).C;
  return X.map(([v], i) => [
    sd ? Math.abs(v - mu) / sd : null,
    mad ? (0.67448975 * Math.abs(v - m)) / mad : null,
    X.filter((_, j) => j !== i)
      .map((y) => distance(X[i], y))
      .sort((a, b) => a - b)[k - 1] ?? null,
    Math.min(...C.map((c) => distance(X[i], c))),
  ]);
}
