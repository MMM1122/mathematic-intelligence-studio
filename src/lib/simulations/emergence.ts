/**
 * Emergence: simple local rules → global structure.
 * - Life-like cellular automata (B/S rules) on a torus
 * - Boids (Reynolds 1987): separation, alignment, cohesion
 * - Gray–Scott reaction–diffusion
 * All functions are pure and deterministic given their inputs.
 */
import { createRng } from "@/lib/math/random";

// ---------------------------------------------------------------- Life
export interface LifeRule {
  birth: number[];
  survive: number[];
}
export const LIFE_RULES: Record<string, { rule: LifeRule; label: string }> = {
  conway: { rule: { birth: [3], survive: [2, 3] }, label: "B3/S23 (Conway)" },
  highlife: { rule: { birth: [3, 6], survive: [2, 3] }, label: "B36/S23 (HighLife)" },
  seeds: { rule: { birth: [2], survive: [] }, label: "B2/S (Seeds)" },
  daynight: { rule: { birth: [3, 6, 7, 8], survive: [3, 4, 6, 7, 8] }, label: "B3678/S34678 (Day & Night)" },
};

export function ruleString(r: LifeRule): string {
  return `B${r.birth.join("")}/S${r.survive.join("")}`;
}

/** One synchronous update on a W×H torus. */
export function lifeStep(g: Uint8Array, W: number, H: number, rule: LifeRule): Uint8Array {
  const out = new Uint8Array(W * H);
  const born = new Uint8Array(9);
  const keep = new Uint8Array(9);
  for (const b of rule.birth) born[b] = 1;
  for (const s of rule.survive) keep[s] = 1;
  for (let y = 0; y < H; y++) {
    const ym = ((y - 1 + H) % H) * W;
    const y0 = y * W;
    const yp = ((y + 1) % H) * W;
    for (let x = 0; x < W; x++) {
      const xm = (x - 1 + W) % W;
      const xp = (x + 1) % W;
      const n = g[ym + xm] + g[ym + x] + g[ym + xp] + g[y0 + xm] + g[y0 + xp] + g[yp + xm] + g[yp + x] + g[yp + xp];
      out[y0 + x] = g[y0 + x] ? keep[n] : born[n];
    }
  }
  return out;
}

export function population(g: Uint8Array): number {
  let s = 0;
  for (let i = 0; i < g.length; i++) s += g[i];
  return s;
}

export function randomGrid(W: number, H: number, density: number, seed: number): Uint8Array {
  const rng = createRng(seed);
  const g = new Uint8Array(W * H);
  for (let i = 0; i < g.length; i++) g[i] = rng.next() < density ? 1 : 0;
  return g;
}

/** Patterns as lists of live (x, y) offsets. */
export const PATTERNS: Record<string, [number, number][]> = {
  glider: [[1, 0], [2, 1], [0, 2], [1, 2], [2, 2]],
  blinker: [[0, 0], [1, 0], [2, 0]],
  block: [[0, 0], [1, 0], [0, 1], [1, 1]],
  rpentomino: [[1, 0], [2, 0], [0, 1], [1, 1], [1, 2]],
  lwss: [[1, 0], [4, 0], [0, 1], [0, 2], [4, 2], [0, 3], [1, 3], [2, 3], [3, 3]],
  gosper: [
    [24, 0], [22, 1], [24, 1], [12, 2], [13, 2], [20, 2], [21, 2], [34, 2], [35, 2], [11, 3], [15, 3], [20, 3], [21, 3], [34, 3], [35, 3],
    [0, 4], [1, 4], [10, 4], [16, 4], [20, 4], [21, 4], [0, 5], [1, 5], [10, 5], [14, 5], [16, 5], [17, 5], [22, 5], [24, 5],
    [10, 6], [16, 6], [24, 6], [11, 7], [15, 7], [12, 8], [13, 8],
  ],
};

export function stamp(W: number, H: number, cells: [number, number][], ox: number, oy: number, g = new Uint8Array(W * H)): Uint8Array {
  for (const [x, y] of cells) g[((oy + y + H) % H) * W + ((ox + x + W) % W)] = 1;
  return g;
}

