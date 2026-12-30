import { sigmoid, dotv } from "./classification";
import { matmul, transpose, zeros } from "@/lib/linear-algebra/matrix";
export function softmax(z: number[]) {
  const max = Math.max(...z),
    e = z.map((x) => Math.exp(x - max)),
    s = e.reduce((a, b) => a + b, 0);
  return e.map((v) => v / s);
}
export function multi(X: number[][], y: number[], W: number[][], b: number[], ovr = false) {
  const Z = matmul(X, W).map((r) => r.map((x, k) => x + b[k]));
  const Y = y.map((v) => b.map((_, j) => Number(v === j))),
    P = Z.map((z) => (ovr ? z.map(sigmoid) : softmax(z)));
  const n = X.length,
    R = P.map((r, i) => r.map((p, j) => (p - Y[i][j]) / n)),
    db = transpose(R).map((r) => r.reduce((a, v) => a + v, 0));
  const loss =
    Z.reduce((s, z, i) => {
      if (ovr) return s + z.reduce((a, v, j) => a + Math.max(v, 0) + Math.log1p(Math.exp(-Math.abs(v))) - v * Y[i][j], 0);
      const m = Math.max(...z);
      return s + (m - z[y[i]]) + Math.log(z.reduce((a, x) => a + Math.exp(x - m), 0));
    }, 0) / n;
  const confusion = zeros(b.length, b.length);
  Z.forEach((z, i) => confusion[y[i]][z.indexOf(Math.max(...z))]++);
  return { Z, P, Y, R, loss, dW: matmul(transpose(X), R), db, confusion };
}
export function multiFit(X: number[][], y: number[], ovr: boolean, steps: number) {
  let W = zeros(2, 3),
    b = [0, 0, 0];
  for (let i = 0; i < steps; i++) {
    const { dW, db } = multi(X, y, W, b, ovr);
    W = W.map((r, j) => r.map((x, k) => x - 0.3 * dW[j][k]));
    b = b.map((v, k) => v - 0.3 * db[k]);
  }
  return { ...multi(X, y, W, b, ovr), W, b };
}
export function perceptron(X: number[][], y: number[], steps: number) {
  let w = [0, 0, 0],
    next = 0;
  const history: number[][] = [w];
  for (let i = 0; i <= steps; i++) {
    next = X.findIndex((x, k) => y[k] * dotv(w, [1, ...x]) <= 0);
    if (next === -1 || i === steps) break;
    w = w.map((v, k) => v + y[next] * [1, ...X[next]][k]);
    history.push(w);
  }
  return { w, next, history };
}
export function gram(X: number[][], T: number[][], kind: number, sigma: number, degree = 2) {
  if (kind === 2 && !(sigma > 0)) throw RangeError("σ > 0");
  if (!Number.isInteger(degree) || degree < 1) throw RangeError("degree");
  return X.map((x) =>
    T.map((z) =>
      kind === 2
        ? Math.exp(-x.reduce((a, v, j) => a + (v - z[j]) ** 2, 0) / (2 * sigma * sigma))
        : kind === 1
          ? dotv(x, z) ** degree
          : dotv(x, z),
    ),
  );
}
export function kernelLoss(K: number[][], y: number[], alpha: number[], b: number, lambda: number) {
  const z = K.map((r) => dotv(r, alpha)),
    n = y.length;
  const residual = z.map((v, i) => (sigmoid(v + b) - y[i]) / n);
  const loss =
    z.reduce((a, v, i) => a + (Math.max(0, v + b) + Math.log1p(Math.exp(-Math.abs(v + b))) - (v + b) * y[i]) / n, 0) +
    (lambda * dotv(z, alpha)) / 2;
  return { loss, grad: K.map((r, i) => dotv(r, residual) + lambda * z[i]), db: residual.reduce((a, b) => a + b, 0) };
}
export function kernelFit(X: number[][], y: number[], kind: number, sigma: number, degree: number, lambda: number) {
  const K = gram(X, X, kind, sigma, degree);
  let alpha = y.map(() => 0),
    b = 0;
  // Upper bound on the Hessian norm using the maximum absolute row sum.
  const bound = Math.max(...K.map((r) => r.reduce((a, x) => a + Math.abs(x), 0))),
    eta = 1 / ((bound ** 2 + X.length) / (4 * X.length) + lambda * bound);
  for (let step = 0; step < 160; step++) {
    const { grad, db } = kernelLoss(K, y, alpha, b, lambda);
    alpha = alpha.map((a, i) => a - eta * grad[i]);
    b -= eta * db;
  }
  const predict = (x: number[]) => Number(dotv(gram([x], X, kind, sigma, degree)[0], alpha) + b >= 0);
  const error = (T: number[][], Y: number[]) => T.filter((x, i) => predict(x) !== Y[i]).length / Y.length;
  return { K, alpha, b, predict, error };
}
