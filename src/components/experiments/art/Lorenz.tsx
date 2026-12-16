"use client";
import { useMemo, useRef, useState } from "react";
import { useT } from "@/i18n";
import { getExperiment } from "@/data/experiment-registry";
import { lorenzContent } from "@/data/learning/art";
import { ArtShell, type ViewMode } from "@/components/studio/ArtShell";
import { ExperimentControls, loadSavedParams, useSpaceToPlay } from "@/components/studio/ExperimentControls";
import { Note, Readout, Section, Slider } from "@/components/controls";
import { Tex } from "@/components/learning/Tex";
import { LineChart } from "@/components/visualizations/LineChart";
import { useCanvas, usePlayback } from "@/components/visualizations/useCanvas";
import { distance3, rk4Step, type V3 } from "@/lib/simulations/lorenz";
import { readPalette, withAlpha } from "@/lib/renderers/canvas";
import { fmt } from "@/lib/math/numeric";

const meta = getExperiment("lorenz")!;
const MAX_STEPS = 20000;

interface Params {
  sigma: number;
  rho: number;
  beta: number;
  dt: number;
  epsilon: number;
  start: V3;
}
const DEFAULT: Params = { sigma: 10, rho: 28, beta: 8 / 3, dt: 0.005, epsilon: 1e-6, start: [1, 1, 1] };

