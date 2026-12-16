/**
 * Composer generators: closed or long parametric curves sampled on s ∈ [0, sMax].
 * Every curve is normalised to roughly the unit disc so layers can be scaled consistently.
 */
import { createRng } from "@/lib/math/random";

export type GeneratorId = "lissajous" | "rose" | "hypotrochoid" | "harmonograph" | "lorenz";

export interface ParamSpec {
  key: string;
  label: string;
  min: number;
  max: number;
  step: number;
  def: number;
}

export interface Generator {
  id: GeneratorId;
  name: { en: string; zh: string };
  tex: string;
  params: ParamSpec[];
  sMax: (p: Record<string, number>) => number;
  point: (s: number, p: Record<string, number>) => [number, number];
}

const TAU = Math.PI * 2;

/**
 * Lorenz trajectory (RK4, dt = 0.01) cached per parameter set. Projected on the (x, z) plane
 * and scaled into the unit disc. Sensitive dependence on initial conditions is real here:
 * changing x0 by 1e-6 gives a visibly different path after a few thousand steps.
 */
const LORENZ_STEPS = 6000;
const lorenzCache = new Map<string, [number, number][]>();
export function lorenzTrajectory(sigma: number, rho: number, beta: number, x0: number): [number, number][] {
  const key = `${sigma}|${rho}|${beta}|${x0}`;
  const hit = lorenzCache.get(key);
  if (hit) return hit;
  const f = (x: number, y: number, z: number): [number, number, number] => [sigma * (y - x), x * (rho - z) - y, x * y - beta * z];
  let x = x0, y = 1, z = 1;
  const dt = 0.01;
  const out: [number, number][] = [];
  const zc = Math.max(rho - 1, 1);
  for (let i = 0; i <= LORENZ_STEPS; i++) {
    out.push([x / 25, (z - zc) / 25]);
    const k1 = f(x, y, z);
    const k2 = f(x + (dt / 2) * k1[0], y + (dt / 2) * k1[1], z + (dt / 2) * k1[2]);
    const k3 = f(x + (dt / 2) * k2[0], y + (dt / 2) * k2[1], z + (dt / 2) * k2[2]);
    const k4 = f(x + dt * k3[0], y + dt * k3[1], z + dt * k3[2]);
    x += (dt / 6) * (k1[0] + 2 * k2[0] + 2 * k3[0] + k4[0]);
    y += (dt / 6) * (k1[1] + 2 * k2[1] + 2 * k3[1] + k4[1]);
    z += (dt / 6) * (k1[2] + 2 * k2[2] + 2 * k3[2] + k4[2]);
    if (!Number.isFinite(x + y + z)) break;
  }
  // keep the picture inside the unit disc whatever the parameters
  const m = Math.max(1, ...out.map(([a, b]) => Math.hypot(a, b)));
  const norm = out.map(([a, b]) => [a / m, b / m] as [number, number]);
  if (lorenzCache.size > 32) lorenzCache.clear();
  lorenzCache.set(key, norm);
  return norm;
}

