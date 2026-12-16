"use client";
import { useCanvas } from "./useCanvas";
import { readPalette, type Palette } from "@/lib/renderers/canvas";

export interface Series {
  label: string;
  values: number[];
  /** Optional x values (defaults to index). */
  xs?: number[];
  color: keyof Palette;
  dash?: number[];
  points?: boolean;
}

/** Minimal, honest line chart: real axes, optional log scale, labelled series. */
export function LineChart({
  series,
  logY = false,
  logX = false,
  height = 160,
  xLabel,
  yLabel,
  marker,
  ariaLabel,
}: {
  series: Series[];
  logY?: boolean;
  logX?: boolean;
  height?: number;
  xLabel?: string;
  yLabel?: string;
  marker?: number;
  ariaLabel: string;
}) {
  const { ref } = useCanvas((ctx, { w, h }) => {
    const pal = readPalette();
    const padL = 44;
    const padR = 8;
    const padT = 8;
    const padB = 22;
    const tx = (x: number) => (logX ? Math.log10(Math.max(x, 1e-300)) : x);
    const ty = (y: number) => (logY ? Math.log10(Math.max(y, 1e-300)) : y);
    let xmin = Infinity;
    let xmax = -Infinity;
    let ymin = Infinity;
    let ymax = -Infinity;
    for (const s of series)
      s.values.forEach((v, i) => {
        const x = tx(s.xs ? s.xs[i] : i);
        if (!Number.isFinite(v) || (logY && v <= 0)) return;
        const y = ty(v);
        if (!Number.isFinite(y)) return;
        xmin = Math.min(xmin, x);
        xmax = Math.max(xmax, x);
        ymin = Math.min(ymin, y);
        ymax = Math.max(ymax, y);
      });
    ctx.font = "10px var(--font-jetbrains), monospace";
    if (!Number.isFinite(xmin)) {
      ctx.fillStyle = pal.muted;
      ctx.fillText("no finite values", padL, h / 2);
      return;
    }
    if (xmax === xmin) xmax = xmin + 1;
    if (ymax === ymin) {
      ymax += 1;
      ymin -= 1;
    }
    const X = (x: number) => padL + ((tx(x) - xmin) / (xmax - xmin)) * (w - padL - padR);
    const Y = (y: number) => padT + (1 - (ty(y) - ymin) / (ymax - ymin)) * (h - padT - padB);
    ctx.strokeStyle = pal.line;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(padL, padT);
    ctx.lineTo(padL, h - padB);
    ctx.lineTo(w - padR, h - padB);
    ctx.stroke();
    ctx.fillStyle = pal.muted;
    const fmtTick = (v: number) => {
      const r = Math.abs(v) >= 1e4 || (Math.abs(v) < 1e-2 && v !== 0) ? v.toExponential(0) : Number(v.toPrecision(3)).toString();
      return r.replace("-", "−");
    };
    for (let k = 0; k <= 3; k++) {
      const yy = ymin + ((ymax - ymin) * k) / 3;
      const val = logY ? Math.pow(10, yy) : yy;
      const py = padT + (1 - k / 3) * (h - padT - padB);
      ctx.fillText(fmtTick(val), 2, py + 3);
      ctx.strokeStyle = pal.grid;
      ctx.beginPath();
      ctx.moveTo(padL, py);
      ctx.lineTo(w - padR, py);
      ctx.stroke();
    }
    for (let k = 0; k <= 4; k++) {
      const xx = xmin + ((xmax - xmin) * k) / 4;
      const val = logX ? Math.pow(10, xx) : xx;
      const px = padL + (k / 4) * (w - padL - padR);
      ctx.fillText(fmtTick(val), Math.min(px - 6, w - 30), h - 8);
    }
    if (xLabel) {
      ctx.textAlign = "right";
      ctx.fillText(xLabel, w - padR, h - padB - 4);
      ctx.textAlign = "left";
    }
    if (yLabel) ctx.fillText(yLabel, padL + 4, padT + 9);
    if (marker !== undefined) {
      ctx.strokeStyle = pal.lineStrong;
      ctx.setLineDash([3, 3]);
      ctx.beginPath();
      ctx.moveTo(X(marker), padT);
      ctx.lineTo(X(marker), h - padB);
      ctx.stroke();
      ctx.setLineDash([]);
    }
    series.forEach((s, si) => {
      ctx.strokeStyle = pal[s.color];
      ctx.fillStyle = pal[s.color];
      ctx.lineWidth = 1.6;
      ctx.setLineDash(s.dash ?? []);
      ctx.beginPath();
      let pen = false;
      s.values.forEach((v, i) => {
        const x = s.xs ? s.xs[i] : i;
        if (!Number.isFinite(v) || (logY && v <= 0) || !Number.isFinite(ty(v))) {
          pen = false;
          return;
        }
        const px = X(x);
        const py = Math.max(padT, Math.min(h - padB, Y(v)));
        if (!pen) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
        pen = true;
      });
      ctx.stroke();
      ctx.setLineDash([]);
      if (s.points)
        s.values.forEach((v, i) => {
          if (!Number.isFinite(v) || (logY && v <= 0)) return;
          ctx.beginPath();
          ctx.arc(X(s.xs ? s.xs[i] : i), Y(v), 2.5, 0, Math.PI * 2);
          ctx.fill();
        });
      // legend
      const lx = w - padR - 6;
      const ly = padT + 10 + si * 13;
      ctx.textAlign = "right";
      ctx.fillText(s.label, lx - 16, ly + 3);
      ctx.textAlign = "left";
      ctx.beginPath();
      ctx.setLineDash(s.dash ?? []);
      ctx.moveTo(lx - 12, ly);
      ctx.lineTo(lx, ly);
      ctx.stroke();
      ctx.setLineDash([]);
    });
  });
  return <canvas ref={ref} role="img" aria-label={ariaLabel} className="block w-full" style={{ height }} />;
}