export default function Lorenz() {
  const t = useT();
  const [p, setP] = useState<Params>(() => ({ ...DEFAULT, ...loadSavedParams<Params>("lorenz") }));
  const [view, setView] = useState<ViewMode>("art");
  const init = (q: Params) => ({ a: [q.start] as V3[], b: [[q.start[0] + q.epsilon, q.start[1], q.start[2]]] as V3[] });
  const [traj, setTraj] = useState(() => init(p));
  const [angle, setAngle] = useState(0.7);
  const [showGrid, setShowGrid] = useState(false);
  const [showEq, setShowEq] = useState(true);
  const [showTrails, setShowTrails] = useState(true);
  const centerRef = useRef<HTMLDivElement>(null);
  const dragX = useRef<number | null>(null);

  const params = { sigma: p.sigma, rho: p.rho, beta: p.beta };
  const advance = (n: number) =>
    setTraj((tr) => {
      if (tr.a.length >= MAX_STEPS) return tr;
      const a = tr.a.slice();
      const b = tr.b.slice();
      for (let k = 0; k < n; k++) {
        a.push(rk4Step(a[a.length - 1], p.dt, params));
        b.push(rk4Step(b[b.length - 1], p.dt, params));
      }
      return { a, b };
    });
  const pb = usePlayback((n) => {
    advance(n);
    setAngle((x) => (view === "art" ? x + 0.002 * n : x));
  }, 240, 40);
  useSpaceToPlay(pb.toggle);
  const restart = (q = p) => setTraj(init(q));
  const update = (patch: Partial<Params>) => {
    const q = { ...p, ...patch };
    setP(q);
    restart(q);
  };

  const sep = useMemo(() => {
    const out: number[] = [];
    const xs: number[] = [];
    const stride = Math.max(1, Math.floor(traj.a.length / 400));
    for (let i = 0; i < traj.a.length; i += stride) {
      out.push(distance3(traj.a[i], traj.b[i]));
      xs.push(i * p.dt);
    }
    return { out, xs };
  }, [traj, p.dt]);

  const { ref } = useCanvas((ctx, { w, h }) => {
    const pal = readPalette();
    const s = Math.min(w, h) / 58;
    const cx = w / 2;
    const cy = h * 0.88;
    const P = (q: V3): [number, number] => [cx + (q[0] * Math.cos(angle) - q[1] * Math.sin(angle)) * s, cy - q[2] * s];
    if (traj.a.length < 2) {
      ctx.fillStyle = pal.muted;
      ctx.font = "13px var(--font-inter)";
      ctx.textAlign = "center";
      ctx.fillText(t({ en: "Press Play (or Space) to integrate the Lorenz equations with RK4.", zh: "按播放（或空格）用 RK4 积分 Lorenz 方程。" }), w / 2, h / 2);
      ctx.textAlign = "left";
    }
    if (showGrid) {
      ctx.strokeStyle = pal.grid;
      for (let z = 0; z <= 50; z += 10) {
        const A = P([-25 * Math.cos(angle), 25 * Math.sin(angle), z]);
        ctx.beginPath();
        ctx.moveTo(0, A[1]);
        ctx.lineTo(w, A[1]);
        ctx.stroke();
      }
    }
    const draw = (arr: V3[], color: string) => {
      const n = arr.length;
      const from = showTrails ? Math.max(1, n - 6000) : Math.max(1, n - 200);
      ctx.lineWidth = 1.2;
      for (let i = from; i < n; i++) {
        const A = P(arr[i - 1]);
        const B = P(arr[i]);
        ctx.strokeStyle = withAlpha(color, 0.15 + (0.85 * (i - from)) / Math.max(1, n - from));
        ctx.beginPath();
        ctx.moveTo(A[0], A[1]);
        ctx.lineTo(B[0], B[1]);
        ctx.stroke();
      }
      const L = P(arr[n - 1]);
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(L[0], L[1], 4, 0, 7);
      ctx.fill();
    };
    draw(traj.b, pal.c2.startsWith("#") ? pal.c2 : "#8fb8c9");
    draw(traj.a, pal.gold.startsWith("#") ? pal.gold : "#d6b77a");
    if (showEq && view === "science") {
      ctx.fillStyle = pal.inkDim;
      ctx.font = "12px var(--font-jetbrains), monospace";
      ctx.fillText(`t = ${((traj.a.length - 1) * p.dt).toFixed(2)}   ‖Δ‖ = ${fmt(distance3(traj.a[traj.a.length - 1], traj.b[traj.b.length - 1]), 3)}   RK4, Δt = ${p.dt}`, 14, 22);
    }
  });

  const last = traj.a[traj.a.length - 1];
  const panel = (
    <>
      <Section title={t({ en: "System", zh: "系统" })}>
        <Tex display math={"\\begin{aligned}\\dot x &= \\sigma(y-x)\\\\ \\dot y &= x(\\rho-z)-y\\\\ \\dot z &= xy-\\beta z\\end{aligned}"} />
        <Slider label="σ" value={p.sigma} min={0.1} max={30} step={0.1} onChange={(sigma) => update({ sigma })} />
        <Slider label="ρ" value={p.rho} min={0.1} max={60} step={0.1} onChange={(rho) => update({ rho })} />
        <Slider label="β" value={p.beta} min={0.1} max={6} step={0.01} onChange={(beta) => update({ beta })} />
      </Section>
      <Section title={t({ en: "Integration & initial conditions", zh: "积分与初值" })}>
        <Slider label="Δt (simulation step)" value={p.dt} min={0.001} max={0.02} step={0.001} onChange={(dt) => update({ dt })} />
        <Slider label={t({ en: "log₁₀ ε (initial offset of 2nd trajectory)", zh: "log₁₀ ε（第二条轨迹的初始偏移）" })} value={Math.log10(p.epsilon)} min={-12} max={0} step={0.5} onChange={(v) => update({ epsilon: Math.pow(10, v) })} />
        <Readout
          rows={[
            [t({ en: "time", zh: "时间" }), ((traj.a.length - 1) * p.dt).toFixed(3)],
            [t({ en: "steps", zh: "步数" }), traj.a.length - 1],
            ["(x, y, z)", `(${fmt(last[0], 2)}, ${fmt(last[1], 2)}, ${fmt(last[2], 2)})`],
            [t({ en: "separation", zh: "两轨迹距离" }), fmt(distance3(last, traj.b[traj.b.length - 1]), 3)],
          ]}
        />
        {traj.a.length >= MAX_STEPS && <Note>{t({ en: "Step cap reached (20,000) to bound memory. Restart to continue.", zh: "已达到步数上限（20,000）以限制内存。重新开始以继续。" })}</Note>}
        <Note>{t({ en: "Drag horizontally on the canvas to rotate the view.", zh: "在画布上水平拖动以旋转视角。" })}</Note>
      </Section>
    </>
  );

  return (
    <ArtShell
      meta={meta}
      mode={view}
      setMode={setView}
      centerRef={centerRef}
      canvas={
        <canvas
          ref={ref}
          className="h-full w-full touch-none"
          role="img"
          aria-label="Two Lorenz trajectories starting very close together"
          onPointerDown={(e) => {
            dragX.current = e.clientX;
            e.currentTarget.setPointerCapture(e.pointerId);
          }}
          onPointerMove={(e) => {
            if (dragX.current === null) return;
            setAngle((a) => a + (e.clientX - dragX.current!) * 0.01);
            dragX.current = e.clientX;
          }}
          onPointerUp={() => (dragX.current = null)}
        />
      }
      panel={panel}
      below={
        <div>
          <h3 className="mb-1 text-[13px] text-ink">{t({ en: "Separation between the two trajectories (log scale)", zh: "两条轨迹之间的距离（对数刻度）" })}</h3>
          <LineChart ariaLabel="Separation over time" series={[{ label: "‖a(t) − b(t)‖", values: sep.out, xs: sep.xs, color: "c2" }]} logY xLabel="t" />
          <p className="mt-1 text-[12px] text-ink-dim">{t({ en: "Observation: roughly straight growth on a log scale means exponential divergence, until saturation at the attractor's size.", zh: "观察：对数刻度上近似直线增长意味着指数发散，直至在吸引子尺度饱和。" })}</p>
        </div>
      }
      controls={
        <ExperimentControls
          experimentId="lorenz"
          title={t(meta.title)}
          saveKind="artwork"
          playback={{
            ...pb,
            restart: () => restart(),
            stepForward: () => advance(1),
            stepBack: () => setTraj((tr) => (tr.a.length > 1 ? { a: tr.a.slice(0, -1), b: tr.b.slice(0, -1) } : tr)),
            canBack: traj.a.length > 1,
            clock: `t = ${((traj.a.length - 1) * p.dt).toFixed(2)}`,
          }}
          onReset={() => update(DEFAULT)}
          onRandomize={() => update({ start: [Number((Math.random() * 20 - 10).toFixed(2)), Number((Math.random() * 20 - 10).toFixed(2)), Number((Math.random() * 30 + 5).toFixed(2))] })}
          toggles={{ grid: [showGrid, setShowGrid], equations: [showEq, setShowEq], trails: [showTrails, setShowTrails] }}
          fullscreenRef={centerRef}
          canvasRef={ref}
          getState={() => ({ ...p, steps: traj.a.length - 1, final: { a: last, b: traj.b[traj.b.length - 1] } })}
        />
      }
      learning={lorenzContent}
    />
  );
}
