import { safeEval, type Evaluator } from "./safe-expression";

export type Pt = [number, number];

/**
 * Sample a curve and split it into polyline segments at undefined points
 * (NaN, ±∞, overflow) and at suspected discontinuities (huge jumps relative to the view).
 */
function splitSegments(points: (Pt | null)[], jumpLimit: number): Pt[][] {
  const segs: Pt[][] = [];
  let cur: Pt[] = [];
  let prev: Pt | null = null;
  for (const p of points) {
    if (!p) {
      if (cur.length > 1) segs.push(cur);
      cur = [];
      prev = null;
      continue;
    }
    if (prev && Math.hypot(p[0] - prev[0], p[1] - prev[1]) > jumpLimit) {
      if (cur.length > 1) segs.push(cur);
      cur = [];
    }
    cur.push(p);
    prev = p;
  }
  if (cur.length > 1) segs.push(cur);
  return segs;
}

export interface SampleResult {
  segments: Pt[][];
  undefinedCount: number;
  total: number;
}

export function sampleExplicit(f: Evaluator, scope: Record<string, number>, xmin: number, xmax: number, n: number, viewSpan: number): SampleResult {
  let undef = 0;
  const pts: (Pt | null)[] = [];
  for (let i = 0; i <= n; i++) {
    const x = xmin + ((xmax - xmin) * i) / n;
    const y = safeEval(f, { ...scope, x });
    if (Number.isNaN(y)) {
      undef++;
      pts.push(null);
    } else pts.push([x, y]);
  }
  return { segments: splitSegments(pts, viewSpan * 0.75), undefinedCount: undef, total: n + 1 };
}

export function sampleParametric(fx: Evaluator, fy: Evaluator, scope: Record<string, number>, t0: number, t1: number, n: number, viewSpan: number): SampleResult {
  let undef = 0;
  const pts: (Pt | null)[] = [];
  for (let i = 0; i <= n; i++) {
    const t = t0 + ((t1 - t0) * i) / n;
    const s = { ...scope, t };
    const x = safeEval(fx, s);
    const y = safeEval(fy, s);
    if (Number.isNaN(x) || Number.isNaN(y)) {
      undef++;
      pts.push(null);
    } else pts.push([x, y]);
  }
  return { segments: splitSegments(pts, viewSpan * 0.75), undefinedCount: undef, total: n + 1 };
}

export function samplePolar(fr: Evaluator, scope: Record<string, number>, th0: number, th1: number, n: number, viewSpan: number): SampleResult {
  let undef = 0;
  const pts: (Pt | null)[] = [];
  for (let i = 0; i <= n; i++) {
    const theta = th0 + ((th1 - th0) * i) / n;
    const r = safeEval(fr, { ...scope, theta });
    if (Number.isNaN(r)) {
      undef++;
      pts.push(null);
    } else pts.push([r * Math.cos(theta), r * Math.sin(theta)]);
  }
  return { segments: splitSegments(pts, viewSpan * 0.75), undefinedCount: undef, total: n + 1 };
}
