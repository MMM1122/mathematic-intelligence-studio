import { fitTree, treeProba, type Dataset2D } from "./classification";
import { createRng } from "@/lib/math/random";
type Point = [number, number];
type Predictor = (x: Point) => number;
// Least-squares CART on signed residuals. Leaves predict the local mean.
function cart(X: Point[], y: number[], depth: number, idx = y.map((_, i) => i)): Predictor {
  const avg = idx.reduce((s, i) => s + y[i], 0) / idx.length;
  if (!depth) return () => avg;
  let best = 0,
    feature = 0,
    cut = 0;
  for (const j of [0, 1]) {
    const order = [...idx].sort((a, b) => X[a][j] - X[b][j]);
    let sum = 0;
    for (let k = 1; k < order.length; k++) {
      const a = X[order[k - 1]][j],
        b = X[order[k]][j];
      sum += y[order[k - 1]] - avg;
      if (a === b) continue;
      const gain = sum * sum * (1 / k + 1 / (idx.length - k));
      if (gain > best) {
        best = gain;
        feature = j;
        cut = (a + b) / 2;
      }
    }
  }
  if (best < 1e-12) return () => avg;
  const left = cart(
      X,
      y,
      depth - 1,
      idx.filter((i) => X[i][feature] <= cut),
    ),
    right = cart(
      X,
      y,
      depth - 1,
      idx.filter((i) => X[i][feature] > cut),
    );
  return (x) => (x[feature] <= cut ? left(x) : right(x));
}
export function stump(X: Point[], Y: number[], weights: number[]) {
  let error = Infinity,
    predict: Predictor = () => 1;
  for (const j of [0, 1])
    for (const t of [-Infinity, ...X.map((x) => x[j])])
      for (const s of [-1, 1]) {
        const h = (x: Point) => (x[j] <= t ? s : -s);
        const e = X.reduce((a, x, i) => a + (h(x) !== Y[i] ? weights[i] : 0), 0);
        if (e < error) {
          error = e;
          predict = h;
        }
      }
  return { error, predict };
}
export function ensemble(d: Dataset2D, kind: number, count: number, depth: number, eta: number, seed: number) {
  const { X, y } = d,
    Y = y.map((v) => 2 * v - 1),
    rng = createRng(seed + 31),
    features = createRng(seed + 46);
  const models: Predictor[] = [],
    rounds: { counts: number[]; weights: number[]; residual: number[]; error: number }[] = [];
  const score = (x: Point) => models.reduce((a, h) => a + h(x), 0);
  let weights = y.map(() => 1 / y.length),
    stop = "";
  for (let k = 0; k < (kind === 0 ? 1 : count); k++) {
    const residual = X.map((x, i) => Y[i] - score(x)),
      counts = y.map(() => 0);
    if (kind <= 2) {
      const sample = y.map((_, i) => (kind ? rng.int(y.length) : i));
      sample.forEach((i) => counts[i]++);
      const tree = fitTree(d, depth, 1, "gini", sample, 0, kind === 2 ? features : undefined);
      models.push((x) => (treeProba(tree, x) >= 0.5 ? 1 : -1));
    } else if (kind === 3) {
      const { error, predict } = stump(X, Y, weights);
      if (error >= 0.5 - 1e-12) {
        stop = "weak";
        break;
      }
      if (error <= 1e-15) {
        models.splice(0, models.length, predict);
        stop = "perfect";
      } else {
        const a = eta * 0.5 * Math.log((1 - error) / error);
        models.push((x) => a * predict(x));
        const next = weights.map((v, i) => v * Math.exp(-Y[i] * a * predict(X[i]))),
          sum = next.reduce((a, b) => a + b, 0);
        weights = next.map((w) => w / sum);
      }
    } else {
      const h = cart(X, residual, depth);
      models.push((x) => eta * h(x));
    }
    rounds.push({ counts, weights, residual, error: X.filter((x, i) => Number(score(x) >= 0) !== y[i]).length / y.length });
    if (stop) break;
  }
  const oob = X.map((x, i) => (kind === 1 || kind === 2 ? models.filter((_, k) => rounds[k].counts[i] === 0).map((h) => h(x)) : []));
  const covered = oob.filter((v) => v.length).length;
  const oobError = covered
    ? oob.filter((v, i) => v.length && Number(v.reduce((a, b) => a + b, 0) >= 0) !== y[i]).length / covered
    : null;
  return { rounds, score, stop, models, oob, oobError, covered };
}
