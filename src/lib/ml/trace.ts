import { logisticGrad, logisticLoss, sigmoid, dotv } from "./classification";
import { pca, project, topComponents, reconstruct } from "@/lib/statistics/pca";
import { createRng } from "@/lib/math/random";
export function logisticTrace(F: number[][], y: number[], w: number[], lambda: number, eta: number, j: number, h = 1e-5) {
  const grad = logisticGrad(w, F, y, lambda),
    loss = (offset: number) =>
      logisticLoss(
        w.map((x, k) => (k === j ? x + offset : x)),
        F,
        y,
        lambda,
      );
  const rows = F.map((f, i) => {
    const z = dotv(f, w),
      p = sigmoid(z),
      r = p - y[i];
    return { z, p, r, g: (r * f[j]) / F.length };
  });
  const Hjj = rows.reduce((s, { p }, i) => s + (p * (1 - p) * F[i][j] ** 2) / F.length, j ? lambda : 0);
  return { grad, rows, loss: loss(0), next: w.map((x, k) => x - eta * grad[k]), central: (loss(h) - loss(-h)) / (2 * h), Hjj };
}
export function quiet(amplitude: number, axis: number, noise: number, seed: number) {
  const rng = createRng(seed);
  const X = [
    [-10, -amplitude],
    [-10, amplitude],
    [10, -amplitude],
    [10, amplitude],
  ].map((x) => x.map((a) => a + noise * rng.normal()));
  const fit = pca(X),
    u = topComponents(fit, 1),
    Z = project(fit.centered, u),
    R = reconstruct(Z, u, fit.mean);
  const labels = X.map((x) => Number(x[axis] > 0));
  const groups = Z.map(([z]) => labels.filter((_, i) => Math.abs(Z[i][0] - z) < 1e-10));
  const best = groups.reduce((s, g) => s + Math.max(g.filter(Boolean).length, g.filter((x) => !x).length) / g.length, 0) / X.length;
  return {
    X,
    R,
    Z,
    labels,
    best,
    conflict: groups.map((g) => new Set(g).size > 1),
    ratio: fit.explainedVarianceRatio[0],
    direction: u[0],
    tie: Math.abs(fit.eigenvalues[0] - fit.eigenvalues[1]) < 1e-10,
  };
}
