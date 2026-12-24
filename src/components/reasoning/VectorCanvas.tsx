"use client";
import { useRef, useState, type KeyboardEvent, type PointerEvent, type RefObject } from "react";
import { useCanvas } from "@/components/visualizations/useCanvas";
import { arrow, drawGrid, label, makeView, polyline, readPalette, withAlpha, type View } from "@/lib/renderers/canvas";
import { bracketPx, hitTest, type VisualObject } from "@/lib/reasoning/scene";
import type { V2 } from "@/lib/linear-algebra/maps2d";
import { useSymbolFocus } from "./focus";
import { ROLE_VAR, readRoles } from "./roles";
import type { Role } from "@/lib/reasoning/types";

export interface CanvasHandle {
  id: string;
  label: string;
  at: V2;
  role: Role;
  locked?: boolean;
  onMove: (v: V2) => void;
}

const domainFor = (e: number): [number, number, number, number] => [-e, e, -e * 0.82, e * 0.82];
/** Pointer and arrow-key resolution: a hundredth of the view, rounded to a power of ten or half of one. */
export function snapStep(extent: number): number {
  const p = 10 ** Math.floor(Math.log10(extent / 20));
  return extent / 20 >= 5 * p ? 5 * p : p;
}
const snapTo = (x: number, st: number) => Number((Math.round(x / st) * st).toPrecision(12));

