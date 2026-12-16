/**
 * Composer generators: closed or long parametric curves sampled on s ∈ [0, sMax].
 * Every curve is normalised to roughly the unit disc so layers can be scaled consistently.
 */
export type GeneratorId = "lissajous" | "rose" | "hypotrochoid" | "harmonograph";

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

/**
 * Resolve a layer at timeline position u ∈ [0, 1].
 * Several keyframes may animate the same target as consecutive segments: the active one is
 * the segment whose window contains u; before the first window its `from` applies, and
 * between or after windows the most recently finished segment holds its `to`.
 */
export function resolveLayer(layer: Layer, u: number): Layer {
  const params = { ...layer.params };
  let { scale, rotation, opacity } = layer;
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
    else if (target in params) params[target] = v;
  }
  return { ...layer, params, scale, rotation, opacity };
}

/** Sample a resolved layer into world coordinates (unit-disc scale × layer.scale, rotated). */
export function sampleLayer(layer: Layer, n = 2400): [number, number][] {
  const g = GENERATORS[layer.generator];
  const sMax = g.sMax(layer.params);
  const c = Math.cos(layer.rotation);
  const s = Math.sin(layer.rotation);
  const out: [number, number][] = [];
  for (let i = 0; i <= n; i++) {
    const [x, y] = g.point((sMax * i) / n, layer.params);
    out.push([layer.scale * (c * x - s * y), layer.scale * (s * x + c * y)]);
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
  const [px, py] = g.point(sMax * (((penU % 1) + 1) % 1), layer.params);
  const c = Math.cos(layer.rotation);
  const s = Math.sin(layer.rotation);
  const x = layer.scale * (c * px - s * py);
  const y = layer.scale * (s * px + c * py);
  const yc = Math.max(-1, Math.min(1, y));
  return { freq: 440 * Math.pow(2, yc), pan: Math.max(-1, Math.min(1, x)), level: Math.max(0, Math.min(1, layer.opacity)), x, y };
}