export const GENERATORS: Record<GeneratorId, Generator> = {
  lissajous: {
    id: "lissajous",
    name: { en: "Lissajous figure", zh: "李萨如图形" },
    tex: "(\\sin(a s + \\delta),\\ \\sin(b s))",
    params: [
      { key: "a", label: "a", min: 1, max: 9, step: 0.01, def: 3 },
      { key: "b", label: "b", min: 1, max: 9, step: 0.01, def: 2 },
      { key: "delta", label: "\\delta", min: 0, max: 3.1416, step: 0.01, def: 1.5708 },
    ],
    sMax: () => TAU * 12,
    point: (s, p) => [Math.sin(p.a * s + p.delta), Math.sin(p.b * s)],
  },
  rose: {
    id: "rose",
    name: { en: "Rose curve", zh: "玫瑰线" },
    tex: "r = \\cos(k s)",
    params: [{ key: "k", label: "k", min: 0.25, max: 8, step: 0.01, def: 2.5 }],
    sMax: () => TAU * 12,
    point: (s, p) => {
      const r = Math.cos(p.k * s);
      return [r * Math.cos(s), r * Math.sin(s)];
    },
  },
  hypotrochoid: {
    id: "hypotrochoid",
    name: { en: "Hypotrochoid (spirograph)", zh: "内摆线（万花尺）" },
    tex: "((R-r)\\cos s + d\\cos\\tfrac{R-r}{r}s,\\ (R-r)\\sin s - d\\sin\\tfrac{R-r}{r}s)",
    params: [
      { key: "r", label: "r / R", min: 0.05, max: 0.95, step: 0.005, def: 0.36 },
      { key: "d", label: "d / R", min: 0, max: 1, step: 0.01, def: 0.6 },
    ],
    sMax: () => TAU * 25,
    point: (s, p) => {
      const R = 1;
      const k = (R - p.r) / p.r;
      const norm = Math.abs(R - p.r) + p.d || 1;
      return [((R - p.r) * Math.cos(s) + p.d * Math.cos(k * s)) / norm, ((R - p.r) * Math.sin(s) - p.d * Math.sin(k * s)) / norm];
    },
  },
  harmonograph: {
    id: "harmonograph",
    name: { en: "Damped harmonograph", zh: "阻尼谐振图" },
    tex: "(e^{-\\gamma s}\\sin(f_1 s),\\ e^{-\\gamma s}\\sin(f_2 s + \\varphi))",
    params: [
      { key: "f1", label: "f_1", min: 1, max: 6, step: 0.001, def: 2 },
      { key: "f2", label: "f_2", min: 1, max: 6, step: 0.001, def: 3.01 },
      { key: "phi", label: "\\varphi", min: 0, max: 3.1416, step: 0.01, def: 0.8 },
      { key: "gamma", label: "\\gamma", min: 0, max: 0.05, step: 0.0005, def: 0.006 },
    ],
    sMax: () => TAU * 40,
    point: (s, p) => {
      const e = Math.exp(-p.gamma * s);
      return [e * Math.sin(p.f1 * s), e * Math.sin(p.f2 * s + p.phi)];
    },
  },
  lorenz: {
    id: "lorenz",
    name: { en: "Lorenz attractor (chaotic)", zh: "洛伦兹吸引子（混沌）" },
    tex: "\\dot x=\\sigma(y-x),\\ \\dot y=x(\\rho-z)-y,\\ \\dot z=xy-\\beta z",
    params: [
      { key: "sigma", label: "\\sigma", min: 1, max: 20, step: 0.1, def: 10 },
      { key: "rho", label: "\\rho", min: 1, max: 50, step: 0.1, def: 28 },
      { key: "beta", label: "\\beta", min: 0.5, max: 5, step: 0.01, def: 2.67 },
      { key: "x0", label: "x_0", min: -1, max: 1, step: 0.000001, def: 0.1 },
    ],
    sMax: () => 1,
    point: (s, p) => {
      const tr = lorenzTrajectory(p.sigma, p.rho, p.beta, p.x0);
      const f = Math.min(1, Math.max(0, s)) * (tr.length - 1);
      const i = Math.min(tr.length - 2, Math.floor(f));
      const w = f - i;
      return [tr[i][0] * (1 - w) + tr[i + 1][0] * w, tr[i][1] * (1 - w) + tr[i + 1][1] * w];
    },
  },
};

export interface Keyframe {
  /** Parameter key, or "scale" / "rotation" / "opacity" for layer transforms. */
  target: string;
  from: number;
  to: number;
  /** Window on the timeline as fractions of the duration (defaults 0 and 1). */
  start?: number;
  end?: number;
  easing?: Easing;
}

export type Easing = "smooth" | "linear" | "in" | "out" | "hold";
export const EASINGS: Easing[] = ["smooth", "linear", "in", "out", "hold"];

export interface Layer {
  id: string;
  generator: GeneratorId;
  params: Record<string, number>;
  color: "gold" | "sage" | "c2" | "c3" | "c5" | "ink";
  opacity: number;
  scale: number;
  /** Radians. */
  rotation: number;
  lineWidth: number;
  keyframes: Keyframe[];
  /** Window on the global timeline (fractions) in which the layer is shown. Defaults 0 and 1. */
  start?: number;
  end?: number;
  /** Layer-local clock rate: keyframes run `speed` times faster inside the layer's window. Default 1. */
  speed?: number;
  /** Position offset in unit-disc coordinates. */
  offsetX?: number;
  offsetY?: number;
  /** Seed and amplitude of a deterministic smooth perturbation of the curve. */
  seed?: number;
  jitter?: number;
}

export interface Composition {
  version: 1;
  duration: number;
  layers: Layer[];
}

export function defaultParams(g: GeneratorId): Record<string, number> {
  return Object.fromEntries(GENERATORS[g].params.map((p) => [p.key, p.def]));
}

/** Smooth ease-in-out between keyframes (C¹ continuous). */
export function ease(u: number): number {
  const x = Math.min(1, Math.max(0, u));
  return x * x * (3 - 2 * x);
}

export function applyEasing(e: Easing | undefined, u: number): number {
  const x = Math.min(1, Math.max(0, u));
  switch (e ?? "smooth") {
    case "linear":
      return x;
    case "in":
      return x * x;
    case "out":
      return 1 - (1 - x) * (1 - x);
    case "hold":
      return x < 1 ? 0 : 1;
    default:
      return ease(x);
  }
}

/** Value of one keyframe at timeline position u: `from` before its window, `to` after it. */
export function keyframeValue(k: Keyframe, u: number): number {
  const a = k.start ?? 0;
  const b = k.end ?? 1;
  const local = b > a ? (u - a) / (b - a) : u >= a ? 1 : 0;
  return k.from + (k.to - k.from) * applyEasing(k.easing, local);
}

/** Is the layer visible at global timeline position u? */
export function layerVisible(layer: Layer, u: number): boolean {
  return u >= (layer.start ?? 0) && u <= (layer.end ?? 1);
}