function drawObject(ctx: CanvasRenderingContext2D, vw: View, o: VisualObject, color: string, emphasised: boolean, dimmed: boolean, bg: string) {
  const s = o.shape;
  const w = (o.width ?? 2) + (emphasised ? 1.2 : 0);
  ctx.save();
  ctx.globalAlpha = dimmed ? 0.32 : 1;
  const text = (p: V2, dx: number, dy: number) => {
    if (!o.label) return;
    ctx.save();
    ctx.font = `${emphasised ? "600 " : ""}15px Georgia, serif`;
    ctx.lineWidth = 4;
    ctx.strokeStyle = bg;
    ctx.strokeText(o.label, p[0] + dx, p[1] + dy);
    ctx.fillStyle = color;
    ctx.fillText(o.label, p[0] + dx, p[1] + dy);
    ctx.restore();
  };
  if (s.type === "arrow" || s.type === "segment") {
    const a = vw.toPx(...s.from);
    const b = vw.toPx(...s.to);
    if (emphasised) polyline(ctx, [a, b], withAlpha(color, 0.28), w + 10);
    if (o.band) polyline(ctx, [a, b], withAlpha(color, 0.35), w + 5);
    if (o.double) polyline(ctx, [a, b], withAlpha(color, 0.4), w + 4);
    if (s.type === "arrow") {
      if (o.dash) {
        const L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
        const k = Math.min(1, 8 / L);
        polyline(ctx, [a, [b[0] - (b[0] - a[0]) * k, b[1] - (b[1] - a[1]) * k]], color, w, o.dash);
        arrow(ctx, [b[0] - (b[0] - a[0]) * Math.min(1, 12 / L), b[1] - (b[1] - a[1]) * Math.min(1, 12 / L)], b, color, w, 11);
      } else arrow(ctx, a, b, color, w, 12);
      const L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      const mid = s.from[0] !== 0 || s.from[1] !== 0;
      if (mid) text([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], 9, -5);
      else if (o.id === "p") text([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], (-(b[1] - a[1]) / L) * 6 - 4, 20);
      else if (o.id === "bhat") text(b, -6, -12);
      else text(b, ((b[0] - a[0]) / L) * 28 - 4, ((b[1] - a[1]) / L) * 28 + 5);
    } else {
      polyline(ctx, [a, b], color, w, o.dash);
      if (o.labelAtEnd) text(b, 6, 4);
      else if (emphasised) text([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], 8, 14);
    }
  } else if (s.type === "line") {
    polyline(ctx, [vw.toPx(-1e3 * vw.x1 * s.dir[0], -1e3 * vw.x1 * s.dir[1]), vw.toPx(1e3 * vw.x1 * s.dir[0], 1e3 * vw.x1 * s.dir[1])], color, w, o.dash);
  } else if (s.type === "arc") {
    const c = vw.toPx(0, 0);
    ctx.beginPath();
    ctx.strokeStyle = color;
    ctx.lineWidth = w;
    ctx.arc(c[0], c[1], s.radius, -s.from, -s.to, s.to > s.from);
    ctx.stroke();
    const m = (s.from + s.to) / 2;
    text([c[0] + Math.cos(m) * (s.radius + 12), c[1] - Math.sin(m) * (s.radius + 12)], -4, 5);
  } else if (s.type === "corner") {
    const c = vw.toPx(...s.at);
    const q = 11;
    const u: V2 = [c[0] + s.u[0] * q, c[1] - s.u[1] * q];
    const v: V2 = [c[0] + s.v[0] * q, c[1] - s.v[1] * q];
    polyline(ctx, [u, [u[0] + v[0] - c[0], u[1] + v[1] - c[1]], v], color, w);
  } else if (s.type === "ring") {
    const c = vw.toPx(...s.at);
    ctx.beginPath();
    ctx.arc(c[0], c[1], emphasised ? 9 : 7, 0, Math.PI * 2);
    ctx.fillStyle = bg;
    ctx.fill();
    ctx.lineWidth = 2.6;
    ctx.strokeStyle = color;
    ctx.stroke();
    text(c, 10, 20);
  } else if (s.type === "bracket") {
    const [a, b, nrm] = bracketPx(s, vw);
    if (emphasised) polyline(ctx, [a, b], withAlpha(color, 0.3), w + 9);
    polyline(ctx, [a, b], color, w);
    for (const e of [a, b]) polyline(ctx, [[e[0] - nrm[0] * 0.35, e[1] - nrm[1] * 0.35], [e[0] + nrm[0] * 0.35, e[1] + nrm[1] * 0.35]], color, w);
    text([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], nrm[0] - 4, nrm[1] + 5);
  } else if (s.type === "polygon") {
    ctx.beginPath();
    s.points.forEach((p, i) => (i ? ctx.lineTo(...vw.toPx(...p)) : ctx.moveTo(...vw.toPx(...p))));
    ctx.closePath();
    ctx.fillStyle = withAlpha(color, emphasised ? 0.3 : 0.16);
    ctx.fill();
    ctx.lineWidth = w;
    ctx.strokeStyle = color;
    ctx.stroke();
    if (o.label) text(vw.toPx(...s.points[s.points.length - 1]), 6, -4);
  } else if (s.type === "strokes") {
    ctx.beginPath();
    ctx.lineWidth = w;
    ctx.strokeStyle = color;
    if (o.dash) ctx.setLineDash(o.dash);
    for (const [x1, y1, x2, y2] of s.segs) {
      ctx.moveTo(...vw.toPx(x1, y1));
      ctx.lineTo(...vw.toPx(x2, y2));
    }
    ctx.stroke();
  } else {
    for (const [x, y] of s.pairs) {
      const a = vw.toPx(...x);
      const b = vw.toPx(...y);
      polyline(ctx, [a, b], withAlpha(color, emphasised ? 0.6 : 0.3), 1, [2, 3]);
      ctx.fillStyle = withAlpha(color, 0.45);
      ctx.fillRect(a[0] - 1.5, a[1] - 1.5, 3, 3);
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(b[0], b[1], 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

/**
 * Canvas 2D view of a list of VisualObjects, linked to the shared symbol focus.
 * Draggable tips are real buttons laid over the canvas, so they work with touch, mouse and arrow keys.
 */
export function VectorCanvas({
  objects,
  handles = [],
  extent,
  reveal,
  showGrid = true,
  ariaLabel,
  caption,
  canvasRef,
  className = "h-full",
}: {
  objects: VisualObject[];
  handles?: CanvasHandle[];
  extent: number;
  /** When given, only these object ids are drawn. */
  reveal?: string[] | null;
  showGrid?: boolean;
  ariaLabel: string;
  caption?: string;
  canvasRef?: RefObject<HTMLCanvasElement | null>;
  className?: string;
}) {
  const { active, activeObjects, hover, setHover, select, selected } = useSymbolFocus();
  const box = useRef<HTMLDivElement>(null);
  // the view must not rescale under the pointer while a tip is being dragged
  const [frozen, setFrozen] = useState<number | null>(null);
  const ext = frozen ?? extent;
  const shown = reveal ? objects.filter((o) => reveal.includes(o.id)) : objects;

  const { ref, size } = useCanvas((ctx, { w, h }) => {
    const pal = readPalette();
    const roles = readRoles();
    const vw = makeView(domainFor(ext), w, h, true);
    ctx.fillStyle = pal.bg;
    ctx.fillRect(0, 0, w, h);
    if (showGrid) drawGrid(ctx, vw, pal, { labels: true });
    // a derivation step emphasises its object without fading the rest of the figure
    const anyActive = (hover !== null || selected !== null) && shown.some((o) => activeObjects.includes(o.id));
    for (const o of shown) {
      const on = activeObjects.includes(o.id);
      drawObject(ctx, vw, o, roles[o.role], on, anyActive && !on, pal.bg);
    }
    if (caption) label(ctx, caption, [14, 22], pal.inkDim, 12.5);
  });
  const setRef = (el: HTMLCanvasElement | null) => {
    ref.current = el;
    if (canvasRef) canvasRef.current = el;
  };
  const vw = size.w > 0 ? makeView(domainFor(ext), size.w, size.h, true) : null;

  const pick = (e: PointerEvent | React.MouseEvent) => {
    const r = box.current?.getBoundingClientRect();
    if (!r || !vw) return null;
    const o = hitTest(shown, vw, [e.clientX - r.left, e.clientY - r.top]);
    return o ? (o.symbol ?? o.id) : null;
  };
  const move = (h: CanvasHandle, e: PointerEvent) => {
    const r = box.current?.getBoundingClientRect();
    if (!r || !vw || h.locked) return;
    const st = snapStep(ext);
    const [x, y] = vw.toWorld(Math.min(r.width, Math.max(0, e.clientX - r.left)), Math.min(r.height, Math.max(0, e.clientY - r.top)));
    h.onMove([snapTo(x, st), snapTo(y, st)]);
  };
  const key = (h: CanvasHandle, e: KeyboardEvent) => {
    const d: Record<string, V2> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] };
    const v = d[e.key];
    if (!v) return;
    e.preventDefault();
    if (h.locked) return;
    const st = snapStep(ext) * (e.shiftKey ? 5 : 1);
    h.onMove([snapTo(h.at[0] + v[0] * st, st / 100), snapTo(h.at[1] + v[1] * st, st / 100)]);
  };

  return (
    <div ref={box} className={`relative w-full overflow-hidden ${className}`} data-active-symbol={active ?? ""}>
      <canvas
        ref={setRef}
        className="h-full w-full touch-pan-y"
        role="img"
        aria-label={ariaLabel}
        onPointerMove={(e) => setHover(pick(e))}
        onPointerLeave={() => setHover(null)}
        onClick={(e) => {
          const id = pick(e);
          select(id === selected ? null : id);
        }}
      />
      {vw &&
        handles.map((h) => {
          const [x, y] = vw.toPx(...h.at);
          return (
            <button
              key={h.id}
              type="button"
              aria-label={h.label}
              aria-disabled={h.locked || undefined}
              data-handle={h.id}
              className={`absolute z-10 h-9 w-9 -translate-x-1/2 -translate-y-1/2 touch-none rounded-full border-2 bg-transparent ${h.locked ? "cursor-not-allowed border-dashed opacity-60" : "cursor-grab active:cursor-grabbing"}`}
              style={{ left: x, top: y, borderColor: `color-mix(in srgb, ${ROLE_VAR[h.role]} 45%, transparent)` }}
              onPointerDown={(e) => {
                if (h.locked) return;
                e.currentTarget.setPointerCapture?.(e.pointerId);
                setFrozen(extent);
              }}
              onPointerMove={(e) => {
                if (frozen !== null) move(h, e);
              }}
              onPointerUp={() => setFrozen(null)}
              onPointerCancel={() => setFrozen(null)}
              onPointerEnter={() => setHover(h.id)}
              onPointerLeave={() => setHover(null)}
              onFocus={() => setHover(h.id)}
              onBlur={() => setHover(null)}
              onKeyDown={(e) => key(h, e)}
            />
          );
        })}
    </div>
  );
}
