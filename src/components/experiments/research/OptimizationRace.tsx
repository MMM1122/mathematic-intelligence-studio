"use client";
import { useMemo, useRef, useState } from "react";
import { useT } from "@/i18n";
import { getExperiment } from "@/data/experiment-registry";
import { raceContent } from "@/data/learning/research";
import { Workspace } from "@/components/studio/Workspace";
import { ExperimentControls, loadSavedParams, useSpaceToPlay } from "@/components/studio/ExperimentControls";
import { ExportResults, FindingLegend, Findings, ResearchDesign, type Finding } from "@/components/studio/Research";
import { Note, Readout, Section, Select, Slider } from "@/components/controls";
import { LineChart } from "@/components/visualizations/LineChart";
import { useCanvas, usePlayback } from "@/components/visualizations/useCanvas";
import { dot, drawGrid, label, makeView, polyline, readPalette, withAlpha } from "@/lib/renderers/canvas";
import { renderField, type FieldImage } from "@/lib/renderers/landscape";
import { OBJECTIVES, getObjectiveMeta, makeObjective, type ObjectiveId } from "@/lib/optimization/objectives";
import { analyzeQuadratic } from "@/lib/optimization/gradient-descent";
import { raceRows, runRace, type RaceConfig, type RaceRun } from "@/lib/research/optimization-race";
import { randomSeed } from "@/lib/math/random";
import { fmt } from "@/lib/math/numeric";

const meta = getExperiment("optimization-race")!;

interface Params extends RaceConfig {
  hypothesis: string;
}

const DEFAULTS: Params = {
  objective: "anisotropic",
  param: 20,
  lr: 0.09,
  beta: 0.5,
  maxIterations: 1500,
  tolerance: 1e-6,
  trials: 20,
  seed: 1,
  startSpread: 1,
  hypothesis: "",
};

const STATUS: Record<RaceRun["status"], { en: string; zh: string }> = {
  converged: { en: "converged", zh: "收敛" },
  diverged: { en: "diverged", zh: "发散" },
  "max-iterations": { en: "hit budget", zh: "达到上限" },
  running: { en: "running", zh: "运行中" },
};

