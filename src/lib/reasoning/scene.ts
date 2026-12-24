import type { V2 } from "@/lib/linear-algebra/maps2d";
import type { View } from "@/lib/renderers/canvas";
import type { Role } from "./types";
import { objectiveAt, type PairAnalysis } from "./vector-pair";

export type Shape =
  | { type: "arrow"; from: V2; to: V2 }
  | { type: "segment"; from: V2; to: V2 }
  | { type: "line"; dir: V2 }
  | { type: "arc"; from: number; to: number; radius: number }
  | { type: "corner"; at: V2; u: V2; v: V2 }
  | { type: "ring"; at: V2 }
  | { type: "bracket"; from: V2; to: V2; normal: V2 }
  | { type: "polygon"; points: V2[] }
  | { type: "strokes"; segs: [number, number, number, number][] }
  | { type: "moves"; pairs: [V2, V2][] };

/** A drawable object tied to a symbol. Hover and selection flow through `symbol`. */
export interface VisualObject {
  id: string;
  /** Symbol selected when this object is picked. Defaults to `id`. */
  symbol?: string;
  role: Role;
  shape: Shape;
  label?: string;
  dash?: number[];
  width?: number;
  /** Second outline: a non-colour cue that separates b from a. */
  double?: boolean;
  /** Segments are labelled only while highlighted, unless their label belongs at the far end. */
  labelAtEnd?: boolean;
  /** Wide translucent band under the stroke. */
  band?: boolean;
}

const segDist = (p: V2, a: V2, b: V2) => {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const l2 = dx * dx + dy * dy;
  const t = l2 > 0 ? Math.min(1, Math.max(0, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / l2)) : 0;
  return Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dy);
};

export const bracketOffset = 14;
/** Screen-space endpoints of a bracket drawn beside its segment. */
export function bracketPx(s: Extract<Shape, { type: "bracket" }>, view: Pick<View, "toPx">): [V2, V2, V2] {
  const a = view.toPx(...s.from);
  const b = view.toPx(...s.to);
  const n: V2 = [s.normal[0] * bracketOffset, -s.normal[1] * bracketOffset];
  return [[a[0] + n[0], a[1] + n[1]], [b[0] + n[0], b[1] + n[1]], n];
}

/** Which object is under the pointer? Smaller objects win ties, so p can be picked on top of b's line. */
export function hitTest(objects: VisualObject[], view: Pick<View, "toPx">, px: V2, tol = 9): VisualObject | null {
  let best: { o: VisualObject; score: number } | null = null;
  for (const o of objects) {
    const s = o.shape;
    let d = Infinity;
    let size = 1e6;
    if (s.type === "arrow" || s.type === "segment") {
      const a = view.toPx(...s.from);
      const b = view.toPx(...s.to);
      d = segDist(px, a, b);
      size = Math.hypot(b[0] - a[0], b[1] - a[1]);
    } else if (s.type === "bracket") {
      const [a, b] = bracketPx(s, view);
      d = segDist(px, a, b);
      size = Math.hypot(b[0] - a[0], b[1] - a[1]);
    } else if (s.type === "line") {
      d = segDist(px, view.toPx(-1e3 * s.dir[0], -1e3 * s.dir[1]), view.toPx(1e3 * s.dir[0], 1e3 * s.dir[1]));
    } else if (s.type === "arc") {
      const c = view.toPx(0, 0);
      const ang = Math.atan2(c[1] - px[1], px[0] - c[0]);
      const span = s.to - s.from;
      const rel = (((ang - s.from) * Math.sign(span || 1)) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI);
      if (rel <= Math.abs(span)) d = Math.abs(Math.hypot(px[0] - c[0], px[1] - c[1]) - s.radius);
      size = 60;
    } else if (s.type === "ring" || s.type === "corner") {
      const c = view.toPx(...s.at);
      d = Math.max(0, Math.hypot(px[0] - c[0], px[1] - c[1]) - 6);
      size = 20;
    }
    if (d > tol) continue;
    const score = d + Math.min(size, 1e4) * 0.02;
    if (!best || score < best.score) best = { o, score };
  }
  return best?.o ?? null;
}

const STEPS = [1, 1.5, 2, 3, 4, 5, 6, 8, 10];
/** Half-width of the visible square that comfortably contains every point. */
export function autoExtent(points: V2[], floor = 4): number {
  const m = Math.max(0, ...points.map(([x, y]) => Math.max(Math.abs(x), Math.abs(y) * 1.2))) * 1.22;
  if (m === 0) return floor;
  if (m <= floor && m > floor / 8) return floor;
  const p = 10 ** Math.floor(Math.log10(m));
  return (STEPS.find((s) => s * p >= m - 1e-12) ?? 10) * p;
}

const O: V2 = [0, 0];

function angleArc(q: PairAnalysis): VisualObject[] {
  if (q.theta === null) return [];
  const from = Math.atan2(q.b[1], q.b[0]);
  // cross = a × b is negative when a lies counterclockwise from b, so the sweep turns that way
  const to = from + (q.cross > 0 ? -1 : 1) * q.theta;
  return [{ id: "theta", role: "transform", shape: { type: "arc", from, to, radius: 34 }, label: "θ" }];
}

