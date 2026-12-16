/** Canvas 2D rendering helpers shared by every visualization. Pure drawing, no simulation logic. */
export interface Palette {
  bg: string;
  bg2: string;
  surface: string;
  ink: string;
  inkDim: string;
  muted: string;
  sage: string;
  gold: string;
  forest: string;
  line: string;
  lineStrong: string;
  grid: string;
  c1: string;
  c2: string;
  c3: string;
  c4: string;
  c5: string;
  danger: string;
  ok: string;
}

export function readPalette(): Palette {
  const cs = getComputedStyle(document.documentElement);
  const g = (n: string) => cs.getPropertyValue(n).trim() || "#888";
  return {
    bg: g("--bg"),
    bg2: g("--bg2"),
    surface: g("--surface"),
    ink: g("--ink"),
    inkDim: g("--ink-dim"),
    muted: g("--muted"),
    sage: g("--sage"),
    gold: g("--gold"),
    forest: g("--forest"),
    line: g("--line"),
    lineStrong: g("--line-strong"),
    grid: g("--grid"),
    c1: g("--c1"),
    c2: g("--c2"),
    c3: g("--c3"),
    c4: g("--c4"),
    c5: g("--c5"),
    danger: g("--danger"),
    ok: g("--ok"),
  };
}

export interface View {
  x0: number;
  x1: number;
  y0: number;
  y1: number;
  w: number;
  h: number;
  toPx: (x: number, y: number) => [number, number];
  toWorld: (px: number, py: number) => [number, number];
  /** Pixels per world unit. */
  sx: number;
  sy: number;
}

/**
 * Map a world rectangle into a w×h pixel box. With equalAspect the shorter axis is
 * expanded so that circles stay circles (important for geometry).
 */
export function makeView(domain: [number, number, number, number], w: number, h: number, equalAspect = true): View {
  let [x0, x1, y0, y1] = domain;
  if (equalAspect && w > 0 && h > 0) {
    const sx = w / (x1 - x0);
    const sy = h / (y1 - y0);
    if (sx > sy) {
      const half = (w / sy - (x1 - x0)) / 2;
      x0 -= half;
      x1 += half;
    } else {
      const half = (h / sx - (y1 - y0)) / 2;
      y0 -= half;
      y1 += half;
    }
  }
  const sx = w / (x1 - x0);
  const sy = h / (y1 - y0);
  return {
    x0,
    x1,
    y0,
    y1,
    w,
    h,
    sx,
    sy,
    toPx: (x, y) => [(x - x0) * sx, h - (y - y0) * sy],
    toWorld: (px, py) => [x0 + px / sx, y0 + (h - py) / sy],
  };
}

export function niceStep(span: number, target = 8): number {
  const raw = span / target;
  const p = Math.pow(10, Math.floor(Math.log10(raw)));
  const m = raw / p;
  return (m < 1.5 ? 1 : m < 3.5 ? 2 : m < 7.5 ? 5 : 10) * p;
}

export function drawGrid(ctx: CanvasRenderingContext2D, v: View, pal: Palette, opts: { labels?: boolean; axes?: boolean } = {}): void {
  const step = niceStep(Math.max(v.x1 - v.x0, v.y1 - v.y0) * Math.min(1, v.w / Math.max(v.w, v.h)) * 1.4, 10);
  ctx.save();
  ctx.lineWidth = 1;
  ctx.strokeStyle = pal.grid;
  ctx.beginPath();
  for (let x = Math.ceil(v.x0 / step) * step; x <= v.x1; x += step) {
    const [px] = v.toPx(x, 0);
    ctx.moveTo(Math.round(px) + 0.5, 0);
    ctx.lineTo(Math.round(px) + 0.5, v.h);
  }
  for (let y = Math.ceil(v.y0 / step) * step; y <= v.y1; y += step) {
    const [, py] = v.toPx(0, y);
    ctx.moveTo(0, Math.round(py) + 0.5);
    ctx.lineTo(v.w, Math.round(py) + 0.5);
  }
  ctx.stroke();
  if (opts.axes !== false) {
    ctx.strokeStyle = pal.lineStrong;
    ctx.beginPath();
    const [ox, oy] = v.toPx(0, 0);
    if (ox >= 0 && ox <= v.w) {
      ctx.moveTo(ox + 0.5, 0);
      ctx.lineTo(ox + 0.5, v.h);
    }
    if (oy >= 0 && oy <= v.h) {
      ctx.moveTo(0, oy + 0.5);
      ctx.lineTo(v.w, oy + 0.5);
    }
    ctx.stroke();
  }
  if (opts.labels) {
    ctx.fillStyle = pal.muted;
    ctx.font = "10px var(--font-jetbrains), monospace";
    const [ox, oy] = v.toPx(0, 0);
    const ly = Math.min(Math.max(oy + 12, 12), v.h - 4);
    const lx = Math.min(Math.max(ox + 4, 4), v.w - 28);
    for (let x = Math.ceil(v.x0 / step) * step; x <= v.x1; x += step) {
      if (Math.abs(x) < step / 2) continue;
      const [px] = v.toPx(x, 0);
      ctx.fillText(trimNum(x), px + 2, ly);
    }
    for (let y = Math.ceil(v.y0 / step) * step; y <= v.y1; y += step) {
      if (Math.abs(y) < step / 2) continue;
      const [, py] = v.toPx(0, y);
      ctx.fillText(trimNum(y), lx, py - 3);
    }
  }
  ctx.restore();
}