export default function OptimizationRace() {
  const t = useT();
  const [p, setP] = useState<Params>(() => ({ ...DEFAULTS, ...loadSavedParams<Params>("optimization-race") }));
  const [trial, setTrial] = useState(0);
  const [step, setStep] = useState(0);
  const [showGrid, setShowGrid] = useState(true);
  const [showEq, setShowEq] = useState(true);
  const [showTrails, setShowTrails] = useState(true);
  const centerRef = useRef<HTMLDivElement>(null);
  const cache = useRef<FieldImage | null>(null);
  const om = getObjectiveMeta(p.objective);
  const obj = useMemo(() => makeObjective(p.objective, p.param), [p.objective, p.param]);
  const { hypothesis: _h, ...cfg } = p;
  const cfgKey = JSON.stringify(cfg);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const result = useMemo(() => runRace(cfg), [cfgKey]);
  const sel = Math.min(trial, p.trials - 1, 7);
  const gd = result.runs[2 * sel];
  const mo = result.runs[2 * sel + 1];
  const maxLen = Math.max(gd.path?.length ?? 1, mo.path?.length ?? 1) - 1;
  const set = (q: Partial<Params>) => {
    setP((old) => ({ ...old, ...q }));
    setStep(0);
  };
  const pb = usePlayback((k) => {
    let done = false;
    setStep((s) => {
      const n = Math.min(maxLen, s + k);
      done = n >= maxLen;
      return n;
    });
    return done ? false : undefined;
  }, 40);
  useSpaceToPlay(pb.toggle);

  const quad = useMemo(() => (obj.quadratic ? analyzeQuadratic(obj.hessian([0, 0])) : null), [obj]);

  const { ref } = useCanvas((ctx, { w, h }) => {
    const pal = readPalette();
    const v = makeView(obj.domain, w, h, true);
    ctx.drawImage(renderField((x, y) => obj.f([x, y]), v, pal, `race-${obj.id}-${obj.param}-${w}-${h}-${pal.bg}`, cache, 12), 0, 0);
    if (showGrid) drawGrid(ctx, v, pal, { labels: true, axes: true });
    const px = (q: number[]) => v.toPx(q[0], q[1]);
    if (showTrails) {
      for (let i = 0; i < Math.min(8, p.trials); i++) {
        if (i === sel) continue;
        const a = result.runs[2 * i];
        const b = result.runs[2 * i + 1];
        if (a.path) polyline(ctx, a.path.slice(0, 400).map(px), withAlpha(pal.c2.startsWith("#") ? pal.c2 : "#8fb8c9", 0.25), 1);
        if (b.path) polyline(ctx, b.path.slice(0, 400).map(px), withAlpha(pal.gold.startsWith("#") ? pal.gold : "#d6b77a", 0.25), 1);
      }
    }
    for (const s of obj.stationary) dot(ctx, px(s.w), 3.5, s.kind === "minimum" ? pal.ink : pal.muted);
    const draw = (run: RaceRun, color: string) => {
      if (!run.path) return;
      const upto = Math.min(step, run.path.length - 1);
      const pts = run.path.slice(0, upto + 1).filter((q) => Number.isFinite(q[0]) && Math.abs(q[0]) < 1e4 && Math.abs(q[1]) < 1e4);
      polyline(ctx, pts.map(px), color, 2);
      if (pts.length) dot(ctx, px(pts[pts.length - 1]), 5, color, pal.bg);
    };
    dot(ctx, px(gd.start), 5, pal.ink);
    draw(gd, pal.c2);
    draw(mo, pal.gold);
    if (showEq) {
      label(ctx, `trial ${sel + 1}: start (${fmt(gd.start[0], 2)}, ${fmt(gd.start[1], 2)})   t = ${step}`, [14, 22], pal.ink, 13);
      label(ctx, `GD  η = ${p.lr}`, [14, 42], pal.c2, 12);
      label(ctx, `Momentum  η = ${p.lr}, β = ${p.beta}`, [14, 60], pal.gold, 12);
    }
  });

  const s = result.summary;
  const pair = result.paired;
  const condHB = quad ? (2 * (1 + p.beta)) / quad.lambdaMax : NaN;
  const findings: Finding[] = [
    {
      kind: "observation",
      text: `${t({ en: "Trial", zh: "试验" })} ${sel + 1}: GD ${t(STATUS[gd.status])} ${t({ en: "after", zh: "，用时" })} ${gd.iterations} ${t({ en: "iterations", zh: "次迭代" })} (L = ${fmt(gd.finalLoss, 4)}); ${t({ en: "momentum", zh: "动量法" })} ${t(STATUS[mo.status])} ${t({ en: "after", zh: "，用时" })} ${mo.iterations} (L = ${fmt(mo.finalLoss, 4)}).`,
    },
    quad
      ? {
          kind: "guarantee",
          text: t({
            en: `This surface is a positive-definite quadratic with λmax = ${fmt(quad.lambdaMax, 4)}. GD converges from every start iff 0 < η < 2/λmax = ${fmt(quad.maxStableLr, 4)} (here η = ${p.lr}: ${p.lr < quad.maxStableLr ? "satisfied" : "violated"}). Heavy-ball momentum with 0 ≤ β < 1 converges iff 0 < η < 2(1+β)/λmax = ${fmt(condHB, 4)} (${p.lr < condHB ? "satisfied" : "violated"}).`,
            zh: `该曲面是正定二次函数，λmax = ${fmt(quad.lambdaMax, 4)}。GD 对任意起点收敛当且仅当 0 < η < 2/λmax = ${fmt(quad.maxStableLr, 4)}（当前 η = ${p.lr}：${p.lr < quad.maxStableLr ? "满足" : "不满足"}）。0 ≤ β < 1 的重球动量法收敛当且仅当 0 < η < 2(1+β)/λmax = ${fmt(condHB, 4)}（${p.lr < condHB ? "满足" : "不满足"}）。`,
          }),
        }
      : {
          kind: "guarantee",
          text: t({ en: "None shown. This surface is not a positive-definite quadratic, so the step-size conditions above do not apply. Any pattern below is empirical only.", zh: "此处不给出。该曲面不是正定二次函数，步长条件不适用；下面的规律仅是经验性的。" }),
        },
    {
      kind: "empirical",
      text: t({
        en: `Across ${p.trials} paired starts (seed ${p.seed}): GD converged ${s.gd.converged}, diverged ${s.gd.diverged}, hit the budget ${s.gd.hitBudget}; momentum converged ${s.momentum.converged}, diverged ${s.momentum.diverged}, hit the budget ${s.momentum.hitBudget}. Where both converged (${pair.bothConverged}), momentum was faster in ${pair.momentumFaster}, GD in ${pair.gdFaster}, ties ${pair.ties}. This describes these settings only.`,
        zh: `在 ${p.trials} 个配对起点上（种子 ${p.seed}）：GD 收敛 ${s.gd.converged}、发散 ${s.gd.diverged}、达到上限 ${s.gd.hitBudget}；动量法收敛 ${s.momentum.converged}、发散 ${s.momentum.diverged}、达到上限 ${s.momentum.hitBudget}。两者都收敛的 ${pair.bothConverged} 次中，动量法更快 ${pair.momentumFaster} 次，GD 更快 ${pair.gdFaster} 次，持平 ${pair.ties} 次。仅描述当前设置。`,
      }),
    },
    { kind: "hypothesis", text: p.hypothesis.trim() || t({ en: "(none written yet)", zh: "（尚未填写）" }) },
    {
      kind: "explanation",
      text:
        p.objective === "anisotropic" || p.objective === "rosenbrock"
          ? t({ en: "In a narrow valley GD zig-zags across the steep direction. Momentum's velocity averages successive gradients, so the cross-valley components partly cancel while the along-valley components accumulate.", zh: "在狭窄山谷中 GD 沿陡峭方向来回折返；动量的速度对连续梯度做平均，横向分量部分抵消，沿谷方向的分量累积。" })
          : t({ en: "Without a narrow valley there is little oscillation to damp, so momentum's accumulated velocity can overshoot and make it slower.", zh: "没有狭窄山谷时几乎没有振荡需要抑制，动量累积的速度可能越过目标，反而更慢。" }),
    },
  ];

  const floor = obj.quadratic ? 0 : Math.min(...[...(gd.losses ?? []), ...(mo.losses ?? [])].filter(Number.isFinite));
  const shifted = (ls?: number[]) => (ls ?? []).map((v) => (Number.isFinite(v) ? Math.max(v - floor, 1e-16) : NaN));
  const below = (
    <div className="grid gap-6 px-4 py-5 lg:grid-cols-2">
      <div>
        <h3 className="mb-2 font-mono text-[11px] uppercase tracking-[0.12em] text-muted">{t({ en: "Loss per iteration, selected trial", zh: "所选试验的逐次损失" })}</h3>
        <LineChart
          ariaLabel="Loss per iteration for GD and momentum"
          logY
          xLabel="t"
          marker={step}
          series={[
            { label: "GD", values: shifted(gd.losses), color: "c2" },
            { label: "Momentum", values: shifted(mo.losses), color: "gold" },
          ]}
        />
        <p className="mt-1 text-[11px] text-muted">
          {obj.quadratic
            ? t({ en: "Quadratic: minimum value is 0, so the curve is L(w_t) itself.", zh: "二次函数：最小值为 0，曲线即 L(w_t)。" })
            : t({ en: "Plotted as L(w_t) − min over both runs, so it reaches the floor at the best value seen, not necessarily the global minimum.", zh: "绘制的是 L(w_t) 减去两次运行中的最小值，底部是见到的最好值，不一定是全局最小。" })}
        </p>
        <h3 className="mb-2 mt-6 font-mono text-[11px] uppercase tracking-[0.12em] text-muted">{t({ en: "Findings", zh: "结论" })}</h3>
        <Findings items={findings} />
      </div>
      <div>
        <div className="mb-2 flex items-center justify-between">
          <h3 className="font-mono text-[11px] uppercase tracking-[0.12em] text-muted">{t({ en: "All trials", zh: "全部试验" })}</h3>
          <ExportResults name={`optimization-race-seed${p.seed}`} rows={() => raceRows(result)} json={() => ({ experiment: "optimization-race", params: p, summary: result.summary, paired: result.paired, rows: raceRows(result) })} />
        </div>
        <div className="max-h-[420px] overflow-auto border border-line">
          <table className="w-full text-left font-mono text-[11.5px] tabular-nums">
            <thead className="sticky top-0 bg-surface text-muted">
              <tr>
                <th className="px-2 py-1">#</th>
                <th className="px-2 py-1">start</th>
                <th className="px-2 py-1 text-c2">GD iters</th>
                <th className="px-2 py-1 text-c2">status</th>
                <th className="px-2 py-1 text-gold">Mom iters</th>
                <th className="px-2 py-1 text-gold">status</th>
              </tr>
            </thead>
            <tbody>
              {Array.from({ length: p.trials }, (_, i) => {
                const a = result.runs[2 * i];
                const b = result.runs[2 * i + 1];
                return (
                  <tr key={i} className={`border-t border-line ${i === sel ? "bg-surface2" : ""}`}>
                    <td className="px-2 py-1">
                      {i < 8 ? (
                        <button className="underline decoration-dotted hover:text-gold" onClick={() => { setTrial(i); setStep(0); }}>
                          {i + 1}
                        </button>
                      ) : (
                        i + 1
                      )}
                    </td>
                    <td className="px-2 py-1 text-ink-dim">({fmt(a.start[0], 2)}, {fmt(a.start[1], 2)})</td>
                    <td className="px-2 py-1">{a.iterations}</td>
                    <td className={`px-2 py-1 ${a.status === "diverged" ? "text-danger" : "text-ink-dim"}`}>{t(STATUS[a.status])}</td>
                    <td className="px-2 py-1">{b.iterations}</td>
                    <td className={`px-2 py-1 ${b.status === "diverged" ? "text-danger" : "text-ink-dim"}`}>{t(STATUS[b.status])}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <p className="mt-1 text-[11px] text-muted">{t({ en: "Trajectories are kept for the first 8 trials; click one to replay it.", zh: "保留前 8 次试验的轨迹，点击可回放。" })}</p>
        <div className="mt-5">
          <FindingLegend />
        </div>
      </div>
    </div>
  );

  return (
    <Workspace
      meta={meta}
      centerRef={centerRef}
      center={<canvas ref={ref} className="h-full w-full" role="img" aria-label="Gradient descent and momentum trajectories on the same loss surface" />}
      right={
        <>
          <ResearchDesign
            question={{ en: "Does heavy-ball momentum reach a stationary point in fewer iterations than plain gradient descent, from the same starts and with the same η?", zh: "在相同起点和相同 η 下，重球动量法是否比普通梯度下降用更少迭代到达驻点？" }}
            hypothesis={p.hypothesis}
            setHypothesis={(hypothesis) => setP((o) => ({ ...o, hypothesis }))}
            independent={{ en: "Update rule: GD (β = 0) vs momentum (β)", zh: "更新规则：GD（β = 0）与动量（β）" }}
            dependent={{ en: "Iterations to ‖∇L‖ < tol, final loss, gradient evaluations, failures", zh: "达到 ‖∇L‖ < tol 的迭代数、最终损失、梯度计算次数、失败" }}
            placeholder={{ en: "e.g. Momentum needs fewer iterations when κ is large.", zh: "例如：κ 较大时动量法需要更少迭代。" }}
            controlled={{ en: "Objective, shape, η, tolerance, budget, start point per trial, seed", zh: "目标函数、形状参数、η、阈值、迭代上限、每次试验的起点、种子" }}
          />
          <Section title={t({ en: "Conditions", zh: "实验条件" })}>
            <Select label={t({ en: "Objective", zh: "目标函数" })} value={p.objective} options={OBJECTIVES.map((o) => ({ value: o.id, label: t(o.name) }))} onChange={(objective: ObjectiveId) => { const m = getObjectiveMeta(objective); cache.current = null; set({ objective, param: m.defaultParam, lr: m.defaultLr }); }} />
            <Slider label={t(om.paramLabel)} value={p.param} min={om.paramRange[0]} max={om.paramRange[1]} step={om.paramRange[2]} onChange={(param) => { cache.current = null; set({ param }); }} />
            <Slider label="\eta" tex value={p.lr} min={0.001} max={1} step={0.001} onChange={(lr) => set({ lr })} />
            <Slider label="\beta" tex value={p.beta} min={0} max={0.99} step={0.01} onChange={(beta) => set({ beta })} />
            <Slider label={t({ en: "Iteration budget", zh: "迭代上限" })} value={p.maxIterations} min={50} max={5000} step={50} onChange={(maxIterations) => set({ maxIterations })} />
            <Slider label={t({ en: "Trials", zh: "试验次数" })} value={p.trials} min={1} max={60} step={1} onChange={(trials) => set({ trials })} />
            <Slider label={t({ en: "Start spread (±)", zh: "起点扰动（±）" })} value={p.startSpread} min={0} max={2} step={0.05} onChange={(startSpread) => set({ startSpread })} />
            <Note>{t({ en: "Tolerance: ‖∇L‖ < 10⁻⁶. Trial 1 always uses the default start; the others add uniform noise drawn from the seed.", zh: "停止阈值：‖∇L‖ < 10⁻⁶。试验 1 总是使用默认起点，其余在其上加入由种子决定的均匀扰动。" })}</Note>
          </Section>
          <Section title={t({ en: "Summary", zh: "汇总" })}>
            <Readout
              rows={[
                [t({ en: "GD converged", zh: "GD 收敛" }), `${s.gd.converged}/${s.gd.runs}`],
                [t({ en: "Momentum converged", zh: "动量收敛" }), `${s.momentum.converged}/${s.momentum.runs}`],
                [t({ en: "GD median iters", zh: "GD 中位迭代" }), Number.isFinite(s.gd.medianIterations) ? s.gd.medianIterations : "—"],
                [t({ en: "Momentum median iters", zh: "动量中位迭代" }), Number.isFinite(s.momentum.medianIterations) ? s.momentum.medianIterations : "—"],
                [t({ en: "Momentum faster (paired)", zh: "动量更快（配对）" }), `${pair.momentumFaster}/${pair.bothConverged}`],
              ]}
            />
            <Note>{t({ en: "Each iteration of both methods costs one gradient evaluation, so equal iteration counts mean equal gradient cost.", zh: "两种方法每次迭代都只计算一次梯度，所以迭代数相同即梯度成本相同。" })}</Note>
          </Section>
        </>
      }
      controls={
        <ExperimentControls
          experimentId="optimization-race"
          title={t(meta.title)}
          playback={{ ...pb, restart: () => setStep(0), stepForward: () => setStep((x) => Math.min(maxLen, x + 1)), stepBack: () => setStep((x) => Math.max(0, x - 1)), canBack: step > 0, clock: `t = ${step} / ${maxLen}` }}
          onReset={() => { cache.current = null; setP(DEFAULTS); setTrial(0); setStep(0); }}
          onRandomize={() => set({ seed: randomSeed() })}
          seed={[p.seed, (seed) => set({ seed })]}
          toggles={{ grid: [showGrid, setShowGrid], equations: [showEq, setShowEq], trails: [showTrails, setShowTrails] }}
          fullscreenRef={centerRef}
          canvasRef={ref}
          saveKind="result"
          getState={() => ({ ...p, summary: result.summary, paired: result.paired })}
        />
      }
      below={below}
      learning={raceContent}
    />
  );
}
