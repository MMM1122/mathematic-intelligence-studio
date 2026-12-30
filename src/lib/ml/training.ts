import { forward, initNet, sgdStep, batchGrad, type Net } from "./neural-net";
import { softmax } from "./scores";
import { makeDataset } from "./classification";
import { createRng } from "@/lib/math/random";

type Data = { X: number[][]; y: number[] };
function data(seed: number, n: number, classes: number): Data {
  const rng = createRng(seed);
  if (classes === 2) return makeDataset("moons", n, 0.18, rng);
  const y = Array.from({ length: n }, (_, i) => i % 3);
  return { y, X: y.map((c) => [rng.normal(c - 1, 0.6), rng.normal(c === 1 ? 1 : -0.6, 0.7)]) };
}
function batch(net: Net, d: Data) {
  if (net.sizes[2] === 1) return batchGrad(net, d.X, d.y);
  const dW = net.layers.map((l) => l.W.map((r) => r.map(() => 0))),
    db = net.layers.map((l) => l.b.map(() => 0));
  let loss = 0;
  d.X.forEach((x, i) => {
    const tr = forward(net, x),
      z = tr.z[2],
      a = tr.a[1],
      m = Math.max(...z),
      n = d.X.length;
    loss += (m - z[d.y[i]] + Math.log(z.reduce((s, v) => s + Math.exp(v - m), 0))) / n;
    const delta = softmax(z).map((v, j) => (v - Number(j === d.y[i])) / n);
    const hidden = a.map((v, j) => (1 - v * v) * delta.reduce((s, e, k) => s + e * net.layers[1].W[k][j], 0));
    [hidden, delta].forEach((row, l) =>
      row.forEach((e, j) => {
        db[l][j] += e;
        tr.a[l].forEach((v, k) => (dW[l][j][k] += v * e));
      }),
    );
  });
  return { dW, db, loss, layerGradNorm: dW.map((w) => Math.hypot(...w.flat())) };
}
export function trainPair(
  seed: number,
  classes: number,
  size: number,
  rate: number,
  decay: boolean,
  symmetric: boolean,
  early: boolean,
  epochs: number,
) {
  const train = data(seed, 48, classes),
    val = data(seed + 1, 24, classes);
  const initial = initNet([2, 6, classes === 2 ? 1 : 3], "tanh", createRng(seed + 2));
  if (symmetric) initial.layers.forEach((l) => l.W.forEach((row) => row.fill(0.1)));
  function run(batchSize: number) {
    let net = initial,
      best = net,
      updates = 0,
      bestEpoch = 0;
    const rng = createRng(seed + 3),
      ids = train.y.map((_, i) => i);
    const evaluate = () => {
      const g = batch(net, train);
      return { train: g.loss, val: batch(net, val).loss, updates, norms: g.layerGradNorm };
    };
    const history = [evaluate()];
    for (let t = 0; t < epochs; t++) {
      for (let i = ids.length - 1; i > 0; i--) {
        const j = rng.int(i + 1);
        [ids[i], ids[j]] = [ids[j], ids[i]];
      }
      for (let a = 0; a < ids.length; a += batchSize) {
        const idx = ids.slice(a, a + batchSize);
        const g = batch(net, { X: idx.map((i) => train.X[i]), y: idx.map((i) => train.y[i]) });
        net = sgdStep(net, g, decay ? rate / Math.sqrt(1 + t) : rate);
        updates++;
      }
      const e = evaluate();
      if (!Number.isFinite(e.val + e.train)) throw RangeError("Divergence / 发散");
      history.push(e);
      if (e.val < history[bestEpoch].val) {
        best = net;
        bestEpoch = t + 1;
      }
      if (early && t + 1 - bestEpoch >= 4) break;
    }
    if (early) net = best;
    return { history, bestEpoch, net, final: evaluate() };
  }
  return [run(48), run(size)];
}
export function noiseComparison(seed: number) {
  const rng = createRng(seed);
  let w = 2,
    u = 2;
  return Array.from({ length: 40 }, () => {
    const target = rng.next() < 0.5 ? -1 : 1;
    w -= 0.3 * (w - target);
    u -= 0.3 * u;
    return [w, u];
  });
}
