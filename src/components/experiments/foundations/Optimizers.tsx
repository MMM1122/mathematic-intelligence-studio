"use client";
import { useMemo, useRef, useState } from "react";
import { useT } from "@/i18n";
import { getExperiment } from "@/data/experiment-registry";
import { optimizersContent } from "@/data/learning/foundations2";
import { Workspace } from "@/components/studio/Workspace";
import { ExperimentControls, loadSavedParams, useSpaceToPlay } from "@/components/studio/ExperimentControls";
import { Note, Readout, Section, Segmented, Slider, Toggle } from "@/components/controls";
import { Tex } from "@/components/learning/Tex";
import { LineChart } from "@/components/visualizations/LineChart";
import { useCanvas, usePlayback } from "@/components/visualizations/useCanvas";
import { contourSegments, dot, drawGrid, label, makeView, polyline, readPalette, withAlpha, type Palette } from "@/lib/renderers/canvas";
import { ROSENBROCK, initState, makeRegression, regressionOptimum, step, type Constraint, type Method, type OptState, type ProblemId, type V2 } from "@/lib/optimization/optimizers";
import { createRng, type Rng } from "@/lib/math/random";
import { fmt } from "@/lib/math/numeric";

const meta = getExperiment("optimizers")!;
const METHODS: Method[] = ["gd", "sgd", "momentum", "newton"];
const COLOR: Record<Method, keyof Palette> = { gd: "gold", sgd: "c2", momentum: "c3", newton: "c5" };
const NAME: Record<Method, string> = { gd: "GD", sgd: "SGD", momentum: "Momentum", newton: "Newton" };
interface Params { problem: ProblemId; on: Record<Method, boolean>; lr: number; batch: number; beta: number; damping: number; newtonEta: number; constraint: Constraint; radius: number; seed: number; start: V2 }
const DEFAULT: Params = { problem: "regression", on: { gd: true, sgd: true, momentum: false, newton: true }, lr: 0.1, batch: 4, beta: 0.8, damping: 0, newtonEta: 1, constraint: "none", radius: 1, seed: 5, start: [3.5, 2.5] };

