"use client";
import { useRef, useState } from "react";
import { useT } from "@/i18n";
import { getExperiment } from "@/data/experiment-registry";
import { basisContent } from "@/data/learning/foundations2";
import { Workspace } from "@/components/studio/Workspace";
import { ExperimentControls, loadSavedParams, useSpaceToPlay } from "@/components/studio/ExperimentControls";
import { Note, Readout, Section, Segmented } from "@/components/controls";
import { Tex } from "@/components/learning/Tex";
import { useCanvas, usePlayback } from "@/components/visualizations/useCanvas";
import { arrow, drawGrid, label, makeView, polyline, readPalette, withAlpha } from "@/lib/renderers/canvas";
import { coordsInBasis, det2, fromColumns, type V2 } from "@/lib/linear-algebra/maps2d";
import { fmt } from "@/lib/math/numeric";

const meta = getExperiment("basis-change")!;
interface Params { b1: V2; b2: V2; v: V2 }
const DEFAULT: Params = { b1: [1, 0.5], b2: [-0.5, 1], v: [2, 1.5] };
const PRESETS: Record<string, Params> = {
  standard: { b1: [1, 0], b2: [0, 1], v: [2, 1.5] },
  skew: DEFAULT,
  nearly: { b1: [1, 0.5], b2: [1.1, 0.6], v: [2, 1.5] },
  dependent: { b1: [1, 0.5], b2: [2, 1], v: [2, 1.5] },
};
const dom: [number, number, number, number] = [-4, 4, -3, 3];
type Handle = "b1" | "b2" | "v";

