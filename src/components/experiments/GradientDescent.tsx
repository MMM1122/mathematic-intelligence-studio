"use client";
import dynamic from "next/dynamic";
import { useMemo, useRef, useState } from "react";
import { useT } from "@/i18n";
import { getExperiment } from "@/data/experiment-registry";
import { gradientDescentContent } from "@/data/learning/gradient-descent";
import { Workspace } from "@/components/studio/Workspace";
import { ExperimentControls, loadSavedParams, useSpaceToPlay } from "@/components/studio/ExperimentControls";
import { Note, Readout, Section, Segmented, Select, Slider } from "@/components/controls";
import { Tex } from "@/components/learning/Tex";
import { LineChart } from "@/components/visualizations/LineChart";
import { useCanvas, usePlayback } from "@/components/visualizations/useCanvas";
import { OBJECTIVES, getObjectiveMeta, makeObjective, type Objective, type ObjectiveId } from "@/lib/optimization/objectives";
import { advance, analyzeQuadratic, classifyQuadraticRegime, initialState, runOptimizer, type OptimizerConfig, type OptimizerState } from "@/lib/optimization/gradient-descent";
import { eigSymmetric } from "@/lib/linear-algebra/decompositions";
import { arrow, dot as drawDot, drawGrid, label, makeView, polyline, readPalette, withAlpha, type View } from "@/lib/renderers/canvas";
import { renderField, type FieldImage } from "@/lib/renderers/landscape";
import { fmt } from "@/lib/math/numeric";

const Surface3D = dynamic(() => import("@/components/visualizations/Surface3D").then((m) => m.Surface3D), { ssr: false });

interface Params {
  objective: ObjectiveId;
  param: number;
  lr: number;
  momentum: number;
  maxIter: number;
  start: [number, number];
  compare: [number, number, number];
}

function defaults(id: ObjectiveId = "anisotropic"): Params {
  const m = getObjectiveMeta(id);
  return { objective: id, param: m.defaultParam, lr: m.defaultLr, momentum: 0, maxIter: 150, start: m.defaultStart as [number, number], compare: [m.defaultLr * 0.3, m.defaultLr, m.defaultLr * 1.4] };
}

const meta = getExperiment("gradient-descent")!;