export default function Optimizers() {
  const t = useT();
  const [p, setP] = useState<Params>(() => ({ ...DEFAULT, ...loadSavedParams<Params>("optimizers") }));
  const set = (q: Partial<Params>) => { setP((o) => ({ ...o, ...q })); reset({ ...p, ...q }); };
  const [showGrid, setShowGrid] = useState(true);
  const [showEq, setShowEq] = useState(true);
  const [showTrails, setShowTrails] = useState(true);
  const centerRef = useRef<HTMLDivElement>(null);
  const P = useMemo(() => (p.problem === "regression" ? makeRegression(p.seed) : ROSENBROCK), [p.problem, p.seed]);
  const opt = useMemo<V2>(() => (P.id === "regression" ? regressionOptimum(P) : [1, 1]), [P]);
  const rngs = useRef<Record<Method, Rng>>({ gd: createRng(1), sgd: createRng(p.seed), momentum: createRng(1), newton: createRng(1) });
  const [states, setStates] = useState<Record<Method, OptState>>(() => Object.fromEntries(METHODS.map((m) => [m, initState(P, p.start)])) as Record<Method, OptState>);
  function reset(q: Params = p) {
    const Pq = q.problem === "regression" ? makeRegression(q.seed) : ROSENBROCK;
    rngs.current = { gd: createRng(1), sgd: createRng(q.seed), momentum: createRng(1), newton: createRng(1) };
    setStates(Object.fromEntries(METHODS.map((m) => [m, initState(Pq, q.start)])) as Record<Method, OptState>);
  }
  const advance = (n: number) =>
    setStates((S) => {
      const out = { ...S };
      for (const m of METHODS) {
        if (!p.on[m]) continue;
        let s = out[m];
        for (let i = 0; i < n; i++) s = step(P, s, { method: m, lr: m === "newton" ? p.newtonEta : p.lr, beta: p.beta, batch: p.batch, damping: p.damping, constraint: p.constraint, radius: p.radius }, rngs.current[m]);
        out[m] = s;
      }
      return out;
    });
  const pb = usePlayback((n) => {
    advance(n);
    return Object.values(states)[0].t < 3000;
  }, 15);
  useSpaceToPlay(pb.toggle);

  const levels = useMemo(() => {
    const f0 = P.f(opt);
    return Array.from({ length: 16 }, (_, k) => f0 + 0.02 * Math.pow(1.9, k));
  }, [P, opt]);
  const contours = useMemo(() => contourSegments((x, y) => P.f([x, y]), P.domain, 110, 110, levels), [P, levels]);

  const { ref } = useCanvas((ctx, { w, h }) => {
    const pal = readPalette();
    const vw = makeView(P.domain, w, h, true);
    if (showGrid) drawGrid(ctx, vw, pal, { labels: true });
    contours.forEach((c, k) => {
      ctx.strokeStyle = withAlpha(pal.sage.startsWith("#") ? pal.sage : "#A8C3AE", 0.75 - (0.5 * k) / contours.length);
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (const [a, b, c2, d] of c.segs) {
        const A = vw.toPx(a, b), B = vw.toPx(c2, d);
        ctx.moveTo(A[0], A[1]);
        ctx.lineTo(B[0], B[1]);
      }
      ctx.stroke();
    });
    if (p.constraint !== "none") {
      ctx.fillStyle = withAlpha(pal.gold.startsWith("#") ? pal.gold : "#D6B77A", 0.08);
      ctx.strokeStyle = pal.gold;
      ctx.setLineDash([6, 4]);
      ctx.beginPath();
      if (p.constraint === "ball") {
        const c = vw.toPx(0, 0);
        ctx.arc(c[0], c[1], p.radius * vw.sx, 0, Math.PI * 2);
      } else {
        const A = vw.toPx(-p.radius, p.radius), B = vw.toPx(p.radius, -p.radius);
        ctx.rect(A[0], A[1], B[0] - A[0], B[1] - A[1]);
      }
      ctx.fill();
      ctx.stroke();
      ctx.setLineDash([]);
    }
    dot(ctx, vw.toPx(...opt), 5, pal.ok, pal.bg);
    for (const m of METHODS) {
      if (!p.on[m]) continue;
      const s = states[m];
      const col = pal[COLOR[m]];
      if (showTrails) polyline(ctx, s.path.map((q) => vw.toPx(q[0], q[1])), col, 1.6);
      dot(ctx, vw.toPx(...s.w), 5, col, pal.bg);
    }
    dot(ctx, vw.toPx(...p.start), 4, pal.ink);
    if (showEq) label(ctx, p.problem === "regression" ? "L(w, b) = (1/n) Σ (w xᵢ + b − yᵢ)²   green: unconstrained minimum" : "f(a, b) = (1 − a)² + 10 (b − a²)²   green: minimum (1, 1)", [14, 22], pal.ink, 13);
  });

  const onPointer = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rc = e.currentTarget.getBoundingClientRect();
    const vw = makeView(P.domain, rc.width, rc.height, true);
    const [x, y] = vw.toWorld(e.clientX - rc.left, e.clientY - rc.top);
    set({ start: [Number(x.toFixed(2)), Number(y.toFixed(2))] });
  };

  const active = METHODS.filter((m) => p.on[m]);
  const fOpt = P.f(opt);
  return (
    <Workspace
      meta={meta}
      centerRef={centerRef}
      center={<canvas ref={ref} className="h-full w-full cursor-crosshair" onPointerDown={onPointer} role="img" aria-label="Contour map with the paths of GD, SGD, momentum and Newton; click to set the start" />}
      right={
        <>
          <Section title={t({ en: "Objective", zh: "目标函数" })}>
            <Segmented ariaLabel="Problem" value={p.problem} options={[{ value: "regression", label: t({ en: "Least squares (data)", zh: "最小二乘（数据）" }) }, { value: "rosenbrock", label: "Rosenbrock" }]} onChange={(problem) => set({ problem, start: problem === "regression" ? [3.5, 2.5] : [-1.5, 2.5], lr: problem === "regression" ? 0.1 : 0.01 })} />
            <div className="overflow-x-auto text-[12.5px]"><Tex math={p.problem === "regression" ? "\\min_{w,b}\\ \\tfrac1n\\textstyle\\sum_i (wx_i + b - y_i)^2" : "\\min_{a,b}\\ (1-a)^2 + 10(b-a^2)^2"} /></div>
          </Section>
          <Section title={t({ en: "Methods", zh: "方法" })}>
            {METHODS.map((m) => (
              <Toggle key={m} label={<span className={{ gd: "text-gold", sgd: "text-c2", momentum: "text-c3", newton: "text-c5" }[m]}>{NAME[m]}{m === "sgd" && p.problem === "rosenbrock" ? t({ en: " (= GD here: no data to sample)", zh: "（此处等同 GD：无数据可抽样）" }) : ""}</span>} checked={p.on[m]} onChange={(v) => set({ on: { ...p.on, [m]: v } })} />
            ))}
            <Slider label={t({ en: "Step size η", zh: "步长 η" })} value={p.lr} min={0.001} max={p.problem === "regression" ? 0.6 : 0.05} step={0.001} onChange={(lr) => set({ lr })} />
            {p.on.sgd && p.problem === "regression" && <Slider label={t({ en: "Mini-batch size", zh: "小批量大小" })} value={p.batch} min={1} max={60} step={1} onChange={(batch) => set({ batch })} />}
            {p.on.momentum && <Slider label={t({ en: "Momentum β", zh: "动量 β" })} value={p.beta} min={0} max={0.99} step={0.01} onChange={(beta) => set({ beta })} />}
            {p.on.newton && <Slider label={t({ en: "Newton damping μ", zh: "牛顿阻尼 μ" })} value={p.damping} min={0} max={20} step={0.1} onChange={(damping) => set({ damping })} />}
            {p.on.newton && <Slider label={t({ en: "Newton step η_N", zh: "牛顿步长 η_N" })} value={p.newtonEta} min={0.05} max={1} step={0.05} onChange={(newtonEta) => set({ newtonEta })} />}
          </Section>
          <Section title={t({ en: "Constraint (projected steps)", zh: "约束（投影步）" })}>
            <Segmented ariaLabel="Constraint" value={p.constraint} options={[{ value: "none", label: t({ en: "None", zh: "无" }) }, { value: "ball", label: "‖w‖₂ ≤ r" }, { value: "box", label: "|wᵢ| ≤ r" }]} onChange={(constraint) => set({ constraint })} />
            {p.constraint !== "none" && <Slider label="r" value={p.radius} min={0.1} max={3} step={0.05} onChange={(radius) => set({ radius })} />}
          </Section>
          <Section title={t({ en: "Results", zh: "结果" })}>
            <Readout rows={active.flatMap((m) => [
              [<span key={m} className={{ gd: "text-gold", sgd: "text-c2", momentum: "text-c3", newton: "text-c5" }[m]}>{NAME[m]}</span>, states[m].failed ? `✗ ${states[m].failed}` : `f − f* = ${fmt(P.f(states[m].w) - fOpt, 3)}`] as [React.ReactNode, React.ReactNode],
              [`  ${t({ en: "steps / example-gradients", zh: "步数 / 样本梯度数" })}`, `${states[m].t} / ${states[m].gradEvals}`] as [React.ReactNode, React.ReactNode],
            ])} />
            {p.constraint !== "none" && <Note>{t({ en: "f* here is the unconstrained minimum; with an active constraint, f − f* stays positive at the constrained optimum on the boundary.", zh: "这里的 f* 是无约束最小值；约束生效时，在边界上的约束最优点处 f − f* 仍为正。" })}</Note>}
          </Section>
        </>
      }
      controls={
        <ExperimentControls
          experimentId="optimizers"
          title={t(meta.title)}
          playback={{ ...pb, restart: () => { reset(); pb.setPlaying(true); }, stepForward: () => advance(1), clock: `t = ${Math.max(...active.map((m) => states[m].t), 0)}` }}
          onReset={() => { setP(DEFAULT); reset(DEFAULT); }}
          onRandomize={() => set({ seed: Math.floor(Math.random() * 1e6) })}
          seed={[p.seed, (seed) => set({ seed })]}
          toggles={{ grid: [showGrid, setShowGrid], equations: [showEq, setShowEq], trails: [showTrails, setShowTrails] }}
          fullscreenRef={centerRef}
          canvasRef={ref}
          getState={() => ({ ...p, results: Object.fromEntries(active.map((m) => [m, { w: states[m].w, loss: P.f(states[m].w), steps: states[m].t, gradEvals: states[m].gradEvals, failed: states[m].failed }])) })}
        />
      }
      below={
        <div className="grid gap-6 lg:grid-cols-2">
          <div>
            <h3 className="mb-1 text-[13px] text-ink">{t({ en: "f − f* per step (log scale)", zh: "每步的 f − f*（对数坐标）" })}</h3>
            <LineChart ariaLabel="Suboptimality versus step" logY xLabel="step" series={active.map((m) => ({ label: NAME[m], values: states[m].losses.map((l) => Math.max(1e-14, l - fOpt)), color: COLOR[m] }))} height={180} />
          </div>
          <div>
            <h3 className="mb-1 text-[13px] text-ink">{t({ en: "f − f* per example-gradient evaluated (cost)", zh: "按样本梯度计算量的 f − f*（代价）" })}</h3>
            <LineChart ariaLabel="Suboptimality versus gradient evaluations" logY xLabel="example-gradients" series={active.map((m) => {
              const per = m === "sgd" && p.problem === "regression" ? Math.min(p.batch, P.n) : P.n;
              return { label: NAME[m], xs: states[m].losses.map((_, i) => i * per), values: states[m].losses.map((l) => Math.max(1e-14, l - fOpt)), color: COLOR[m] };
            })} height={180} />
          </div>
        </div>
      }
      learning={optimizersContent}
    />
  );
}
