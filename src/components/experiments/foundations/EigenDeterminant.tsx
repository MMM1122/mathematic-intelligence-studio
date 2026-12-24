"use client";
import { useMemo, useRef, useState } from "react";
import { useT } from "@/i18n";
import { getExperiment } from "@/data/experiment-registry";
import { eigenContent } from "@/data/learning/foundations2";
import { Workspace } from "@/components/studio/Workspace";
import { ExperimentControls, loadSavedParams, useSpaceToPlay } from "@/components/studio/ExperimentControls";
import { Note, Readout, Section, Select, Slider, Toggle } from "@/components/controls";
import { Tex } from "@/components/learning/Tex";
import { useStepper, currentStep } from "@/components/reasoning/DerivationStepper";
import { SymbolFocusScope, useFocusState } from "@/components/reasoning/focus";
import { ReasoningSection } from "@/components/reasoning/ReasoningSection";
import { readRoles } from "@/components/reasoning/roles";
import { EIGEN_FORMULAS, EIGEN_SYMBOLS, eigenDerivation, eigenEquations, eigenValues } from "@/data/reasoning/eigen";
import { hitTest, type VisualObject } from "@/lib/reasoning/scene";
import { useCanvas, usePlayback } from "@/components/visualizations/useCanvas";
import { arrow, drawGrid, label, makeView, polyline, readPalette, withAlpha } from "@/lib/renderers/canvas";
import { apply, det2, eig2, inv2, mul, norms2, rank2, trace2, type M2, type V2 } from "@/lib/linear-algebra/maps2d";
import { fmt } from "@/lib/math/numeric";

const meta = getExperiment("eigen-determinant")!;
interface Params { A: M2; A2: M2; product: boolean }
const DEFAULT: Params = { A: [[2, 1], [1, 1.5]], A2: [[0, -1], [1, 0]], product: false };
const PRESETS: Record<string, M2> = {
  symmetric: [[2, 1], [1, 1.5]],
  shear: [[1, 1], [0, 1]],
  rotation: [[0.866, -0.5], [0.5, 0.866]],
  reflection: [[1, 0], [0, -1]],
  projection: [[1, 0], [0, 0]],
  collapse: [[1, 2], [0.5, 1]],
  zero: [[0, 0], [0, 0]],
};
const dom: [number, number, number, number] = [-4, 4, -3, 3];
const lerp = (I: M2, A: M2, s: number): M2 => [[I[0][0] + (A[0][0] - I[0][0]) * s, I[0][1] + (A[0][1] - I[0][1]) * s], [I[1][0] + (A[1][0] - I[1][0]) * s, I[1][1] + (A[1][1] - I[1][1]) * s]];
const I2: M2 = [[1, 0], [0, 1]];

