import { contourSegments, hexToRgb, type Palette, type View } from "./canvas";

/**
 * Renders a scalar field as a shaded relief with contour lines.
 * Values are log-compressed (log(1 + f − f_min)) so that wide dynamic ranges stay legible;
 * this changes only the colour scale, never the computed values.
 */
export interface FieldImage {
  key: string;
  canvas: HTMLCanvasElement;
}

export function renderField(f: (x: number, y: number) => number, v: View, pal: Palette, key: string, cache: { current: FieldImage | null }, levels = 14): HTMLCanvasElement {
  if (cache.current && cache.current.key === key) return cache.current.canvas;
  const res = 2; // pixels per sample
  const nx = Math.max(2, Math.ceil(v.w / res));
  const ny = Math.max(2, Math.ceil(v.h / res));
  const vals = new Float64Array(nx * ny);
  let fmin = Infinity;
  for (let j = 0; j < ny; j++)
    for (let i = 0; i < nx; i++) {
      const [x, y] = v.toWorld((i + 0.5) * res, (j + 0.5) * res);
      const val = f(x, y);
      vals[j * nx + i] = val;
      if (Number.isFinite(val)) fmin = Math.min(fmin, val);
    }
  let gmax = 0;
  for (let k = 0; k < vals.length; k++) {
    const g = Math.log1p(Math.max(0, vals[k] - fmin));
    vals[k] = g;
    if (Number.isFinite(g)) gmax = Math.max(gmax, g);
  }
  const off = document.createElement("canvas");
  off.width = nx;
  off.height = ny;
  const octx = off.getContext("2d")!;
  const img = octx.createImageData(nx, ny);
  const lo = hexToRgb(pal.bg2.startsWith("#") ? pal.bg2 : "#14221b");
  const mid = hexToRgb(pal.forest.startsWith("#") ? pal.forest : "#345a46");
  const hi = hexToRgb(pal.gold.startsWith("#") ? pal.gold : "#d6b77a");
  for (let k = 0; k < vals.length; k++) {
    const t = gmax > 0 ? Math.min(1, vals[k] / gmax) : 0;
    // banded shading gives a subtle topographic feel
    const band = Math.floor(t * levels) / levels;
    const u = 0.75 * t + 0.25 * band;
    let c: [number, number, number];
    if (u < 0.6) {
      const s = u / 0.6;
      c = [lo[0] + (mid[0] - lo[0]) * s, lo[1] + (mid[1] - lo[1]) * s, lo[2] + (mid[2] - lo[2]) * s];
    } else {
      const s = (u - 0.6) / 0.4;
      c = [mid[0] + (hi[0] - mid[0]) * s * 0.3, mid[1] + (hi[1] - mid[1]) * s * 0.3, mid[2] + (hi[2] - mid[2]) * s * 0.3];
    }
    img.data[4 * k] = c[0];
    img.data[4 * k + 1] = c[1];
    img.data[4 * k + 2] = c[2];
    img.data[4 * k + 3] = 255;
  }
  octx.putImageData(img, 0, 0);
  // contour lines at evenly spaced log-levels
  const out = document.createElement("canvas");
  out.width = v.w;
  out.height = v.h;
  const ctx = out.getContext("2d")!;
  ctx.imageSmoothingEnabled = true;
  ctx.drawImage(off, 0, 0, nx * res, ny * res);
  const lvls = Array.from({ length: levels }, (_, i) => fmin + Math.expm1(((i + 0.5) / levels) * gmax));
  const segs = contourSegments((x, y) => f(x, y), [v.x0, v.x1, v.y0, v.y1], 110, Math.max(20, Math.round((110 * v.h) / v.w)), lvls);
  ctx.strokeStyle = pal.lineStrong;
  ctx.lineWidth = 0.8;
  ctx.beginPath();
  for (const L of segs)
    for (const s of L.segs) {
      const a = v.toPx(s[0], s[1]);
      const b = v.toPx(s[2], s[3]);
      ctx.moveTo(a[0], a[1]);
      ctx.lineTo(b[0], b[1]);
    }
  ctx.stroke();
  cache.current = { key, canvas: out };
  return out;
}