export default function GradientDescent() {
  const t = useT();
  const [p, setP] = useState<Params>(() => ({ ...defaults(), ...loadSavedParams<Params>("gradient-descent") }));
  const [view3d, setView3d] = useState<"2d" | "3d">("2d");
  const [showGrid, setShowGrid] = useState(true);
  const [showEq, setShowEq] = useState(true);
  const [showTrail, setShowTrail] = useState(true);
  const obj = useMemo(() => makeObjective(p.objective, p.param), [p.objective, p.param]);
  const cfg: OptimizerConfig = useMemo(() => ({ lr: p.lr, momentum: p.momentum, maxIterations: p.maxIter, tolerance: 1e-6, divergenceThreshold: 1e6 }), [p.lr, p.momentum, p.maxIter]);
  // simulation state: list of states (snapshots) + cursor + phase
  const [sim, setSim] = useState(() => ({ states: [initialState(obj, p.start)], cursor: 0, phase: "gradient" as "gradient" | "moved" }));
  const centerRef = useRef<HTMLDivElement>(null);
  const fieldCache = useRef<FieldImage | null>(null);

  const restart = (np: Params = p, o: Objective = obj) => setSim({ states: [initialState(o, np.start)], cursor: 0, phase: "gradient" });
  const update = (patch: Partial<Params>) => {
    const np = { ...p, ...patch };
    setP(np);
    restart(np, makeObjective(np.objective, np.param));
  };

  const cur = sim.states[sim.cursor];
  const done = cur.status !== "running";

  /** One half-step: first reveal the gradient, then apply the update. */
  const stepForward = () => {
    setSim((s) => {
      const c = s.states[s.cursor];
      if (s.phase === "gradient") {
        if (c.status !== "running") return s;
        if (s.cursor < s.states.length - 1) return { ...s, cursor: s.cursor + 1, phase: "moved" };
        const next = advance(obj, c, cfg);
        return { states: [...s.states, next], cursor: s.cursor + 1, phase: "moved" };
      }
      return { ...s, phase: "gradient" };
    });
  };
  const stepBack = () => setSim((s) => (s.phase === "moved" ? { ...s, cursor: Math.max(0, s.cursor - 1), phase: "gradient" } : s.cursor > 0 ? { ...s, phase: "moved" } : s));
  const pb = usePlayback((n) => {
    let finished = false;
    setSim((s) => {
      let { states, cursor, phase } = s;
      for (let k = 0; k < n; k++) {
        const c = states[cursor];
        if (phase === "gradient") {
          if (c.status !== "running") {
            finished = true;
            break;
          }
          if (cursor === states.length - 1) states = [...states, advance(obj, c, cfg)];
          cursor++;
          phase = "moved";
        } else phase = "gradient";
      }
      return { states, cursor, phase };
    });
    return !finished;
  }, 6);
  useSpaceToPlay(pb.toggle);

  const path = useMemo(() => sim.states.slice(0, sim.cursor + 1).map((s) => s.w as [number, number]), [sim]);

  const quad = obj.quadratic ? analyzeQuadratic(obj.hessian([0, 0])) : null;
  const localEig = useMemo(() => eigSymmetric(obj.hessian(cur.w)).values, [obj, cur.w]);

  const { ref } = useCanvas((ctx, { w, h }) => {
    const pal = readPalette();
    const v = makeView(obj.domain, w, h, true);
    const bg = renderField((x, y) => obj.f([x, y]), v, pal, `${p.objective}-${p.param}-${w}-${h}-${pal.bg}`, fieldCache);
    ctx.drawImage(bg, 0, 0);
    if (showGrid) drawGrid(ctx, v, pal, { labels: true });
    drawStationary(ctx, v, obj, pal);
    drawTrajectory(ctx, v, path, pal.ink, showTrail);
    const P = v.toPx(cur.w[0], cur.w[1]);
    if (cur.status !== "diverged" && sim.phase === "gradient" && cur.status === "running") {
      // gradient direction (uphill) normalised to a fixed on-screen length, then the true-scale step
      const gn = cur.gradNorm || 1;
      const gdir: [number, number] = [P[0] + (cur.grad[0] / gn) * 50, P[1] - (cur.grad[1] / gn) * 50];
      arrow(ctx, P, gdir, pal.c3, 1.8);
      label(ctx, "∇L (direction)", [gdir[0] + 6, gdir[1]], pal.c3, 11);
      const step = p.momentum > 0 ? cur.v.map((vi, i) => p.momentum * vi - p.lr * cur.grad[i]) : cur.grad.map((g) => -p.lr * g);
      const Q = v.toPx(cur.w[0] + step[0], cur.w[1] + step[1]);
      arrow(ctx, P, Q, pal.gold, 2.4);
      label(ctx, p.momentum > 0 ? "βv − η∇L" : "−η∇L", [Q[0] + 6, Q[1] + 12], pal.gold, 11);
    }
    drawDot(ctx, P, 5.5, pal.gold, pal.bg);
    const S = v.toPx(p.start[0], p.start[1]);
    ctx.strokeStyle = pal.ink;
    ctx.lineWidth = 1.2;
    ctx.strokeRect(S[0] - 4, S[1] - 4, 8, 8);
    if (showEq) {
      ctx.fillStyle = withAlpha(pal.bg.startsWith("#") ? pal.bg : "#0b1410", 0.72);
      ctx.fillRect(8, 8, 250, 44);
      label(ctx, `t = ${cur.iteration}    L(w) = ${fmt(cur.f, 4)}`, [16, 26], pal.ink, 12);
      label(ctx, `‖∇L‖ = ${fmt(cur.gradNorm, 3)}    η = ${p.lr}${p.momentum ? `  β = ${p.momentum}` : ""}`, [16, 43], pal.inkDim, 11);
    }
    if (cur.status === "diverged") label(ctx, t({ en: "Diverged: |L| or ‖w‖ exceeded 10⁶", zh: "已发散：|L| 或 ‖w‖ 超过 10⁶" }), [w / 2, h - 16], pal.danger, 13, "center");
  });

  const onCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const c = e.currentTarget;
    const r = c.getBoundingClientRect();
    const v = makeView(obj.domain, r.width, r.height, true);
    const [x, y] = v.toWorld(e.clientX - r.left, e.clientY - r.top);
    update({ start: [Number(x.toFixed(3)), Number(y.toFixed(3))] });
  };

  const regime = quad ? classifyQuadraticRegime(obj.hessian([0, 0]), p.lr) : null;
  const regimeText: Record<string, { en: string; zh: string }> = {
    "converging-monotone": { en: "Guaranteed to converge, without oscillation (η·λmax ≤ 1).", zh: "保证收敛且无震荡（η·λmax ≤ 1）。" },
    "converging-oscillating": { en: "Guaranteed to converge, but the steep direction oscillates (1 < η·λmax < 2).", zh: "保证收敛，但陡峭方向会震荡（1 < η·λmax < 2）。" },
    borderline: { en: "Borderline: η = 2/λmax, the steep direction neither grows nor shrinks.", zh: "临界：η = 2/λmax，陡峭方向既不增长也不收缩。" },
    diverging: { en: "Diverges from almost every start (η > 2/λmax).", zh: "几乎从任何起点都会发散（η > 2/λmax）。" },
  };

  const metaObj = getObjectiveMeta(p.objective);
  const right = (
    <>
      <Section title={t({ en: "Objective", zh: "目标函数" })}>
        <Select
          label={t({ en: "Function", zh: "函数" })}
          value={p.objective}
          options={OBJECTIVES.map((o) => ({ value: o.id, label: t(o.name) }))}
          onChange={(id) => {
            const d = defaults(id);
            setP({ ...d, maxIter: p.maxIter });
            fieldCache.current = null;
            restart(d, makeObjective(id, d.param));
          }}
        />
        <div className="overflow-x-auto py-1 text-[13px]">
          <Tex math={obj.texFormula} />
        </div>
        <Slider label={t(metaObj.paramLabel)} value={p.param} min={metaObj.paramRange[0]} max={metaObj.paramRange[1]} step={metaObj.paramRange[2]} onChange={(param) => update({ param })} />
      </Section>
      <Section title={t({ en: "Optimizer", zh: "优化器" })}>
        <Slider label="\eta \text{ (learning rate)}" tex value={p.lr} min={0.001} max={obj.id === "rosenbrock" ? 0.05 : 1.2} step={0.001} onChange={(lr) => update({ lr })} />
        <Slider label="\beta \text{ (momentum)}" tex value={p.momentum} min={0} max={0.99} step={0.01} onChange={(momentum) => update({ momentum })} />
        <Slider label={t({ en: "Max iterations", zh: "最大迭代次数" })} value={p.maxIter} min={10} max={2000} step={10} onChange={(maxIter) => update({ maxIter })} />
        <Readout rows={[[t({ en: "Start w₀ (click canvas)", zh: "起点 w₀（点击画布）" }), `(${fmt(p.start[0], 2)}, ${fmt(p.start[1], 2)})`]]} />
      </Section>
      <Section title={t({ en: "Current state", zh: "当前状态" })}>
        <Readout
          rows={[
            [t({ en: "iteration t", zh: "迭代 t" }), cur.iteration],
            ["w", `(${fmt(cur.w[0])}, ${fmt(cur.w[1])})`],
            ["∇L(w)", `(${fmt(cur.grad[0])}, ${fmt(cur.grad[1])})`],
            ["−η∇L", `(${fmt(-p.lr * cur.grad[0])}, ${fmt(-p.lr * cur.grad[1])})`],
            ["L(w)", fmt(cur.f, 5)],
            ["‖∇L‖", fmt(cur.gradNorm, 4)],
            [t({ en: "gradient evals", zh: "梯度计算次数" }), cur.gradEvals],
            [t({ en: "status", zh: "状态" }), cur.status],
            [t({ en: "local Hessian eigenvalues", zh: "局部 Hessian 特征值" }), localEig.map((x) => fmt(x, 2)).join(", ")],
          ]}
        />
        {cur.status === "converged" && localEig[localEig.length - 1] < 0 && <Note tone="warn">{t({ en: "Observation: the gradient vanished at a point with a negative Hessian eigenvalue — a saddle, not a minimum.", zh: "观察：梯度在一个 Hessian 有负特征值的点处消失——这是鞍点，不是极小值。" })}</Note>}
      </Section>
      {quad ? (
        <Section title={t({ en: "Guarantee (quadratic only)", zh: "理论保证（仅限二次函数）" })}>
          <Readout
            rows={[
              ["λmin, λmax", `${fmt(quad.lambdaMin)}, ${fmt(quad.lambdaMax)}`],
              ["κ = λmax/λmin", fmt(quad.conditionNumber)],
              ["2/λmax", fmt(quad.maxStableLr, 4)],
              ["η* = 2/(λmin+λmax)", fmt(quad.optimalLr, 4)],
              [t({ en: "contraction max|1−ηλᵢ|", zh: "收缩因子 max|1−ηλᵢ|" }), fmt(quad.contraction(p.lr), 4)],
            ]}
          />
          <Tex math={`\\eta = ${p.lr} ${p.lr < quad.maxStableLr ? "<" : "\\ge"} \\tfrac{2}{\\lambda_{\\max}} = ${fmt(quad.maxStableLr, 4)}`} />
          {regime && <Note tone={regime === "diverging" ? "warn" : "ok"}>{t(regimeText[regime])}</Note>}
          {p.momentum > 0 && <Note>{t({ en: "With momentum β > 0 the plain-GD condition above no longer applies directly; the heavy-ball method has its own stability region.", zh: "当 β > 0 时，上述普通 GD 条件不再直接适用；重球法有自己的稳定区域。" })}</Note>}
        </Section>
      ) : (
        <Section title={t({ en: "No global guarantee", zh: "无全局保证" })}>
          <Note>
            {t({
              en: "This objective is not a positive-definite quadratic, so the condition η < 2/λmax is not a convergence guarantee here. The local Hessian eigenvalues above change as w moves.",
              zh: "该目标不是正定二次函数，因此 η < 2/λmax 在此不构成收敛保证。上方局部 Hessian 特征值会随 w 变化。",
            })}
          </Note>
        </Section>
      )}
    </>
  );

  const history = sim.states.slice(0, sim.cursor + 1);
  const below = (
    <div className="space-y-6">
      <div className="grid gap-6 md:grid-cols-2">
        <div>
          <h3 className="mb-1 text-[13px] text-ink">{t({ en: "Convergence history", zh: "收敛历史" })}</h3>
          <LineChart
            ariaLabel="Objective value per iteration"
            series={[{ label: "L(w)", values: history.map((s) => s.f - (obj.quadratic ? 0 : Math.min(0, ...history.map((h) => h.f)))), color: "gold" }]}
            logY={history.every((s) => s.f > 0)}
            xLabel="t"
          />
        </div>
        <div>
          <h3 className="mb-1 text-[13px] text-ink">{t({ en: "Gradient magnitude ‖∇L‖ (log scale)", zh: "梯度大小 ‖∇L‖（对数刻度）" })}</h3>
          <LineChart ariaLabel="Gradient norm per iteration" series={[{ label: "‖∇L‖", values: history.map((s) => s.gradNorm), color: "c3" }]} logY xLabel="t" />
        </div>
      </div>
      <CompareLearningRates obj={obj} p={p} onChange={(compare) => setP({ ...p, compare })} />
    </div>
  );

  return (
    <Workspace
      meta={meta}
      centerRef={centerRef}
      center={
        <>
          <div className="absolute right-3 top-3 z-10">
            <Segmented ariaLabel="View" value={view3d} onChange={setView3d} options={[{ value: "2d", label: "2D contour" }, { value: "3d", label: "3D surface" }]} />
          </div>
          {view3d === "2d" ? (
            <canvas ref={ref} onClick={onCanvasClick} className="h-full w-full cursor-crosshair" role="img" aria-label="Contour map of the objective with the gradient descent trajectory. Click to choose a starting point." />
          ) : (
            <Surface3D f={(x, y) => obj.f([x, y])} domain={obj.domain} path={path} fkey={`${p.objective}-${p.param}`} />
          )}
        </>
      }
      right={right}
      controls={
        <ExperimentControls
          experimentId="gradient-descent"
          title={t(meta.title)}
          playback={{
            ...pb,
            restart: () => restart(),
            stepForward,
            stepBack,
            canBack: sim.cursor > 0 || sim.phase === "moved",
            clock: `t = ${cur.iteration} · ${sim.phase === "gradient" && !done ? t({ en: "showing gradient", zh: "显示梯度" }) : t({ en: "updated", zh: "已更新" })}`,
          }}
          onReset={() => {
            const d = defaults(p.objective);
            setP(d);
            restart(d, makeObjective(d.objective, d.param));
          }}
          onRandomize={() => {
            const [x0, x1, y0, y1] = obj.domain;
            update({ start: [Number((x0 + Math.random() * (x1 - x0)).toFixed(2)), Number((y0 + Math.random() * (y1 - y0)).toFixed(2))] });
          }}
          toggles={{ grid: [showGrid, setShowGrid], equations: [showEq, setShowEq], trails: [showTrail, setShowTrail] }}
          fullscreenRef={centerRef}
          canvasRef={view3d === "2d" ? ref : undefined}
          getState={() => ({ ...p, result: { iteration: cur.iteration, w: cur.w, f: cur.f, gradNorm: cur.gradNorm, status: cur.status } })}
        />
      }
      below={below}
      learning={gradientDescentContent}
    />
  );
}

