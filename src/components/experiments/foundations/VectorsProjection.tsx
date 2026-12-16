"use client";
import { useMemo, useRef, useState } from "react";
import { useT } from "@/i18n";
import { getExperiment } from "@/data/experiment-registry";
import { projectionContent } from "@/data/learning/foundations";
import { Workspace } from "@/components/studio/Workspace";
import { ExperimentControls, loadSavedParams, useSpaceToPlay } from "@/components/studio/ExperimentControls";
import { Note, Readout, Section } from "@/components/controls";
import { Tex } from "@/components/learning/Tex";
import { LineChart } from "@/components/visualizations/LineChart";
import { useCanvas, usePlayback } from "@/components/visualizations/useCanvas";
import { arrow, drawGrid, label, makeView, polyline, readPalette } from "@/lib/renderers/canvas";
import { fmt } from "@/lib/math/numeric";

const meta = getExperiment("vectors-projection")!;
type V = [number, number];

export default function VectorsProjection() {
  const t = useT();
  const saved = loadSavedParams<{ u: V; v: V }>("vectors-projection");
  const [u, setU] = useState<V>(saved?.u ?? [2.5, 0.8]);
  const [v, setV] = useState<V>(saved?.v ?? [1.2, 2]);
  const [showGrid, setShowGrid] = useState(true);
  const [showEq, setShowEq] = useState(true);
  const [showTrails, setShowTrails] = useState(true);
  const drag = useRef<"u" | "v" | null>(null);
  const centerRef = useRef<HTMLDivElement>(null);
  const uu = u[0] * u[0] + u[1] * u[1];
  const uv = u[0] * v[0] + u[1] * v[1];
  const alpha = uu > 0 ? uv / uu : NaN;
  const p: V = [alpha * u[0], alpha * u[1]];
  const r: V = [v[0] - p[0], v[1] - p[1]];
  const nu = Math.sqrt(uu);
  const nv = Math.hypot(v[0], v[1]);
  const theta = Math.acos(Math.max(-1, Math.min(1, uv / (nu * nv || 1))));
  const pb = usePlayback((n) => {
    setV((q) => {
      const a = Math.atan2(q[1], q[0]) + n * 0.01;
      const m = Math.hypot(q[0], q[1]);
      return [m * Math.cos(a), m * Math.sin(a)];
    });
  }, 60);
  useSpaceToPlay(pb.toggle);
  const curve = useMemo(() => {
    const xs = Array.from({ length: 73 }, (_, i) => i * 5);
    return { xs, ys: xs.map((d) => nu * nv * Math.cos((d * Math.PI) / 180 - Math.atan2(u[1], u[0]))) };
  }, [nu, nv, u]);
  const dom: [number, number, number, number] = [-4, 4, -4, 4];
  const { ref } = useCanvas((ctx, { w, h }) => {
    const pal = readPalette();
    const vw = makeView(dom, w, h, true);
    if (showGrid) drawGrid(ctx, vw, pal, { labels: true });
    const O = vw.toPx(0, 0);
    polyline(ctx, [vw.toPx(-u[0] * 10, -u[1] * 10), vw.toPx(u[0] * 10, u[1] * 10)], pal.line, 1, [5, 5]);
    if (showTrails) {
      polyline(ctx, [vw.toPx(v[0], v[1]), vw.toPx(p[0], p[1])], pal.c3, 1.4, [4, 4]);
      // right-angle marker
      const s = 0.18;
      const un: V = [u[0] / nu, u[1] / nu];
      const rn = Math.hypot(r[0], r[1]);
      if (rn > 0.05) {
        const rr: V = [r[0] / rn, r[1] / rn];
        polyline(ctx, [vw.toPx(p[0] - un[0] * s * Math.sign(alpha || 1), p[1] - un[1] * s * Math.sign(alpha || 1)), vw.toPx(p[0] - un[0] * s * Math.sign(alpha || 1) + rr[0] * s, p[1] - un[1] * s * Math.sign(alpha || 1) + rr[1] * s), vw.toPx(p[0] + rr[0] * s, p[1] + rr[1] * s)], pal.c3, 1);
      }
    }
    arrow(ctx, O, vw.toPx(p[0], p[1]), pal.gold, 3);
    arrow(ctx, O, vw.toPx(u[0], u[1]), pal.c2, 2.2);
    arrow(ctx, O, vw.toPx(v[0], v[1]), pal.ink, 2.2);
    label(ctx, "u", vw.toPx(u[0] + 0.1, u[1] + 0.1), pal.c2, 14);
    label(ctx, "v", vw.toPx(v[0] + 0.1, v[1] + 0.1), pal.ink, 14);
    label(ctx, "proj_u v", vw.toPx(p[0] + 0.1, p[1] - 0.3), pal.gold, 12);
    if (showEq) label(ctx, `uᵀv = ${fmt(uv)}   θ = ${((theta * 180) / Math.PI).toFixed(1)}°`, [14, 22], pal.ink, 13);
  });
  const onPointer = (e: React.PointerEvent<HTMLCanvasElement>, type: "down" | "move" | "up") => {
    const c = e.currentTarget;
    const rc = c.getBoundingClientRect();
    const vw = makeView(dom, rc.width, rc.height, true);
    const [x, y] = vw.toWorld(e.clientX - rc.left, e.clientY - rc.top);
    if (type === "down") {
      const du = Math.hypot(x - u[0], y - u[1]);
      const dv = Math.hypot(x - v[0], y - v[1]);
      drag.current = du < dv ? "u" : "v";
      c.setPointerCapture(e.pointerId);
      (drag.current === "u" ? setU : setV)([x, y]);
    } else if (type === "move" && drag.current) (drag.current === "u" ? setU : setV)([Number(x.toFixed(2)), Number(y.toFixed(2))]);
    else if (type === "up") drag.current = null;
  };
  return (
    <Workspace
      meta={meta}
      centerRef={centerRef}
      center={<canvas ref={ref} className="h-full w-full touch-none" onPointerDown={(e) => onPointer(e, "down")} onPointerMove={(e) => onPointer(e, "move")} onPointerUp={(e) => onPointer(e, "up")} role="img" aria-label="Vectors u and v with the projection of v onto u. Drag the tips." />}
      right={
        <>
          <Section title={t({ en: "Vectors (drag tips)", zh: "向量（拖动箭头）" })}>
            <Readout
              rows={[
                ["u", `(${fmt(u[0], 2)}, ${fmt(u[1], 2)})`],
                ["v", `(${fmt(v[0], 2)}, ${fmt(v[1], 2)})`],
                ["uᵀv", fmt(uv, 4)],
                ["‖u‖, ‖v‖", `${fmt(nu)}, ${fmt(nv)}`],
                ["cos θ", fmt(uv / (nu * nv || 1), 4)],
                ["θ", `${((theta * 180) / Math.PI).toFixed(2)}°`],
                ["α = uᵀv / uᵀu", fmt(alpha, 4)],
                ["p = αu", `(${fmt(p[0])}, ${fmt(p[1])})`],
                ["r = v − p", `(${fmt(r[0])}, ${fmt(r[1])})`],
                ["uᵀr", fmt(u[0] * r[0] + u[1] * r[1], 2)],
              ]}
            />
            <Tex display math={"\\operatorname{proj}_u v = \\frac{u^\\top v}{u^\\top u}\\,u"} />
            {uu < 1e-9 && <Note tone="warn">{t({ en: "u = 0: projection is undefined.", zh: "u = 0：投影无定义。" })}</Note>}
          </Section>
        </>
      }
      controls={
        <ExperimentControls
          experimentId="vectors-projection"
          title={t(meta.title)}
          playback={{ ...pb, restart: () => setV([1.2, 2]), stepForward: () => setV(([a, b]) => [a * Math.cos(0.1) - b * Math.sin(0.1), a * Math.sin(0.1) + b * Math.cos(0.1)]), stepBack: () => setV(([a, b]) => [a * Math.cos(-0.1) - b * Math.sin(-0.1), a * Math.sin(-0.1) + b * Math.cos(-0.1)]), canBack: true, clock: t({ en: "rotate v", zh: "旋转 v" }) }}
          onReset={() => {
            setU([2.5, 0.8]);
            setV([1.2, 2]);
          }}
          onRandomize={() => {
            setU([Number((Math.random() * 6 - 3).toFixed(2)), Number((Math.random() * 6 - 3).toFixed(2))]);
            setV([Number((Math.random() * 6 - 3).toFixed(2)), Number((Math.random() * 6 - 3).toFixed(2))]);
          }}
          toggles={{ grid: [showGrid, setShowGrid], equations: [showEq, setShowEq], trails: [showTrails, setShowTrails] }}
          fullscreenRef={centerRef}
          canvasRef={ref}
          getState={() => ({ u, v, dot: uv, projection: p })}
        />
      }
      below={
        <div>
          <h3 className="mb-1 text-[13px] text-ink">{t({ en: "uᵀv as v rotates (‖v‖ fixed)", zh: "v 旋转时的 uᵀv（‖v‖ 固定）" })}</h3>
          <LineChart ariaLabel="Dot product versus angle of v" series={[{ label: "uᵀv", values: curve.ys, xs: curve.xs, color: "gold" }]} marker={((Math.atan2(v[1], v[0]) * 180) / Math.PI + 360) % 360} xLabel="angle of v (°)" />
        </div>
      }
      learning={projectionContent}
    />
  );
}