function shadow(q: PairAnalysis): VisualObject[] {
  if (!q.p || !q.bHat) return [];
  // bracket goes on the side of the line away from a
  const side = q.cross > 0 ? -1 : 1;
  const normal: V2 = [q.bHat[1] * side, -q.bHat[0] * side];
  return [{ id: "s", role: "projection", shape: { type: "bracket", from: O, to: q.p, normal }, label: "s", width: 2 }];
}

const nonzero = (v: V2 | null): v is V2 => !!v && Math.hypot(v[0], v[1]) > 0;

export function dotScene(q: PairAnalysis, opts: { difference?: boolean; components?: boolean } = {}): VisualObject[] {
  const out: VisualObject[] = [];
  if (q.bHat) out.push({ id: "line", symbol: "b", role: "neutral", shape: { type: "line", dir: q.bHat }, dash: [6, 6], width: 1 });
  if (opts.components !== false) {
    for (const [k, v] of [["a", q.a], ["b", q.b]] as const) {
      const [x, y] = v;
      if (x !== 0 && y !== 0) {
        out.push({ id: `${k}1`, symbol: "t1", role: k, shape: { type: "segment", from: O, to: [x, 0] }, dash: [2, 4], width: 1.5, label: `${k}₁` });
        out.push({ id: `${k}2`, symbol: "t2", role: k, shape: { type: "segment", from: [x, 0], to: [x, y] }, dash: [2, 4], width: 1.5, label: `${k}₂` });
      }
    }
  }
  if (q.p && q.r && Math.hypot(...q.r) > 1e-9 * q.na) out.push({ id: "drop", symbol: "s", role: "neutral", shape: { type: "segment", from: q.a, to: q.p }, dash: [4, 4], width: 1.3 });
  out.push(...shadow(q), ...angleArc(q));
  if (opts.difference) out.push({ id: "c", role: "residual", shape: { type: "arrow", from: q.b, to: q.a }, dash: [7, 4], width: 2.2, label: "a − b" });
  if (nonzero(q.b)) out.push({ id: "b", role: "b", shape: { type: "arrow", from: O, to: q.b }, width: 2.6, double: true, label: "b" });
  if (nonzero(q.a)) out.push({ id: "a", role: "a", shape: { type: "arrow", from: O, to: q.a }, width: 2.6, label: "a" });
  return out;
}

/** Grid points and where the projection matrix sends them. */
export function latticeMoves(P: [[number, number], [number, number]], extent: number): [V2, V2][] {
  const step = extent / 4;
  const out: [V2, V2][] = [];
  for (let i = -4; i <= 4; i++)
    for (let j = -3; j <= 3; j++) {
      const x: V2 = [i * step, j * step];
      out.push([x, [P[0][0] * x[0] + P[0][1] * x[1], P[1][0] * x[0] + P[1][1] * x[1]]]);
    }
  return out;
}

export function projectionScene(q: PairAnalysis, t: number, lens: "geometry" | "optimization" | "matrix", extent: number): VisualObject[] {
  const out: VisualObject[] = [];
  if (q.bHat) out.push({ id: "line", symbol: "b", role: "neutral", shape: { type: "line", dir: q.bHat }, dash: [6, 6], width: 1.2 });
  if (lens === "matrix" && q.P) out.push({ id: "lattice", symbol: "P", role: "transform", shape: { type: "moves", pairs: latticeMoves(q.P, extent) } });
  if (q.r && q.p && q.bHat && Math.hypot(...q.r) > 1e-9 * q.na) {
    const rn = Math.hypot(...q.r);
    const back = (q.s ?? 0) >= 0 ? -1 : 1;
    out.push({ id: "corner", symbol: "r", role: "residual", shape: { type: "corner", at: q.p, u: [q.bHat[0] * back, q.bHat[1] * back], v: [q.r[0] / rn, q.r[1] / rn] } });
    out.push({ id: "r", role: "residual", shape: { type: "arrow", from: q.p, to: q.a }, dash: [7, 4], width: 2.2, label: "r" });
  }
  if (lens === "geometry") out.push(...shadow(q), ...angleArc(q));
  // p first, so that the thinner b stays visible where the two overlap
  if (nonzero(q.p)) out.push({ id: "p", role: "projection", shape: { type: "arrow", from: O, to: q.p }, width: 5, band: true, label: "p" });
  if (nonzero(q.b)) out.push({ id: "b", role: "b", shape: { type: "arrow", from: O, to: q.b }, width: 2.6, double: true, label: "b" });
  if (lens === "geometry" && q.bHat) out.push({ id: "bhat", role: "b", shape: { type: "arrow", from: O, to: q.bHat }, width: 3.2, label: "b̂" });
  if (nonzero(q.a)) out.push({ id: "a", role: "a", shape: { type: "arrow", from: O, to: q.a }, width: 2.6, label: "a" });
  if (lens === "optimization" && nonzero(q.b)) {
    const o = objectiveAt(q, t);
    out.push({ id: "rq", role: "transform", shape: { type: "segment", from: o.q, to: q.a }, dash: [2, 5], width: 2.4, label: "a − tb" });
    out.push({ id: "q", role: "transform", shape: { type: "ring", at: o.q }, label: "tb" });
  }
  return out;
}