export default function BasisChange() {
  const t = useT();
  const [p, setP] = useState<Params>(() => ({ ...DEFAULT, ...loadSavedParams<Params>("basis-change") }));
  const [morph, setMorph] = useState(1);
  const [showGrid, setShowGrid] = useState(true);
  const [showEq, setShowEq] = useState(true);
  const drag = useRef<Handle | null>(null);
  const centerRef = useRef<HTMLDivElement>(null);
  const pb = usePlayback((n) => {
    let end = false;
    setMorph((m) => {
      const x = m + n / 60;
      if (x >= 1) { end = true; return 1; }
      return x;
    });
    return !end;
  }, 60);
  useSpaceToPlay(pb.toggle);
  const B = fromColumns(p.b1, p.b2);
  const d = det2(B);
  const coords = coordsInBasis(p.b1, p.b2, p.v);
  const independent = Math.abs(d) > 1e-9;
  // animated basis: interpolate from the standard basis to (b1, b2)
  const lerp = (a: V2, b: V2): V2 => [a[0] + (b[0] - a[0]) * morph, a[1] + (b[1] - a[1]) * morph];
  const e1 = lerp([1, 0], p.b1), e2 = lerp([0, 1], p.b2);

  const { ref } = useCanvas((ctx, { w, h }) => {
    const pal = readPalette();
    const vw = makeView(dom, w, h, true);
    if (showGrid) drawGrid(ctx, vw, pal, { labels: true });
    // the lattice {i e1 + j e2}
    const N = 12;
    const lineCol = withAlpha(pal.gold.startsWith("#") ? pal.gold : "#D6B77A", 0.28);
    for (let i = -N; i <= N; i++) {
      polyline(ctx, [vw.toPx(i * e1[0] - N * e2[0], i * e1[1] - N * e2[1]), vw.toPx(i * e1[0] + N * e2[0], i * e1[1] + N * e2[1])], lineCol, 1);
      polyline(ctx, [vw.toPx(i * e2[0] - N * e1[0], i * e2[1] - N * e1[1]), vw.toPx(i * e2[0] + N * e1[0], i * e2[1] + N * e1[1])], lineCol, 1);
    }
    const O = vw.toPx(0, 0);
    if (coords && morph >= 1) {
      const a: V2 = [coords[0] * p.b1[0], coords[0] * p.b1[1]];
      arrow(ctx, O, vw.toPx(a[0], a[1]), withAlpha(pal.c2.startsWith("#") ? pal.c2 : "#7aa", 0.8), 2);
      arrow(ctx, vw.toPx(a[0], a[1]), vw.toPx(p.v[0], p.v[1]), withAlpha(pal.c3.startsWith("#") ? pal.c3 : "#a7a", 0.8), 2);
      label(ctx, `${fmt(coords[0], 3)}·b₁`, vw.toPx(a[0] / 2 + 0.1, a[1] / 2 - 0.25), pal.c2, 12);
      label(ctx, `${fmt(coords[1], 3)}·b₂`, vw.toPx((a[0] + p.v[0]) / 2 + 0.1, (a[1] + p.v[1]) / 2), pal.c3, 12);
    }
    arrow(ctx, O, vw.toPx(e1[0], e1[1]), pal.c2, 3);
    arrow(ctx, O, vw.toPx(e2[0], e2[1]), pal.c3, 3);
    arrow(ctx, O, vw.toPx(p.v[0], p.v[1]), pal.ink, 2.5);
    label(ctx, "b₁", vw.toPx(e1[0] + 0.1, e1[1] + 0.12), pal.c2, 14);
    label(ctx, "b₂", vw.toPx(e2[0] + 0.1, e2[1] + 0.12), pal.c3, 14);
    label(ctx, "v", vw.toPx(p.v[0] + 0.1, p.v[1] + 0.12), pal.ink, 14);
    if (!independent) {
      const dir = Math.hypot(...p.b1) > 1e-9 ? p.b1 : p.b2;
      const n = Math.hypot(...dir) || 1;
      polyline(ctx, [vw.toPx((-10 * dir[0]) / n, (-10 * dir[1]) / n), vw.toPx((10 * dir[0]) / n, (10 * dir[1]) / n)], pal.danger, 2, [6, 4]);
    }
    if (showEq) label(ctx, `det B = ${fmt(d, 4)}   ${independent ? "independent: span = ℝ²" : "dependent: span is a line"}`, [14, 22], pal.ink, 13);
  });

  const onPointer = (e: React.PointerEvent<HTMLCanvasElement>, type: "down" | "move" | "up") => {
    const c = e.currentTarget;
    const rc = c.getBoundingClientRect();
    const vw = makeView(dom, rc.width, rc.height, true);
    const [x, y] = vw.toWorld(e.clientX - rc.left, e.clientY - rc.top);
    const snap = (q: number) => Math.round(q * 20) / 20;
    if (type === "down") {
      const ds = (["b1", "b2", "v"] as Handle[]).map((k) => [k, Math.hypot(x - p[k][0], y - p[k][1])] as const);
      drag.current = ds.reduce((a, b) => (b[1] < a[1] ? b : a))[0];
      c.setPointerCapture(e.pointerId);
      setMorph(1);
    } else if (type === "move" && drag.current) {
      const k = drag.current;
      setP((q) => ({ ...q, [k]: [snap(x), snap(y)] }));
    } else if (type === "up") drag.current = null;
  };

  return (
    <Workspace
      meta={meta}
      centerRef={centerRef}
      center={<canvas ref={ref} className="h-full w-full touch-none" onPointerDown={(e) => onPointer(e, "down")} onPointerMove={(e) => onPointer(e, "move")} onPointerUp={(e) => onPointer(e, "up")} role="img" aria-label="Basis vectors b1, b2, the lattice they generate and a vector v. Drag any tip." />}
      right={
        <>
          <Section title={t({ en: "Basis (drag the tips)", zh: "基（拖动箭头）" })}>
            <Segmented ariaLabel="Preset" value={(Object.keys(PRESETS).find((k) => JSON.stringify(PRESETS[k]) === JSON.stringify(p)) ?? "") as string} options={[
              { value: "standard", label: t({ en: "Standard", zh: "标准" }) },
              { value: "skew", label: t({ en: "Skewed", zh: "斜交" }) },
              { value: "nearly", label: t({ en: "Nearly parallel", zh: "近乎平行" }) },
              { value: "dependent", label: t({ en: "Dependent", zh: "线性相关" }) },
            ]} onChange={(k) => { setP(PRESETS[k]); setMorph(0); pb.setPlaying(true); }} />
            <div className="text-[13px]">
              <Tex math={`B = \\begin{bmatrix} ${fmt(p.b1[0], 3)} & ${fmt(p.b2[0], 3)} \\\\ ${fmt(p.b1[1], 3)} & ${fmt(p.b2[1], 3)} \\end{bmatrix},\\quad v = \\begin{bmatrix} ${fmt(p.v[0], 3)} \\\\ ${fmt(p.v[1], 3)} \\end{bmatrix}`} />
            </div>
          </Section>
          <Section title={t({ en: "Coordinates of v", zh: "v 的坐标" })}>
            {coords ? (
              <div className="text-[13px]"><Tex math={`c = B^{-1}v = \\begin{bmatrix} ${fmt(coords[0], 4)} \\\\ ${fmt(coords[1], 4)} \\end{bmatrix}`} /></div>
            ) : (
              <Note tone="warn">{t({ en: "b₁ and b₂ are linearly dependent (det B = 0). They span only the dashed line, so most vectors have no coordinates, and those on the line have infinitely many.", zh: "b₁ 与 b₂ 线性相关（det B = 0），只张成虚线，所以大多数向量没有坐标，而线上的向量有无穷多组坐标。" })}</Note>
            )}
            <Readout rows={[
              ["det B", fmt(d, 5)],
              [t({ en: "independent?", zh: "线性无关？" }), independent ? t({ en: "yes", zh: "是" }) : t({ en: "no", zh: "否" })],
              [t({ en: "check ‖Bc − v‖", zh: "检验 ‖Bc − v‖" }), coords ? fmt(Math.hypot(coords[0] * p.b1[0] + coords[1] * p.b2[0] - p.v[0], coords[0] * p.b1[1] + coords[1] * p.b2[1] - p.v[1]), 2) : "—"],
            ]} />
            {independent && Math.abs(d) < 0.1 && <Note tone="warn">{t({ en: "Nearly dependent: small changes in v cause large changes in c (ill-conditioned).", zh: "近乎相关：v 的微小变化会导致 c 的巨大变化（病态）。" })}</Note>}
          </Section>
        </>
      }
      controls={
        <ExperimentControls
          experimentId="basis-change"
          title={t(meta.title)}
          playback={{ ...pb, restart: () => { setMorph(0); pb.setPlaying(true); }, stepForward: () => setMorph((m) => Math.min(1, m + 0.1)), stepBack: () => setMorph((m) => Math.max(0, m - 0.1)), canBack: morph > 0, clock: `${Math.round(morph * 100)}%` }}
          onReset={() => { setP(DEFAULT); setMorph(1); }}
          onRandomize={() => setP({ b1: [Number((Math.random() * 3 - 1.5).toFixed(1)), Number((Math.random() * 3 - 1.5).toFixed(1))], b2: [Number((Math.random() * 3 - 1.5).toFixed(1)), Number((Math.random() * 3 - 1.5).toFixed(1))], v: p.v })}
          toggles={{ grid: [showGrid, setShowGrid], equations: [showEq, setShowEq] }}
          fullscreenRef={centerRef}
          canvasRef={ref}
          getState={() => ({ ...p, det: d, coordinates: coords })}
        />
      }
      learning={basisContent}
    />
  );
}