/** A hash of the grid, used to detect when the automaton has become periodic. */
export function gridHash(g: Uint8Array): number {
  let h = 2166136261;
  for (let i = 0; i < g.length; i++) {
    h ^= g[i] + i * 31;
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

// ---------------------------------------------------------------- Boids
export interface Boid {
  x: number;
  y: number;
  vx: number;
  vy: number;
}
export interface BoidParams {
  separation: number;
  alignment: number;
  cohesion: number;
  radius: number; // perception radius
  sepRadius: number;
  maxSpeed: number;
  noise: number;
}

export function initBoids(n: number, W: number, H: number, seed: number, speed = 1.5): Boid[] {
  const rng = createRng(seed);
  return Array.from({ length: n }, () => {
    const a = rng.uniform(0, 2 * Math.PI);
    return { x: rng.uniform(0, W), y: rng.uniform(0, H), vx: speed * Math.cos(a), vy: speed * Math.sin(a) };
  });
}

/** Shortest displacement on a torus of size L. */
function wrapD(d: number, L: number): number {
  if (d > L / 2) return d - L;
  if (d < -L / 2) return d + L;
  return d;
}

/** One Euler step of the three Reynolds rules on a W×H torus. `rand` supplies uniform [0,1) noise. */
export function boidsStep(b: Boid[], W: number, H: number, p: BoidParams, rand: () => number): Boid[] {
  const r2 = p.radius * p.radius;
  const s2 = p.sepRadius * p.sepRadius;
  return b.map((me, i) => {
    let ax = 0, ay = 0, cx = 0, cy = 0, sx = 0, sy = 0, n = 0;
    for (let j = 0; j < b.length; j++) {
      if (j === i) continue;
      const dx = wrapD(b[j].x - me.x, W);
      const dy = wrapD(b[j].y - me.y, H);
      const d2 = dx * dx + dy * dy;
      if (d2 > r2) continue;
      n++;
      ax += b[j].vx;
      ay += b[j].vy;
      cx += dx;
      cy += dy;
      if (d2 < s2 && d2 > 1e-9) {
        sx -= dx / d2;
        sy -= dy / d2;
      }
    }
    let vx = me.vx;
    let vy = me.vy;
    if (n > 0) {
      vx += p.alignment * (ax / n - me.vx) * 0.05 + p.cohesion * (cx / n) * 0.002 + p.separation * sx * 0.5;
      vy += p.alignment * (ay / n - me.vy) * 0.05 + p.cohesion * (cy / n) * 0.002 + p.separation * sy * 0.5;
    }
    vx += p.noise * (rand() - 0.5);
    vy += p.noise * (rand() - 0.5);
    const sp = Math.hypot(vx, vy);
    const minS = 0.5 * p.maxSpeed;
    if (sp > p.maxSpeed) {
      vx *= p.maxSpeed / sp;
      vy *= p.maxSpeed / sp;
    } else if (sp < minS && sp > 1e-9) {
      vx *= minS / sp;
      vy *= minS / sp;
    }
    return { x: (((me.x + vx) % W) + W) % W, y: (((me.y + vy) % H) + H) % H, vx, vy };
  });
}

/** Polarisation (order parameter): |mean of unit headings| ∈ [0, 1]. 1 = all aligned. */
export function polarization(b: Boid[]): number {
  if (!b.length) return 0;
  let x = 0, y = 0;
  for (const q of b) {
    const s = Math.hypot(q.vx, q.vy) || 1;
    x += q.vx / s;
    y += q.vy / s;
  }
  return Math.hypot(x, y) / b.length;
}

/** Mean distance to the nearest neighbour (torus metric). */
export function meanNearestNeighbour(b: Boid[], W: number, H: number): number {
  if (b.length < 2) return 0;
  let s = 0;
  for (let i = 0; i < b.length; i++) {
    let best = Infinity;
    for (let j = 0; j < b.length; j++) {
      if (i === j) continue;
      const d = Math.hypot(wrapD(b[j].x - b[i].x, W), wrapD(b[j].y - b[i].y, H));
      if (d < best) best = d;
    }
    s += best;
  }
  return s / b.length;
}

// ---------------------------------------------------------------- Gray–Scott
export interface GrayScott {
  W: number;
  H: number;
  u: Float32Array;
  v: Float32Array;
}
export interface GSParams {
  F: number; // feed
  k: number; // kill
  Du: number;
  Dv: number;
  dt: number;
}
export const GS_PRESETS: Record<string, { F: number; k: number; en: string; zh: string }> = {
  mitosis: { F: 0.0367, k: 0.0649, en: "Mitosis (dividing spots)", zh: "有丝分裂（分裂的斑点）" },
  coral: { F: 0.0545, k: 0.062, en: "Coral growth", zh: "珊瑚生长" },
  maze: { F: 0.029, k: 0.057, en: "Labyrinth", zh: "迷宫纹" },
  waves: { F: 0.014, k: 0.045, en: "Moving waves", zh: "移动的波" },
};

export function initGrayScott(W: number, H: number, seed: number, nSeeds = 6): GrayScott {
  const rng = createRng(seed);
  const u = new Float32Array(W * H).fill(1);
  const v = new Float32Array(W * H);
  for (let s = 0; s < nSeeds; s++) {
    const cx = rng.int(W);
    const cy = rng.int(H);
    const r = 3 + rng.int(4);
    for (let dy = -r; dy <= r; dy++)
      for (let dx = -r; dx <= r; dx++) {
        const i = ((cy + dy + H) % H) * W + ((cx + dx + W) % W);
        u[i] = 0.5;
        v[i] = 0.25 + 0.05 * rng.next();
      }
  }
  return { W, H, u, v };
}

/** Nine-point Laplacian (weights −1, 0.2 edges, 0.05 corners) on a torus. */
function lap(a: Float32Array, W: number, H: number, x: number, y: number): number {
  const xm = (x - 1 + W) % W, xp = (x + 1) % W;
  const ym = ((y - 1 + H) % H) * W, y0 = y * W, yp = ((y + 1) % H) * W;
  return (
    -a[y0 + x] +
    0.2 * (a[y0 + xm] + a[y0 + xp] + a[ym + x] + a[yp + x]) +
    0.05 * (a[ym + xm] + a[ym + xp] + a[yp + xm] + a[yp + xp])
  );
}

/**
 * Explicit Euler step of
 *   ∂u/∂t = Du ∇²u − u v² + F (1 − u)
 *   ∂v/∂t = Dv ∇²v + u v² − (F + k) v
 */
export function grayScottStep(s: GrayScott, p: GSParams): GrayScott {
  const { W, H, u, v } = s;
  const nu = new Float32Array(W * H);
  const nv = new Float32Array(W * H);
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const i = y * W + x;
      const uvv = u[i] * v[i] * v[i];
      nu[i] = u[i] + p.dt * (p.Du * lap(u, W, H, x, y) - uvv + p.F * (1 - u[i]));
      nv[i] = v[i] + p.dt * (p.Dv * lap(v, W, H, x, y) + uvv - (p.F + p.k) * v[i]);
    }
  return { W, H, u: nu, v: nv };
}

export function sum(a: Float32Array): number {
  let s = 0;
  for (let i = 0; i < a.length; i++) s += a[i];
  return s;
}
