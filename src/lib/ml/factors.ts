import { svd } from "@/lib/linear-algebra/decompositions";
import { matmul, transpose, zeros, dot } from "@/lib/linear-algebra/matrix";
import { createRng } from "@/lib/math/random";
import { pca, project, reconstruct, topComponents, reconstructionError } from "@/lib/statistics/pca";
import { softThreshold } from "./regularization";
import { mean } from "@/lib/statistics/descriptive";
export function lowRank(X: number[][], k: number, kind: number, seed: number, lambda = 0.15) {
  const rng = createRng(seed),
    d = X[0].length,
    n = X.length,
    fit = pca(X);
  const u = topComponents(fit, k);
  let H = project(fit.centered, u),
    B = transpose(u);
  if (kind === 0) {
    const recon = reconstruct(H, u, fit.mean);
    return { B, H, recon, error: reconstructionError(X, recon) };
  }
  // 1 = sparse coding, 2 = NMF, 3 = robust uncentred factorization.
  B = Array.from({ length: d }, () => Array.from({ length: k }, () => rng.next() / Math.sqrt(d)));
  H = zeros(n, k);
  for (let it = 0; it < 180; it++) {
    const diff = () => matmul(H, transpose(B)).map((r, i) => r.map((v, j) => (kind === 3 ? Math.tanh(v - X[i][j]) : v - X[i][j])));
    const g = matmul(diff(), B);
    H = H.map((r, i) =>
      r.map((v, j) => {
        const a = v - g[i][j] / k;
        return kind === 2 ? Math.max(a, 0) : kind === 1 ? softThreshold(a, lambda / k) : a;
      }),
    );
    const h = matmul(transpose(diff()), H),
      rate = 1 / (1 + H.flat().reduce((s, x) => s + x * x, 0));
    B = B.map((r, i) => r.map((v, j) => (kind === 2 ? Math.max(0, v - rate * h[i][j]) : v - rate * h[i][j])));
    const norms = transpose(B).map((c) => Math.max(1, Math.hypot(...c)));
    B = B.map((r) => r.map((v, j) => v / norms[j]));
  }
  const recon = matmul(H, transpose(B));
  return { B, H, recon, error: reconstructionError(X, recon) };
}
export function comparePCA(X: number[][], k: number, seed: number) {
  const fit = pca(X),
    { S, V } = svd(fit.centered),
    u = transpose(V).slice(0, k);
  const recon = reconstruct(project(fit.centered, u), u, fit.mean);
  const robust = lowRank(fit.centered, k, 3, seed);
  const smooth = (R: number[][]) =>
    R.reduce((s, row, i) => s + row.reduce((a, x, j) => a + Math.log(Math.cosh(x - fit.centered[i][j])), 0), 0);
  return {
    recon,
    error: reconstructionError(X, recon),
    ratio: fit.explainedVarianceRatio.slice(0, k).reduce((a, b) => a + b, 0),
    S,
    robust,
    loss: smooth(recon.map((r) => r.map((x, j) => x - fit.mean[j]))),
    robustLoss: smooth(robust.recon),
    center: fit.mean,
  };
}
export const ratings = [
  [5, 4, 0, 1],
  [4, 5, 1, 0],
  [1, 0, 5, 4],
  [0, 1, 4, 5],
  [4, 3, 2, 1],
];
/** Sample once per position even for overridden cells so an edit never shifts other roles. */
export function ratingMask(roles: number[][], missing: number, seed: number) {
  const rng = createRng(seed + 8);
  return roles.map((row, i) =>
    row.map((m, j) => {
      const sampled = rng.next() < missing ? 0 : i === j ? 2 : 1;
      return m === 0 || m === 1 || m === 2 ? m : sampled;
    }),
  );
}
export function recommend(R: number[][], mask: number[][], rank: number, lambda: number, seed: number, steps = 80) {
  const rng = createRng(seed),
    init = () => Array.from({ length: rank }, () => rng.normal(0, 0.3)),
    U = R.map(init),
    V = R[0].map(init);
  const pairs = (role: number) => mask.flatMap((row, i) => row.flatMap((m, j) => (m === role ? [[i, j]] : [])));
  const train = pairs(1),
    test = pairs(2);
  const cold = (i: number, j: number) => !train.some(([a]) => a === i) || !train.some(([, b]) => b === j);
  const valid = test.filter(([i, j]) => !cold(i, j));
  const avg = mean(train.map(([i, j]) => R[i][j]));
  const first: number[][] = [];
  for (let t = 0; t < steps; t++)
    for (const [i, j] of train) {
      const u = U[i],
        v = V[j],
        r = dot(u, v) - R[i][j];
      // Each pass pays the L2 term once per vector, distributed over its observed entries.
      const du = train.filter(([a]) => a === i).length,
        dv = train.filter(([, b]) => b === j).length;
      U[i] = u.map((x, k) => x - 0.035 * (r * v[k] + (lambda * x) / du));
      V[j] = v.map((x, k) => x - 0.035 * (r * u[k] + (lambda * x) / dv));
      if (!first.length) first.push(u, v, U[i], V[j]);
    }
  const prediction = matmul(U, transpose(V));
  const rmse = (pred: (i: number, j: number) => number) =>
    valid.length ? Math.sqrt(mean(valid.map(([i, j]) => (pred(i, j) - R[i][j]) ** 2))) : null;
  return {
    prediction,
    first,
    pair: train[0],
    cold,
    rmse: rmse((i, j) => prediction[i][j]),
    baseline: rmse(() => avg),
    used: valid.length,
    skipped: test.length - valid.length,
  };
}
