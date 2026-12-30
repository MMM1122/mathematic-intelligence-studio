import { distance } from "./density";
import { createRng } from "@/lib/math/random";
import { mean } from "@/lib/statistics/descriptive";
import { pca, project, topComponents } from "@/lib/statistics/pca";
import { eigSymmetric } from "@/lib/linear-algebra/decompositions";
import { zeros } from "@/lib/linear-algebra/matrix";
type M = number[][];
export const distances = (X: M) => X.map((x) => X.map((y) => distance(x, y)));
function nearest(D: M, k: number) {
  return D.map((row, i) =>
    row
      .map((_, j) => j)
      .filter((j) => j !== i)
      .sort((a, b) => row[a] - row[b])
      .slice(0, k),
  );
}
export function paths(D: M, k: number) {
  const N = nearest(D, k);
  const G = D.map((r, i) => r.map((d, j) => (i === j || N[i].includes(j) || N[j].includes(i) ? d : Infinity)));
  const A = G.map((r) => [...r]);
  for (let m = 0; m < D.length; m++)
    for (let i = 0; i < D.length; i++) for (let j = 0; j < D.length; j++) G[i][j] = Math.min(G[i][j], G[i][m] + G[m][j]);
  return { G, A };
}
export function stress(D: M, Z: M) {
  const E = distances(Z);
  return D.reduce((s, r, i) => s + r.slice(0, i).reduce((a, d, j) => a + (d - E[i][j]) ** 2, 0), 0);
}
function classical(D: M) {
  const d2 = D.map((r) => r.map((d) => d * d)),
    m = d2.map(mean),
    a = mean(m);
  const { values, vectors } = eigSymmetric(d2.map((r, i) => r.map((v, j) => -0.5 * (v - m[i] - m[j] + a))));
  return vectors.map((r) => r.slice(0, 2).map((v, j) => v * Math.sqrt(Math.max(0, values[j]))));
}
export function metric(D: M, steps: number) {
  let Z = classical(D);
  for (let t = 0; t < steps; t++) {
    const E = distances(Z);
    Z = Z.map((z, i) => z.map((_, k) => D[i].reduce((s, d, j) => s + (E[i][j] ? (d * (z[k] - Z[j][k])) / E[i][j] : 0), 0) / Z.length));
  }
  return Z;
}
export function tsne(D: M, perplexity: number, seed: number, steps: number) {
  const n = D.length,
    rng = createRng(seed);
  if (perplexity <= 1 || perplexity >= n) throw RangeError("perplexity");
  const P0 = D.map((row, i) => {
    let lo = -20,
      hi = 20,
      p: number[] = [];
    const min = Math.min(...row.filter((_, j) => i !== j));
    for (let b = 0; b < 48; b++) {
      const mid = (lo + hi) / 2,
        w = row.map((d, j) => (i === j ? 0 : Math.exp(-Math.exp(mid) * (d * d - min * min)))),
        s = w.reduce((a, b) => a + b, 0);
      p = w.map((x) => x / s);
      const H = p.reduce((a, x) => (x ? a - x * Math.log(x) : a), 0);
      if (H > Math.log(perplexity)) lo = mid;
      else hi = mid;
    }
    return p;
  });
  const P = P0.map((r, i) => r.map((v, j) => (v + P0[j][i]) / (2 * n)));
  let Z = D.map(() => [rng.normal(0, 0.001), rng.normal(0, 0.001)]),
    velocity = zeros(n, 2);
  for (let t = 0; ; t++) {
    const T = distances(Z).map((r, i) => r.map((v, j) => (i === j ? 0 : 1 / (1 + v * v)))),
      s = T.flat().reduce((a, b) => a + b, 0);
    const Q = T.map((r) => r.map((x) => x / s));
    if (t === steps) return { Z, kl: P.reduce((a, r, i) => a + r.reduce((b, p, j) => (p ? b + p * Math.log(p / Q[i][j]) : b), 0), 0) };
    velocity = velocity.map((r, i) =>
      r.map((v, k) => 0.7 * v - 12 * P[i].reduce((g, p, j) => g + 4 * (p - Q[i][j]) * T[i][j] * (Z[i][k] - Z[j][k]), 0)),
    );
    Z = Z.map((r, i) => r.map((v, k) => v + velocity[i][k]));
  }
}
export function manifold(p: Record<string, number>) {
  const rng = createRng(p.seed);
  const X = Array.from({ length: 36 }, (_, i) => {
    const t = 1 + i * 0.23;
    return p.data
      ? [rng.normal((i % 3) * 4, 0.5), rng.normal(i % 3 === 1 ? 3 : 0, 0.4), rng.normal()]
      : [t * Math.cos(t), rng.uniform(-1, 1), t * Math.sin(t)];
  });
  const D = distances(X),
    { A, G } = paths(D, p.k),
    fit = pca(X),
    N = nearest(D, p.k);
  const t = tsne(D, p.perp, p.seed, p.steps);
  const embeddings = [
    project(fit.centered, topComponents(fit, 2)),
    metric(D, p.steps),
    G.flat().every(Number.isFinite) ? classical(G) : null,
    t.Z,
  ];
  return {
    X,
    D,
    A,
    G,
    N,
    kl: t.kl,
    results: embeddings.map((Z, i) => {
      if (!Z) return null;
      const E = distances(Z),
        neighbours = nearest(E, p.k);
      return {
        Z,
        E,
        neighbours,
        stress: i === 1 ? stress(D, Z) : null,
        retained: mean(N.map((r, i) => r.filter((j) => neighbours[i].includes(j)).length / p.k)),
      };
    }),
  };
}