export default function EigenDeterminant() {
  const t = useT();
  const [p, setP] = useState<Params>(() => ({ ...DEFAULT, ...loadSavedParams<Params>("eigen-determinant") }));
  const [phase, setPhase] = useState(1); // 0..1 (single) or 0..2 (product: A2 first, then A1)
  const [showGrid, setShowGrid] = useState(true);
  const [showEq, setShowEq] = useState(true);
  const [showTrails, setShowTrails] = useState(true);
  const centerRef = useRef<HTMLDivElement>(null);
  const end = p.product ? 2 : 1;
  const pb = usePlayback((n) => {
    let stop = false;
    setPhase((x) => {
      const y = x + n / 60;
      if (y >= end) { stop = true; return end; }
      return y;
    });
    return !stop;
  }, 60);
  useSpaceToPlay(pb.toggle);
  const total: M2 = useMemo(() => (p.product ? mul(p.A, p.A2) : p.A), [p]);
  const cur: M2 = p.product ? (phase <= 1 ? lerp(I2, p.A2, phase) : mul(lerp(I2, p.A, phase - 1), p.A2)) : lerp(I2, p.A, phase);
  const E = eig2(total);
  const N = norms2(total);
  const setA = (key: "A" | "A2", i: number, j: number, v: number) => setP((q) => {
    const M = q[key].map((r) => r.slice()) as M2;
    M[i][j] = v;
    return { ...q, [key]: M };
  });

  const values = useMemo(() => eigenValues(total), [total]);
  const derivation = useMemo(() => eigenDerivation(total), [total]);
  const stepper = useStepper(derivation.id, derivation.steps.length);
  const focus = useFocusState({ registry: EIGEN_SYMBOLS, values, guide: currentStep(derivation, stepper)?.focus });
  const lit = (id: string) => focus.activeObjects.includes(id);

  /** Symbol under the pointer: an eigen-direction, or the image of the unit square. */
  const symbolAt = (e: React.MouseEvent<HTMLCanvasElement>): string | null => {
    const rc = e.currentTarget.getBoundingClientRect();
    const vw = makeView(dom, rc.width, rc.height, true);
    const px: V2 = [e.clientX - rc.left, e.clientY - rc.top];
    const lines: VisualObject[] = E.kind === "real" ? E.vectors.flatMap((v, i) => (v ? [{ id: `eig${i + 1}`, role: "a" as const, shape: { type: "line" as const, dir: v } }] : [])) : [];
    if (hitTest(lines, vw, px, 7)) return "v";
    const back = inv2(cur);
    if (!back) return null;
    const [x, y] = apply(back, vw.toWorld(...px));
    return x >= 0 && x <= 1 && y >= 0 && y <= 1 ? "det" : null;
  };

  const { ref } = useCanvas((ctx, { w, h }) => {
    const pal = readPalette();
    const roles = readRoles();
    const vw = makeView(dom, w, h, true);
    if (showGrid) drawGrid(ctx, vw, pal, { labels: true });
    const tr = (x: number, y: number) => { const q = apply(cur, [x, y]); return vw.toPx(q[0], q[1]); };
    // transformed integer grid
    const gl = withAlpha(pal.sage.startsWith("#") ? pal.sage : "#A8C3AE", 0.35);
    for (let i = -6; i <= 6; i++) {
      polyline(ctx, [tr(i, -6), tr(i, 6)], gl, 1);
      polyline(ctx, [tr(-6, i), tr(6, i)], gl, 1);
    }
    // unit square → parallelogram (signed area = det)
    const sq = [tr(0, 0), tr(1, 0), tr(1, 1), tr(0, 1)];
    ctx.fillStyle = withAlpha(roles.transform, lit("cell") ? 0.45 : det2(cur) >= 0 ? 0.22 : 0.1);
    ctx.beginPath();
    sq.forEach((q, i) => (i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1])));
    ctx.closePath();
    ctx.fill();
    polyline(ctx, [...sq, sq[0]], roles.transform, lit("cell") ? 3 : 1.5);
    ctx.fillStyle = roles.transform;
    ctx.beginPath();
    ctx.arc(sq[1][0], sq[1][1], 4, 0, Math.PI * 2);
    ctx.fill();
    // unit circle → ellipse, and a fan of tracked vectors
    const circ: [number, number][] = [];
    for (let k = 0; k <= 120; k++) circ.push(tr(Math.cos((k / 120) * 2 * Math.PI), Math.sin((k / 120) * 2 * Math.PI)));
    polyline(ctx, circ, pal.inkDim, 1.2, [4, 3]);
    if (showTrails)
      for (let k = 0; k < 16; k++) {
        const a = (k / 16) * 2 * Math.PI;
        arrow(ctx, vw.toPx(0, 0), tr(Math.cos(a), Math.sin(a)), withAlpha(pal.ink.startsWith("#") ? pal.ink : "#ddd", 0.45), 1.2, 6);
      }
    // eigen-directions of the full map
    if (E.kind === "real")
      E.vectors.forEach((v, i) => {
        if (!v) return;
        polyline(ctx, [vw.toPx(-8 * v[0], -8 * v[1]), vw.toPx(8 * v[0], 8 * v[1])], i ? roles.projection : roles.a, lit(`eig${i + 1}`) ? 3 : 1.5, [8, 5]);
        const img: V2 = apply(cur, v);
        arrow(ctx, vw.toPx(0, 0), vw.toPx(img[0], img[1]), i ? roles.projection : roles.a, lit(`eig${i + 1}`) ? 5 : 3);
        label(ctx, `λ${i ? "₂" : "₁"} = ${fmt(E.values[i], 3)}`, vw.toPx(img[0] + 0.1, img[1] + 0.15), i ? roles.projection : roles.a, 12);
      });
    if (showEq) {
      label(ctx, `det = ${fmt(det2(cur), 4)}   (area of the shaded parallelogram${det2(cur) < 0 ? ", orientation flipped" : ""})`, [14, 22], pal.ink, 13);
      if (p.product) label(ctx, phase <= 1 ? "applying A₂ first" : "then A₁ (total A₁A₂)", [14, 42], pal.inkDim, 12);
    }
  });

  const matrixEditor = (key: "A" | "A2", name: string) => (
    <div className="grid grid-cols-2 gap-x-3">
      {[0, 1].flatMap((i) => [0, 1].map((j) => (
        <Slider key={`${i}${j}`} label={`${name}_{${i + 1}${j + 1}}`} tex value={p[key][i][j]} min={-3} max={3} step={0.05} onChange={(v) => setA(key, i, j, v)} />
      )))}
    </div>
  );

  return (
    <SymbolFocusScope api={focus}>
    <Workspace
      meta={meta}
      centerRef={centerRef}
      center={<canvas ref={ref} className="h-full w-full" onPointerMove={(e) => focus.setHover(symbolAt(e))} onPointerLeave={() => focus.setHover(null)} onClick={(e) => focus.select(symbolAt(e))} role="img" aria-label="The plane transformed by a 2×2 matrix: grid, unit square, unit circle and eigen-directions" />}
      right={
        <>
          <Section title={t({ en: "Matrix", zh: "矩阵" })}>
            <Select label={t({ en: "Preset A", zh: "预设 A" })} value={(Object.keys(PRESETS).find((k) => JSON.stringify(PRESETS[k]) === JSON.stringify(p.A)) ?? "custom") as string} options={[
              { value: "custom", label: t({ en: "custom", zh: "自定义" }) },
              ...Object.keys(PRESETS).map((k) => ({ value: k, label: k })),
            ]} onChange={(k) => { if (k !== "custom") { setP((q) => ({ ...q, A: PRESETS[k] })); setPhase(0); pb.setPlaying(true); } }} />
            {matrixEditor("A", "a")}
            <Toggle label={t({ en: "Compose with a second matrix A₂ (show A₁A₂)", zh: "与第二个矩阵 A₂ 复合（显示 A₁A₂）" })} checked={p.product} onChange={(product) => { setP((q) => ({ ...q, product })); setPhase(0); }} />
            {p.product && matrixEditor("A2", "b")}
          </Section>
          <Section title={t({ en: "Properties of the full map", zh: "完整映射的性质" })}>
            <div className="overflow-x-auto text-[12.5px]">
              <Tex math={`${p.product ? "A_1A_2" : "A"} = \\begin{bmatrix} ${fmt(total[0][0], 3)} & ${fmt(total[0][1], 3)} \\\\ ${fmt(total[1][0], 3)} & ${fmt(total[1][1], 3)} \\end{bmatrix}`} />
            </div>
            <Readout rows={[
              ["det", fmt(det2(total), 5)],
              ["trace", fmt(trace2(total), 5)],
              [t({ en: "rank", zh: "秩" }), rank2(total)],
              [t({ en: "eigenvalues", zh: "特征值" }), E.kind === "real" ? `${fmt(E.values[0], 4)}, ${fmt(E.values[1], 4)}` : `${fmt(E.re, 4)} ± ${fmt(E.im, 4)}i`],
              ["‖A‖₂ = σ_max", fmt(N.spectral, 4)],
              ["‖A‖_F", fmt(N.frobenius, 4)],
            ]} />
            {E.kind === "complex" && <Note>{t({ en: "Complex eigenvalues: the map contains a rotation, so no real direction stays on its own line.", zh: "复特征值：映射包含旋转，因此没有实方向保持在自身直线上。" })}</Note>}
            {E.kind === "real" && E.defective && <Note>{t({ en: "Repeated eigenvalue with only one eigen-direction: the matrix is defective (not diagonalisable).", zh: "重特征值但只有一个特征方向：矩阵是亏损的（不可对角化）。" })}</Note>}
            {rank2(total) < 2 && <Note tone="warn">{t({ en: "det = 0: the plane collapses onto a line (rank 1) or a point (rank 0). Information is lost, so the map has no inverse.", zh: "det = 0：平面坍缩到一条直线（秩 1）或一点（秩 0）。信息丢失，映射不可逆。" })}</Note>}
            {p.product && <Readout rows={[["det A₁ · det A₂", fmt(det2(p.A) * det2(p.A2), 5)], [t({ en: "A₁A₂ = A₂A₁ ?", zh: "A₁A₂ = A₂A₁ ?" }), JSON.stringify(mul(p.A, p.A2).flat().map((x) => x.toFixed(6))) === JSON.stringify(mul(p.A2, p.A).flat().map((x) => x.toFixed(6))) ? t({ en: "yes", zh: "是" }) : t({ en: "no", zh: "否" })]]} />}
          </Section>
        </>
      }
      controls={
        <ExperimentControls
          experimentId="eigen-determinant"
          title={t(meta.title)}
          playback={{ ...pb, restart: () => { setPhase(0); pb.setPlaying(true); }, stepForward: () => setPhase((x) => Math.min(end, x + 0.1)), stepBack: () => setPhase((x) => Math.max(0, x - 0.1)), canBack: phase > 0, clock: `t = ${phase.toFixed(2)}` }}
          onReset={() => { setP(DEFAULT); setPhase(1); }}
          onRandomize={() => setP((q) => ({ ...q, A: [[0, 1].map(() => Number((Math.random() * 4 - 2).toFixed(2))), [0, 1].map(() => Number((Math.random() * 4 - 2).toFixed(2)))] as M2 }))}
          toggles={{ grid: [showGrid, setShowGrid], equations: [showEq, setShowEq], trails: [showTrails, setShowTrails] }}
          fullscreenRef={centerRef}
          canvasRef={ref}
          getState={() => ({ ...p, total, det: det2(total), rank: rank2(total), eigen: E, norms: N })}
        />
      }
      below={<ReasoningSection formulas={EIGEN_FORMULAS} blocks={eigenEquations(total)} derivation={derivation} stepper={stepper} />}
      learning={eigenContent}
    />
    </SymbolFocusScope>
  );
}