function trimNum(x: number): string {
  return Number(x.toPrecision(6)).toString().replace("-", "−");
}

export function arrow(ctx: CanvasRenderingContext2D, from: [number, number], to: [number, number], color: string, width = 2, head = 9): void {
  const dx = to[0] - from[0];
  const dy = to[1] - from[1];
  const len = Math.hypot(dx, dy);
  if (len < 0.5) return;
  const ux = dx / len;
  const uy = dy / len;
  const h = Math.min(head, len * 0.5);
  ctx.save();
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(from[0], from[1]);
  ctx.lineTo(to[0] - ux * h * 0.8, to[1] - uy * h * 0.8);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(to[0], to[1]);
  ctx.lineTo(to[0] - ux * h - uy * h * 0.5, to[1] - uy * h + ux * h * 0.5);
  ctx.lineTo(to[0] - ux * h + uy * h * 0.5, to[1] - uy * h - ux * h * 0.5);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

export function polyline(ctx: CanvasRenderingContext2D, pts: [number, number][], color: string, width = 1.5, dash?: number[]): void {
  if (pts.length < 2) return;
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineJoin = "round";
  ctx.lineCap = "round";
  if (dash) ctx.setLineDash(dash);
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
  ctx.stroke();
  ctx.restore();
}

export function dot(ctx: CanvasRenderingContext2D, p: [number, number], r: number, fill: string, stroke?: string): void {
  ctx.beginPath();
  ctx.arc(p[0], p[1], r, 0, Math.PI * 2);
  ctx.fillStyle = fill;
  ctx.fill();
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }
}

export function label(ctx: CanvasRenderingContext2D, text: string, p: [number, number], color: string, size = 12, align: CanvasTextAlign = "left"): void {
  ctx.save();
  ctx.fillStyle = color;
  ctx.font = `${size}px var(--font-inter), system-ui, sans-serif`;
  ctx.textAlign = align;
  ctx.fillText(text, p[0], p[1]);
  ctx.restore();
}

/** Parse "#rrggbb" into rgb components. */
export function hexToRgb(hex: string): [number, number, number] {
  const h = hex.replace("#", "");
  const full = h.length === 3 ? h.split("").map((c) => c + c).join("") : h;
  const n = parseInt(full.slice(0, 6), 16);
  if (Number.isNaN(n)) return [128, 128, 128];
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

export function withAlpha(hex: string, a: number): string {
  if (!hex.startsWith("#")) return hex;
  const [r, g, b] = hexToRgb(hex);
  return `rgba(${r},${g},${b},${a})`;
}

/**
 * Marching-squares contour lines of a scalar field sampled on a grid.
 * Returns line segments in world coordinates for each requested level.
 */
export function contourSegments(
  f: (x: number, y: number) => number,
  domain: [number, number, number, number],
  nx: number,
  ny: number,
  levels: number[],
): { level: number; segs: [number, number, number, number][] }[] {
  const [x0, x1, y0, y1] = domain;
  const dx = (x1 - x0) / nx;
  const dy = (y1 - y0) / ny;
  const vals: number[][] = [];
  for (let j = 0; j <= ny; j++) {
    const row: number[] = [];
    for (let i = 0; i <= nx; i++) row.push(f(x0 + i * dx, y0 + j * dy));
    vals.push(row);
  }
  return levels.map((L) => {
    const segs: [number, number, number, number][] = [];
    for (let j = 0; j < ny; j++)
      for (let i = 0; i < nx; i++) {
        const a = vals[j][i];
        const b = vals[j][i + 1];
        const c = vals[j + 1][i + 1];
        const d = vals[j + 1][i];
        const pts: [number, number][] = [];
        const xa = x0 + i * dx;
        const ya = y0 + j * dy;
        const edge = (va: number, vb: number, pa: [number, number], pb: [number, number]) => {
          if ((va < L) !== (vb < L) && Number.isFinite(va) && Number.isFinite(vb)) {
            const t = (L - va) / (vb - va);
            pts.push([pa[0] + t * (pb[0] - pa[0]), pa[1] + t * (pb[1] - pa[1])]);
          }
        };
        edge(a, b, [xa, ya], [xa + dx, ya]);
        edge(b, c, [xa + dx, ya], [xa + dx, ya + dy]);
        edge(c, d, [xa + dx, ya + dy], [xa, ya + dy]);
        edge(d, a, [xa, ya + dy], [xa, ya]);
        if (pts.length === 2) segs.push([pts[0][0], pts[0][1], pts[1][0], pts[1][1]]);
        else if (pts.length === 4) {
          segs.push([pts[0][0], pts[0][1], pts[1][0], pts[1][1]]);
          segs.push([pts[2][0], pts[2][1], pts[3][0], pts[3][1]]);
        }
      }
    return { level: L, segs };
  });
}
