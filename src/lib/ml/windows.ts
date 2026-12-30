import { zeros, dot } from "@/lib/linear-algebra/matrix";
import { createRng } from "@/lib/math/random";
import { softmax } from "./scores";
type M = number[][];
export const initialKernel = [
  [-1, 0, 1],
  [-1, 0, 1],
  [-1, 0, 1],
];
export const image = Array.from({ length: 5 }, () => [0, 1, 1, 0, 0]);
export function window2d(X: M, K: M, pad: number, stride: number, flip: boolean, activation: number, pool: number) {
  const n = Math.floor((X.length + 2 * pad - K.length) / stride) + 1;
  if (n < 1 || stride < 1) throw RangeError("Window / 窗口");
  const at = (a: number, b: number, i: number, j: number) =>
    X[a * stride - pad + (flip ? 2 - i : i)]?.[b * stride - pad + (flip ? 2 - j : j)] ?? 0;
  const terms = (a: number, b: number) => K.map((row, i) => row.map((x, j) => x * at(a, b, i, j)));
  const Z = zeros(n, n).map((r, a) =>
    r.map((_, b) =>
      terms(a, b)
        .flat()
        .reduce((a, b) => a + b, 0),
    ),
  );
  const A = Z.map((r) => r.map((v) => (activation === 0 ? v : activation === 1 ? Math.max(0, v) : Math.tanh(v))));
  const size = pool ? 2 : 1,
    m = Math.floor(n / size);
  const blocks = zeros(m, m).map((r, i) =>
    r.map((_, j) => Array.from({ length: size * size }, (_, k) => [size * i + Math.floor(k / size), size * j + (k % size)])),
  );
  const P = blocks.map((row) =>
    row.map((ids) => {
      const v = ids.map(([a, b]) => A[a][b]);
      return pool === 2 ? Math.max(...v) : v.reduce((s, x) => s + x, 0) / v.length;
    }),
  );
  function backward(delta: number[]) {
    const grad = zeros(3, 3);
    blocks.forEach((row, i) =>
      row.forEach((ids, j) => {
        const cells = pool === 2 ? [ids.find(([a, b]) => A[a][b] === P[i][j])!] : ids;
        for (const [a, b] of cells) {
          const dz =
            (delta[i * m + j] / cells.length) * (activation === 0 ? 1 : activation === 1 ? Number(Z[a][b] > 0) : 1 - A[a][b] ** 2);
          grad.forEach((r, u) => r.forEach((_, v) => (r[v] += dz * at(a, b, u, v))));
        }
      }),
    );
    return grad;
  }
  return { Z, A, P, terms, backward };
}
export function patterns(seed: number) {
  const rng = createRng(seed);
  return Array.from({ length: 18 }, (_, i) => {
    const y = i % 3,
      k = 1 + rng.int(3);
    const X = zeros(5, 5).map((r, a) =>
      r.map((_, b) => Number(y === 0 ? a === k : y === 1 ? b === k : a === b) + rng.normal(0, 0.08)),
    );
    return { X, y };
  });
}
export type WindowOptions = [number, number, boolean, number, number];
export function cnnSample(X: M, y: number, K: M, W: M, opts: WindowOptions) {
  const conv = window2d(X, K, ...opts),
    h = conv.P.flat(),
    z = W.map((w) => dot(w, h)),
    P = softmax(z);
  const dz = P.map((x, j) => x - Number(j === y)),
    m = Math.max(...z);
  const loss = m - z[y] + Math.log(z.reduce((a, x) => a + Math.exp(x - m), 0));
  const dW = dz.map((g) => h.map((x) => x * g)),
    dK = conv.backward(h.map((_, i) => W.reduce((s, w, j) => s + w[i] * dz[j], 0)));
  return { P, loss, dW, dK, conv };
}
export function cnnFit(K0: M, opts: WindowOptions, seed: number, steps: number) {
  const train = patterns(seed),
    rng = createRng(seed + 5),
    n = window2d(image, K0, ...opts).P.flat().length;
  let K = K0,
    W = zeros(3, n).map((r) => r.map(() => rng.normal(0, 0.2)));
  const step = (a: M, g: M) => a.map((r, i) => r.map((v, j) => v - 0.04 * g[i][j]));
  for (let i = 0; i < steps; i++) {
    const { X, y } = train[i % train.length],
      g = cnnSample(X, y, K, W, opts);
    W = step(W, g.dW);
    K = step(K, g.dK);
  }
  const { X, y } = train[steps % train.length];
  const r = cnnSample(X, y, K, W, opts);
  return { ...r, K, W, next: step(K, r.dK), X, y };
}
