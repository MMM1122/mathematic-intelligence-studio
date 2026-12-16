import type { Rng } from "@/lib/math/random";

export type P2 = [number, number];
const d2 = (a: P2, b: P2) => (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2;

/** Gaussian blobs with random centres; returns points and their generating cluster. */
export function makeBlobs(rng: Rng, n: number, k: number, spread: number): { X: P2[]; truth: number[] } {
  const centres: P2[] = Array.from({ length: k }, () => [rng.uniform(-2.4, 2.4), rng.uniform(-1.8, 1.8)]);
  const X: P2[] = [];
  const truth: number[] = [];
  for (let i = 0; i < n; i++) {
    const c = i % k;
    X.push([centres[c][0] + rng.normal(0, spread), centres[c][1] + rng.normal(0, spread)]);
    truth.push(c);
  }
  return { X, truth };
}

export type InitMethod = "random-points" | "kmeans++";

export function initCentroids(X: P2[], k: number, method: InitMethod, rng: Rng): P2[] {
  if (method === "random-points") {
    const idx = new Set<number>();
    while (idx.size < Math.min(k, X.length)) idx.add(rng.int(X.length));
    return [...idx].map((i) => [...X[i]] as P2);
  }
  // k-means++: next centre sampled with probability ∝ D(x)², D = distance to nearest chosen centre
  const C: P2[] = [[...X[rng.int(X.length)]] as P2];
  while (C.length < k) {
    const D = X.map((x) => Math.min(...C.map((c) => d2(x, c))));
    const total = D.reduce((a, b) => a + b, 0);
    if (total === 0) break;
    let r = rng.next() * total;
    let i = 0;
    for (; i < X.length - 1; i++) {
      r -= D[i];
      if (r <= 0) break;
    }
    C.push([...X[i]] as P2);
  }
  return C;
}

export function assign(X: P2[], C: P2[]): number[] {
  return X.map((x) => {
    let best = 0;
    let bd = Infinity;
    C.forEach((c, j) => {
      const d = d2(x, c);
      if (d < bd) {
        bd = d;
        best = j;
      }
    });
    return best;
  });
}

/** Centroid update. An empty cluster keeps its previous centre (reported, not hidden). */
export function update(X: P2[], z: number[], C: P2[]): { C: P2[]; empty: number[] } {
  const sum = C.map(() => [0, 0, 0]);
  X.forEach((x, i) => {
    sum[z[i]][0] += x[0];
    sum[z[i]][1] += x[1];
    sum[z[i]][2]++;
  });
  const empty: number[] = [];
  const next = C.map((c, j) => {
    if (sum[j][2] === 0) {
      empty.push(j);
      return c;
    }
    return [sum[j][0] / sum[j][2], sum[j][1] / sum[j][2]] as P2;
  });
  return { C: next, empty };
}

/** Within-cluster sum of squared distances (the k-means objective). */
export function inertia(X: P2[], z: number[], C: P2[]): number {
  return X.reduce((s, x, i) => s + d2(x, C[z[i]]), 0);
}

export function kmeans(X: P2[], k: number, method: InitMethod, rng: Rng, maxIter = 100) {
  let C = initCentroids(X, k, method, rng);
  let z = assign(X, C);
  const history = [inertia(X, z, C)];
  let iter = 0;
  for (; iter < maxIter; iter++) {
    C = update(X, z, C).C;
    const z2 = assign(X, C);
    history.push(inertia(X, z2, C));
    if (z2.every((v, i) => v === z[i])) {
      z = z2;
      break;
    }
    z = z2;
  }
  return { C, z, inertia: inertia(X, z, C), iterations: iter + 1, history };
}

// ---------- Agglomerative (hierarchical) clustering ----------
export type Linkage = "single" | "complete" | "average";

export interface Merge {
  a: number;
  b: number;
  /** Linkage distance (Euclidean) at which a and b merged. */
  height: number;
  size: number;
}

/**
 * Naive O(n³) agglomerative clustering (fine for the ≤ 150 points used here).
 * Leaves are 0..n−1; the i-th merge creates node n + i.
 */
export function agglomerative(X: P2[], linkage: Linkage): Merge[] {
  const n = X.length;
  const D: number[][] = X.map((a) => X.map((b) => Math.sqrt(d2(a, b))));
  const active = new Map<number, number[]>(); // node id -> member leaves
  for (let i = 0; i < n; i++) active.set(i, [i]);
  const merges: Merge[] = [];
  const dist = (A: number[], B: number[]) => {
    if (linkage === "single") {
      let m = Infinity;
      for (const i of A) for (const j of B) m = Math.min(m, D[i][j]);
      return m;
    }
    if (linkage === "complete") {
      let m = 0;
      for (const i of A) for (const j of B) m = Math.max(m, D[i][j]);
      return m;
    }
    let s = 0;
    for (const i of A) for (const j of B) s += D[i][j];
    return s / (A.length * B.length);
  };
  let next = n;
  while (active.size > 1) {
    const ids = [...active.keys()];
    let best = { a: -1, b: -1, d: Infinity };
    for (let x = 0; x < ids.length; x++)
      for (let y = x + 1; y < ids.length; y++) {
        const d = dist(active.get(ids[x])!, active.get(ids[y])!);
        if (d < best.d) best = { a: ids[x], b: ids[y], d };
      }
    const members = [...active.get(best.a)!, ...active.get(best.b)!];
    active.delete(best.a);
    active.delete(best.b);
    active.set(next++, members);
    merges.push({ a: best.a, b: best.b, height: best.d, size: members.length });
  }
  return merges;
}

/** Cut the dendrogram into k flat clusters (labels 0..k−1). */
export function cutTree(n: number, merges: Merge[], k: number): number[] {
  const parent = Array.from({ length: n + merges.length }, (_, i) => i);
  const find = (i: number): number => (parent[i] === i ? i : (parent[i] = find(parent[i])));
  for (let m = 0; m < Math.max(0, n - k); m++) {
    const node = n + m;
    parent[find(merges[m].a)] = node;
    parent[find(merges[m].b)] = node;
  }
  const roots = new Map<number, number>();
  return Array.from({ length: n }, (_, i) => {
    const r = find(i);
    if (!roots.has(r)) roots.set(r, roots.size);
    return roots.get(r)!;
  });
}

/** Leaf order for drawing a dendrogram without crossings. */
export function leafOrder(n: number, merges: Merge[]): number[] {
  if (n === 0) return [];
  const root = n + merges.length - 1;
  const out: number[] = [];
  const walk = (node: number) => {
    if (node < n) out.push(node);
    else {
      walk(merges[node - n].a);
      walk(merges[node - n].b);
    }
  };
  walk(merges.length ? root : 0);
  return out;
}

/** Fraction of point pairs on which two labelings agree (Rand index). */
export function randIndex(a: number[], b: number[]): number {
  let agree = 0;
  let total = 0;
  for (let i = 0; i < a.length; i++)
    for (let j = i + 1; j < a.length; j++) {
      total++;
      if ((a[i] === a[j]) === (b[i] === b[j])) agree++;
    }
  return total ? agree / total : 1;
}