function drawStationary(ctx: CanvasRenderingContext2D, v: View, obj: Objective, pal: ReturnType<typeof readPalette>) {
  for (const s of obj.stationary) {
    const P = v.toPx(s.w[0], s.w[1]);
    if (s.kind === "minimum") {
      ctx.strokeStyle = pal.ok;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(P[0] - 5, P[1] - 5);
      ctx.lineTo(P[0] + 5, P[1] + 5);
      ctx.moveTo(P[0] + 5, P[1] - 5);
      ctx.lineTo(P[0] - 5, P[1] + 5);
      ctx.stroke();
    } else {
      ctx.strokeStyle = pal.c3;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(P[0], P[1], 5, 0, Math.PI * 2);
      ctx.stroke();
      label(ctx, "saddle", [P[0] + 8, P[1] - 6], pal.c3, 10);
    }
  }
}

function drawTrajectory(ctx: CanvasRenderingContext2D, v: View, path: [number, number][], color: string, trail: boolean) {
  const pts = path.filter((q) => Number.isFinite(q[0]) && Number.isFinite(q[1]) && Math.abs(q[0]) < 1e5 && Math.abs(q[1]) < 1e5).map((q) => v.toPx(q[0], q[1]));
  if (!trail) return;
  polyline(ctx, pts, color, 1.4);
  ctx.fillStyle = color;
  for (const q of pts) {
    ctx.beginPath();
    ctx.arc(q[0], q[1], 2, 0, Math.PI * 2);
    ctx.fill();
  }
}