/** Layer-local timeline position: maps the layer window onto [0, 1], scaled by speed and clamped. */
export function localTime(layer: Layer, u: number): number {
  const a = layer.start ?? 0;
  const b = layer.end ?? 1;
  const span = b - a;
  const raw = span > 0 ? (u - a) / span : u >= a ? 1 : 0;
  return Math.min(1, Math.max(0, raw * (layer.speed ?? 1)));
}

/**
 * Resolve a layer at timeline position u ∈ [0, 1].
 * Several keyframes may animate the same target as consecutive segments: the active one is
 * the segment whose window contains u; before the first window its `from` applies, and
 * between or after windows the most recently finished segment holds its `to`.
 */
export function resolveLayer(layer: Layer, globalU: number): Layer {
  const u = localTime(layer, globalU);
  const params = { ...layer.params };
  let { scale, rotation, opacity } = layer;
  let offsetX = layer.offsetX ?? 0;
  let offsetY = layer.offsetY ?? 0;
  let jitter = layer.jitter ?? 0;
  const byTarget = new Map<string, Keyframe[]>();
  for (const k of layer.keyframes) byTarget.set(k.target, [...(byTarget.get(k.target) ?? []), k]);
  for (const [target, ks] of byTarget) {
    const sorted = [...ks].sort((x, y) => (x.start ?? 0) - (y.start ?? 0));
    let k = sorted[0];
    for (const c of sorted) if ((c.start ?? 0) <= u) k = c;
    const v = keyframeValue(k, u);
    if (target === "scale") scale = v;
    else if (target === "rotation") rotation = v;
    else if (target === "opacity") opacity = v;
    else if (target === "offsetX") offsetX = v;
    else if (target === "offsetY") offsetY = v;
    else if (target === "jitter") jitter = v;
    else if (target in params) params[target] = v;
  }
  return { ...layer, params, scale, rotation, opacity, offsetX, offsetY, jitter };
}

/**
 * Deterministic smooth perturbation: a sum of three seeded sinusoids in the curve parameter,
 * one per axis. Same seed → same wobble; amplitude 0 → the exact curve.
 */
export function perturbation(seed: number, amp: number): (v: number) => [number, number] {
  if (!amp) return () => [0, 0];
  const rng = createRng(Math.floor(seed) || 1);
  const waves = Array.from({ length: 6 }, () => ({ f: 1 + rng.uniform(0, 12), ph: rng.uniform(0, TAU), w: rng.uniform(0.3, 1) }));
  const tot = waves.slice(0, 3).reduce((a, w) => a + w.w, 0);
  const tot2 = waves.slice(3).reduce((a, w) => a + w.w, 0);
  return (v) => [
    (amp * waves.slice(0, 3).reduce((a, w) => a + w.w * Math.sin(w.f * TAU * v + w.ph), 0)) / tot,
    (amp * waves.slice(3).reduce((a, w) => a + w.w * Math.sin(w.f * TAU * v + w.ph), 0)) / tot2,
  ];
}

function placePoint(layer: Layer, x: number, y: number, v: number, noise: (v: number) => [number, number]): [number, number] {
  const [nx, ny] = noise(v);
  const px = x + nx;
  const py = y + ny;
  const c = Math.cos(layer.rotation);
  const s = Math.sin(layer.rotation);
  return [layer.scale * (c * px - s * py) + (layer.offsetX ?? 0), layer.scale * (s * px + c * py) + (layer.offsetY ?? 0)];
}

/** Sample a resolved layer into world coordinates (unit-disc scale × layer.scale, rotated). */
export function sampleLayer(layer: Layer, n = 2400): [number, number][] {
  const g = GENERATORS[layer.generator];
  const sMax = g.sMax(layer.params);
  const noise = perturbation(layer.seed ?? 1, layer.jitter ?? 0);
  const out: [number, number][] = [];
  for (let i = 0; i <= n; i++) {
    const [x, y] = g.point((sMax * i) / n, layer.params);
    out.push(placePoint(layer, x, y, i / n, noise));
  }
  return out;
}

export function isComposition(x: unknown): x is Composition {
  if (!x || typeof x !== "object") return false;
  const c = x as Composition;
  return c.version === 1 && typeof c.duration === "number" && Array.isArray(c.layers) && c.layers.every((l) => l && l.generator in GENERATORS && typeof l.params === "object");
}

/**
 * Sonification mapping (a design choice, not an inherent meaning): a pen travels along the
 * resolved curve; its height sets pitch (two octaves around 440 Hz), its horizontal position
 * sets stereo pan, and the layer's opacity sets loudness.
 */
export function sonifyLayer(layer: Layer, penU: number): { freq: number; pan: number; level: number; x: number; y: number } {
  const g = GENERATORS[layer.generator];
  const sMax = g.sMax(layer.params);
  const v = ((penU % 1) + 1) % 1;
  const [px, py] = g.point(sMax * v, layer.params);
  const [x, y] = placePoint(layer, px, py, v, perturbation(layer.seed ?? 1, layer.jitter ?? 0));
  const yc = Math.max(-1, Math.min(1, y));
  return { freq: 440 * Math.pow(2, yc), pan: Math.max(-1, Math.min(1, x)), level: Math.max(0, Math.min(1, layer.opacity)), x, y };
}
