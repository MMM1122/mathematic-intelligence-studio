"use client";
import { useMemo, useRef, useState } from "react";
import { useT } from "@/i18n";
import { getExperiment } from "@/data/experiment-registry";
import { chaosContent } from "@/data/learning/art2";
import { ArtShell, type ViewMode } from "@/components/studio/ArtShell";
import { ExperimentControls, loadSavedParams, useSpaceToPlay } from "@/components/studio/ExperimentControls";
import { Note, Readout, Section, Segmented, Select, Slider } from "@/components/controls";
import { Tex } from "@/components/learning/Tex";
import { LineChart } from "@/components/visualizations/LineChart";
import { useCanvas, usePlayback } from "@/components/visualizations/useCanvas";
import { readPalette, withAlpha } from "@/lib/renderers/canvas";
import { DEFAULT_PENDULUM as PP, bifurcation, bobPositions, detectPeriod, implicitMidpoint, logistic, lyapunov, pendulumEnergy, rk4, type PState } from "@/lib/simulations/chaos";
import { fmt, linspace } from "@/lib/math/numeric";

const meta = getExperiment("chaos-garden")!;
type Integrator = "midpoint" | "rk4";

interface Params {
  system: "pendulum" | "logistic";
  theta1: number;
  theta2: number;
  logEps: number;
  dt: number;
  integrator: Integrator;
  r: number;
  rMin: number;
  rMax: number;
}
const DEFAULT: Params = { system: "pendulum", theta1: 2.2, theta2: 2.6, logEps: -6, dt: 0.01, integrator: "midpoint", r: 3.83, rMin: 2.6, rMax: 4 };
const TRAIL = 900;

interface Sim {
  a: PState;
  b: PState;
  shadow: PState; // same start as a, other integrator (energy comparison)
  t: number;
  trailA: [number, number][];
  trailB: [number, number][];
  sep: number[];
  eA: number[];
  eS: number[];
}