/** Side-by-side runs with three learning rates on the same objective and start. */
function CompareLearningRates({ obj, p, onChange }: { obj: Objective; p: Params; onChange: (c: [number, number, number]) => void }) {
  const t = useT();
  const runs = useMemo(() => p.compare.map((lr) => runOptimizer(obj, p.start, { lr, momentum: 0, maxIterations: Math.min(p.maxIter, 400), tolerance: 1e-6, divergenceThreshold: 1e6 })), [obj, p.compare, p.start, p.maxIter]);
  const colors = ["c2", "gold", "c3"] as const;
  return (
    <div>
      <h3 className="mb-2 text-[13px] text-ink">{t({ en: "Side-by-side: same start, three learning rates (plain GD)", zh: "并排比较：相同起点、三种学习率（普通 GD）" })}</h3>
      <div className="grid gap-4 md:grid-cols-3">
        {runs.map((run, i) => (
          <div key={i}>
            <MiniTrajectory obj={obj} run={run} colorKey={colors[i]} />
            <Slider
              label={`η${i + 1}`}
              value={p.compare[i]}
              min={0.001}
              max={obj.id === "rosenbrock" ? 0.05 : 1.2}
              step={0.001}
              onChange={(v) => {
                const c = [...p.compare] as [number, number, number];
                c[i] = v;
                onChange(c);
              }}
            />
            <p className="font-mono text-[11px] text-ink-dim">
              {run[run.length - 1].status} · t={run[run.length - 1].iteration} · L={fmt(run[run.length - 1].f, 3)}
            </p>
          </div>
        ))}
      </div>
      <div className="mt-3">
        <LineChart
          ariaLabel="Loss versus iteration for three learning rates"
          series={runs.map((r, i) => ({ label: `η=${p.compare[i]}`, values: r.map((s) => s.f), color: colors[i] }))}
          logY={runs.every((r) => r.every((s) => s.f > 0))}
          xLabel="t"
          yLabel="L"
        />
      </div>
    </div>
  );
}

function MiniTrajectory({ obj, run, colorKey }: { obj: Objective; run: OptimizerState[]; colorKey: "c2" | "gold" | "c3" }) {
  const cache = useRef<FieldImage | null>(null);
  const { ref } = useCanvas((ctx, { w, h }) => {
    const pal = readPalette();
    const v = makeView(obj.domain, w, h, true);
    ctx.drawImage(renderField((x, y) => obj.f([x, y]), v, pal, `${obj.id}-${obj.param}-${w}-${h}-${pal.bg}`, cache, 10), 0, 0);
    drawStationary(ctx, v, obj, pal);
    drawTrajectory(
      ctx,
      v,
      run.map((s) => s.w as [number, number]),
      pal[colorKey],
      true,
    );
  });
  return <canvas ref={ref} className="aspect-square w-full" role="img" aria-label="Trajectory comparison" />;
}