export default function ChaosGarden() {
  const t = useT();
  const [p, setP] = useState<Params>(() => ({ ...DEFAULT, ...loadSavedParams<Params>("chaos-garden") }));
  const [view, setView] = useState<ViewMode>("art");
  const [showTrails, setShowTrails] = useState(true);
  const [showEq, setShowEq] = useState(true);
  const centerRef = useRef<HTMLDivElement>(null);
  const init = (q: Params): Sim => {
    const a: PState = [q.theta1, q.theta2, 0, 0];
    return { a, b: [q.theta1 + Math.pow(10, q.logEps), q.theta2, 0, 0], shadow: [...a], t: 0, trailA: [], trailB: [], sep: [], eA: [], eS: [] };
  };
  const [sim, setSim] = useState<Sim>(() => init(p));
  const E0 = pendulumEnergy([p.theta1, p.theta2, 0, 0], PP);
  const set = (q: Partial<Params>) => {
    const np = { ...p, ...q };
    setP(np);
    setSim(init(np));
  };
  const stepOnce = (s: Sim, k: number): Sim => {
    const main = p.integrator === "midpoint" ? implicitMidpoint : rk4;
    const other = p.integrator === "midpoint" ? rk4 : implicitMidpoint;
    let { a, b, shadow, t: tt } = s;
    const trailA = s.trailA.slice();
    const trailB = s.trailB.slice();
    const sep = s.sep.slice();
    const eA = s.eA.slice();
    const eS = s.eS.slice();
    for (let i = 0; i < k; i++) {
      a = main(a, p.dt, PP);
      b = main(b, p.dt, PP);
      shadow = other(shadow, p.dt, PP);
      tt += p.dt;
      trailA.push(bobPositions(a, PP)[1]);
      trailB.push(bobPositions(b, PP)[1]);
      const d = Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2], a[3] - b[3]);
      sep.push(Math.max(1e-16, d));
      eA.push(Math.max(1e-16, Math.abs((pendulumEnergy(a, PP) - E0) / E0)));
      eS.push(Math.max(1e-16, Math.abs((pendulumEnergy(shadow, PP) - E0) / E0)));
    }
    const cut = (x: unknown[], n: number) => (x.length > n ? x.slice(x.length - n) : x);
    return { a, b, shadow, t: tt, trailA: cut(trailA, TRAIL) as [number, number][], trailB: cut(trailB, TRAIL) as [number, number][], sep: cut(sep, 6000) as number[], eA: cut(eA, 6000) as number[], eS: cut(eS, 6000) as number[] };
  };
  const pb = usePlayback((k) => {
    if (p.system === "pendulum") setSim((s) => stepOnce(s, k));
  }, Math.round(1 / p.dt), 8);
  useSpaceToPlay(pb.toggle);

  const bif = useMemo(() => (p.system === "logistic" ? bifurcation(p.rMin, p.rMax, 700) : []), [p.system, p.rMin, p.rMax]);
  const lyap = useMemo(() => {
    if (p.system !== "logistic") return { rs: [] as number[], l: [] as number[] };
    const rs = linspace(p.rMin, p.rMax, 300);
    return { rs, l: rs.map((r) => lyapunov(r, 1500)) };
  }, [p.system, p.rMin, p.rMax]);
  const period = useMemo(() => (p.system === "logistic" ? detectPeriod(p.r) : 0), [p.system, p.r]);
  const lamR = useMemo(() => (p.system === "logistic" ? lyapunov(p.r, 20000) : 0), [p.system, p.r]);

  const { ref } = useCanvas((ctx, { w, h }) => {
    const pal = readPalette();
    ctx.fillStyle = pal.bg;
    ctx.fillRect(0, 0, w, h);
    if (p.system === "pendulum") {
      const L = Math.min(w, h) / 4.6;
      const cx = w / 2;
      const cy = h * 0.42;
      const P = (q: [number, number]) => [cx + q[0] * L, cy - q[1] * L] as [number, number];
      if (showTrails) {
        for (const [trail, col] of [[sim.trailA, pal.gold], [sim.trailB, pal.c2]] as const) {
          for (let i = 1; i < trail.length; i++) {
            ctx.strokeStyle = withAlpha(col.startsWith("#") ? col : "#d6b77a", (i / trail.length) * 0.9);
            ctx.lineWidth = 1.4;
            ctx.beginPath();
            ctx.moveTo(...P(trail[i - 1]));
            ctx.lineTo(...P(trail[i]));
            ctx.stroke();
          }
        }
      }
      for (const [s, col] of [[sim.b, pal.c2], [sim.a, pal.gold]] as const) {
        const [b1, b2] = bobPositions(s, PP);
        ctx.strokeStyle = pal.ink;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(...P(b1));
        ctx.lineTo(...P(b2));
        ctx.stroke();
        for (const b of [b1, b2]) {
          ctx.fillStyle = col;
          ctx.beginPath();
          ctx.arc(...P(b), 7, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.fillStyle = pal.ink;
      ctx.beginPath();
      ctx.arc(cx, cy, 3, 0, Math.PI * 2);
      ctx.fill();
      if (showEq && view === "science") {
        ctx.fillStyle = pal.ink;
        ctx.font = "13px var(--font-inter)";
        ctx.fillText(`t = ${fmt(sim.t, 4)} s   gold: θ₁(0) = ${p.theta1}   blue: θ₁(0) + 10^${p.logEps}`, 14, 22);
        ctx.fillStyle = pal.inkDim;
        ctx.fillText(`state separation ${fmt(sim.sep.at(-1) ?? Math.pow(10, p.logEps), 3)}   relative energy error (${p.integrator}) ${fmt(sim.eA.at(-1) ?? 0, 3)}`, 14, 42);
      }
      if (sim.trailA.length === 0) {
        ctx.fillStyle = pal.muted;
        ctx.font = "13px var(--font-inter)";
        ctx.textAlign = "center";
        ctx.fillText(t({ en: "Press Play (or Space) to release both pendulums.", zh: "按播放（或空格）释放两个摆。" }), w / 2, h - 30);
        ctx.textAlign = "left";
      }
    } else {
      const pad = 30;
      const X = (r: number) => pad + ((r - p.rMin) / (p.rMax - p.rMin)) * (w - 2 * pad);
      const Y = (x: number) => h - pad - x * (h - 2 * pad - 30);
      ctx.fillStyle = withAlpha(pal.gold.startsWith("#") ? pal.gold : "#d6b77a", 0.35);
      for (const col of bif) for (const x of col.xs) ctx.fillRect(X(col.r), Y(x), 1, 1);
      ctx.strokeStyle = pal.c3;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(X(p.r), pad);
      ctx.lineTo(X(p.r), h - pad);
      ctx.stroke();
      ctx.fillStyle = pal.muted;
      ctx.font = "11px var(--font-jetbrains)";
      for (const r of linspace(p.rMin, p.rMax, 6)) ctx.fillText(fmt(r, 3), X(r) - 10, h - pad + 16);
      if (showEq && view === "science") {
        ctx.fillStyle = pal.ink;
        ctx.font = "13px var(--font-inter)";
        ctx.fillText(`x(n+1) = r·x(n)·(1 − x(n)): long-run values for each r (700 columns × 160 values)`, 14, 22);
      }
    }
  });

  const { ref: cobwebRef } = useCanvas((ctx, { w, h }) => {
    if (p.system !== "logistic") return;
    const pal = readPalette();
    const S = Math.min(w, h) - 20;
    const ox = (w - S) / 2;
    const oy = 10;
    const X = (x: number) => ox + x * S;
    const Y = (y: number) => oy + S - y * S;
    ctx.strokeStyle = pal.lineStrong;
    ctx.strokeRect(ox, oy, S, S);
    ctx.beginPath();
    ctx.moveTo(X(0), Y(0));
    ctx.lineTo(X(1), Y(1));
    ctx.stroke();
    ctx.strokeStyle = pal.gold;
    ctx.beginPath();
    for (let i = 0; i <= 200; i++) {
      const x = i / 200;
      if (i) ctx.lineTo(X(x), Y(logistic(p.r, x)));
      else ctx.moveTo(X(x), Y(logistic(p.r, x)));
    }
    ctx.stroke();
    let x = 0.2;
    ctx.strokeStyle = withAlpha(pal.c2.startsWith("#") ? pal.c2 : "#8fb8c9", 0.8);
    ctx.beginPath();
    ctx.moveTo(X(x), Y(0));
    for (let i = 0; i < 120; i++) {
      const y = logistic(p.r, x);
      ctx.lineTo(X(x), Y(y));
      ctx.lineTo(X(y), Y(y));
      x = y;
    }
    ctx.stroke();
  });

  const panel = (
    <>
      <Section title={t({ en: "System", zh: "系统" })}>
        <Segmented ariaLabel="System" value={p.system} options={[{ value: "pendulum", label: t({ en: "Double pendulum", zh: "双摆" }) }, { value: "logistic", label: t({ en: "Logistic map", zh: "Logistic 映射" }) }]} onChange={(system) => set({ system })} />
      </Section>
      {p.system === "pendulum" ? (
        <>
          <Section title={t({ en: "Initial conditions", zh: "初始条件" })}>
            <Slider label="\theta_1(0)" tex value={p.theta1} min={-3.1} max={3.1} step={0.01} onChange={(theta1) => set({ theta1 })} />
            <Slider label="\theta_2(0)" tex value={p.theta2} min={-3.1} max={3.1} step={0.01} onChange={(theta2) => set({ theta2 })} />
            <Slider label={t({ en: "Offset ε = 10^k (blue pendulum)", zh: "偏移 ε = 10^k（蓝色摆）" })} value={p.logEps} min={-12} max={-1} step={1} onChange={(logEps) => set({ logEps })} />
          </Section>
          <Section title={t({ en: "Integrator", zh: "积分器" })}>
            <Select label={t({ en: "Method", zh: "方法" })} value={p.integrator} options={[{ value: "midpoint", label: t({ en: "implicit midpoint (symplectic)", zh: "隐式中点（辛）" }) }, { value: "rk4", label: "RK4" }]} onChange={(integrator) => set({ integrator })} />
            <Slider label="\Delta t" tex value={p.dt} min={0.002} max={0.04} step={0.001} onChange={(dt) => set({ dt })} />
            <Readout
              rows={[
                ["t", fmt(sim.t, 4)],
                [t({ en: "energy H(0)", zh: "能量 H(0)" }), fmt(E0, 5)],
                [`|ΔH/H| ${p.integrator}`, fmt(sim.eA.at(-1) ?? 0, 3)],
                [`|ΔH/H| ${p.integrator === "midpoint" ? "rk4" : "midpoint"}`, fmt(sim.eS.at(-1) ?? 0, 3)],
              ]}
            />
            <Note>{t({ en: "m₁ = m₂ = 1 kg, l₁ = l₂ = 1 m, g = 9.81 m/s², no friction.", zh: "m₁ = m₂ = 1 kg，l₁ = l₂ = 1 m，g = 9.81 m/s²，无摩擦。" })}</Note>
          </Section>
        </>
      ) : (
        <Section title={t({ en: "Logistic map", zh: "Logistic 映射" })}>
          <div className="text-[13px]">
            <Tex math="x_{n+1} = r\,x_n(1-x_n)" />
          </div>
          <Slider label="r" value={p.r} min={p.rMin} max={p.rMax} step={0.001} onChange={(r) => setP((o) => ({ ...o, r }))} />
          <Slider label={t({ en: "r from", zh: "r 起点" })} value={p.rMin} min={1} max={3.9} step={0.01} onChange={(rMin) => setP((o) => ({ ...o, rMin: Math.min(rMin, o.rMax - 0.05), r: Math.max(o.r, rMin) }))} />
          <Slider label={t({ en: "r to", zh: "r 终点" })} value={p.rMax} min={1.1} max={4} step={0.01} onChange={(rMax) => setP((o) => ({ ...o, rMax: Math.max(rMax, o.rMin + 0.05), r: Math.min(o.r, rMax) }))} />
          <Readout
            rows={[
              [t({ en: "detected period", zh: "检测到的周期" }), period ? period : t({ en: "none ≤ 64 (chaotic or long)", zh: "≤ 64 内无（混沌或长周期）" })],
              [t({ en: "Lyapunov exponent λ", zh: "李雅普诺夫指数 λ" }), fmt(lamR, 4)],
            ]}
          />
          <canvas ref={cobwebRef} className="h-[220px] w-full" role="img" aria-label="Cobweb plot of the logistic map" />
          <Note>{t({ en: "Cobweb: start at x = 0.2, go up to the curve, across to the diagonal, repeat.", zh: "蛛网图：从 x = 0.2 出发，竖直到曲线，水平到对角线，重复。" })}</Note>
        </Section>
      )}
    </>
  );

  return (
    <ArtShell
      meta={meta}
      mode={view}
      setMode={setView}
      centerRef={centerRef}
      canvas={<canvas ref={ref} className="h-full w-full" role="img" aria-label={p.system === "pendulum" ? "Two double pendulums with nearly identical starts" : "Bifurcation diagram of the logistic map"} />}
      panel={panel}
      controls={
        <ExperimentControls
          experimentId="chaos-garden"
          title={t(meta.title)}
          saveKind="artwork"
          playback={p.system === "pendulum" ? { ...pb, restart: () => setSim(init(p)), stepForward: () => setSim((s) => stepOnce(s, 1)), clock: `t = ${sim.t.toFixed(2)} s` } : undefined}
          onReset={() => set(DEFAULT)}
          onRandomize={() => set({ theta1: Number((Math.random() * 5 - 2.5).toFixed(2)), theta2: Number((Math.random() * 5 - 2.5).toFixed(2)) })}
          toggles={{ equations: [showEq, setShowEq], ...(p.system === "pendulum" ? { trails: [showTrails, setShowTrails] as [boolean, (v: boolean) => void] } : {}) }}
          fullscreenRef={centerRef}
          canvasRef={ref}
          getState={() => ({ ...p, t: sim.t, separation: sim.sep.at(-1), energyError: sim.eA.at(-1), period, lyapunov: lamR })}
        />
      }
      below={
        <div className="px-4 py-5">
          {p.system === "pendulum" ? (
            <div className="grid gap-6 lg:grid-cols-2">
              <div>
                <h3 className="mb-2 font-mono text-[11px] uppercase tracking-[0.12em] text-muted">{t({ en: "Separation of the two pendulums (state space)", zh: "两个摆的分离（状态空间）" })}</h3>
                <LineChart ariaLabel="Separation between the two pendulums over time" logY xLabel="step" series={[{ label: "‖Δs‖", values: sim.sep, color: "c3" }]} />
              </div>
              <div>
                <h3 className="mb-2 font-mono text-[11px] uppercase tracking-[0.12em] text-muted">{t({ en: "Relative energy error, same start", zh: "相对能量误差（相同起点）" })}</h3>
                <LineChart ariaLabel="Relative energy error for both integrators" logY xLabel="step" series={[{ label: p.integrator, values: sim.eA, color: "gold" }, { label: p.integrator === "midpoint" ? "rk4" : "midpoint", values: sim.eS, color: "c2" }]} />
              </div>
            </div>
          ) : (
            <>
              <h3 className="mb-2 font-mono text-[11px] uppercase tracking-[0.12em] text-muted">{t({ en: "Lyapunov exponent λ(r) (N = 1500 per point)", zh: "李雅普诺夫指数 λ(r)（每点 N = 1500）" })}</h3>
              <LineChart ariaLabel="Lyapunov exponent versus r" xLabel="r" marker={p.r} series={[{ label: "λ(r)", xs: lyap.rs, values: lyap.l, color: "gold" }, { label: "0", xs: lyap.rs, values: lyap.rs.map(() => 0), color: "inkDim", dash: [3, 3] }]} height={180} />
            </>
          )}
        </div>
      }
      learning={chaosContent}
    />
  );
}
