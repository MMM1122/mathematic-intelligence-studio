"use client";
import { useMemo, useRef, useState } from "react";
import { useT } from "@/i18n";
import { getExperiment } from "@/data/experiment-registry";
import { probabilityUniverseContent } from "@/data/learning/foundations2";
import { ArtShell, type ViewMode } from "@/components/studio/ArtShell";
import { ExperimentControls, loadSavedParams, useSpaceToPlay } from "@/components/studio/ExperimentControls";
import { Note, Readout, Section, Segmented, Slider } from "@/components/controls";
import { Tex } from "@/components/learning/Tex";
import { LineChart } from "@/components/visualizations/LineChart";
import { useCanvas, usePlayback } from "@/components/visualizations/useCanvas";
import { label, readPalette, withAlpha } from "@/lib/renderers/canvas";
import { brownianStep, distStep, meanSquaredDisplacement, rowNormalize, sampleNext, stationary, totalVariation, walkDistribution, walkStep, type Particle2 } from "@/lib/simulations/probability";
import { createRng, type Rng } from "@/lib/math/random";
import { fmt } from "@/lib/math/numeric";

const meta = getExperiment("probability-universe")!;
type System = "walk" | "brownian" | "markov";
interface Params { system: System; seed: number; walkers: number; p: number; D: number; drift: number; particles: number; P: number[][] }
const DEFAULT: Params = { system: "walk", seed: 4, walkers: 3000, p: 0.5, D: 1, drift: 0, particles: 1500, P: [[0.6, 0.3, 0.1], [0.1, 0.7, 0.2], [0.4, 0.1, 0.5]] };
const TRACE = 80;
const DT = 0.05;

interface Sim {
  t: number;
  pos: Int32Array;
  traces: number[][];
  ps: Particle2[];
  origin: Particle2[];
  msd: number[];
  state: number;
  visits: number[];
  pi: number[];
  tv: number[];
}

function init(p: Params): Sim {
  const rng = createRng(p.seed);
  const origin = Array.from({ length: p.particles }, () => ({ x: rng.normal(0, 0.5), y: rng.normal(0, 0.5) }));
  return { t: 0, pos: new Int32Array(p.walkers), traces: Array.from({ length: Math.min(TRACE, p.walkers) }, () => [0]), ps: origin, origin, msd: [0], state: 0, visits: [0, 0, 0], pi: [1, 0, 0], tv: [] };
}

export default function ProbabilityUniverse() {
  const t = useT();
  const [p, setP] = useState<Params>(() => ({ ...DEFAULT, ...loadSavedParams<Params>("probability-universe") }));
  const [view, setView] = useState<ViewMode>("art");
  const [showEq, setShowEq] = useState(true);
  const [showTrails, setShowTrails] = useState(true);
  const [sim, setSim] = useState<Sim>(() => init(p));
  const rng = useRef<Rng>(createRng(p.seed + 1));
  const trail = useRef<HTMLCanvasElement | null>(null);
  const centerRef = useRef<HTMLDivElement>(null);
  const PN = useMemo(() => rowNormalize(p.P), [p.P]);
  const piStar = useMemo(() => stationary(PN), [PN]);
  const restart = (q: Params = p) => {
    rng.current = createRng(q.seed + 1);
    trail.current = null;
    setSim(init(q));
  };
  const set = (q: Partial<Params>, reinit = true) => {
    const next = { ...p, ...q };
    setP(next);
    if (reinit) restart(next);
  };
  const advance = (s: Sim, n: number): Sim => {
    let { pos, traces, ps, msd, state, visits, pi, tv } = s;
    let tt = s.t;
    for (let i = 0; i < n; i++) {
      tt++;
      if (p.system === "walk") {
        pos = walkStep(pos, p.p, rng.current);
        traces = traces.map((tr, k) => (tr.length > 400 ? [...tr.slice(-400), pos[k]] : [...tr, pos[k]]));
      } else if (p.system === "brownian") {
        ps = brownianStep(ps, p.D, DT, rng.current, [p.drift, 0]);
        msd = [...msd, meanSquaredDisplacement(ps, s.origin)];
      } else {
        state = sampleNext(state, PN, rng.current);
        visits = visits.map((v, k) => v + (k === state ? 1 : 0));
        pi = distStep(pi, PN);
        if (piStar) tv = [...tv, totalVariation(pi, piStar)];
      }
    }
    return { ...s, t: tt, pos, traces, ps, msd, state, visits, pi, tv };
  };
  const pb = usePlayback((n) => setSim((s) => advance(s, n)), p.system === "markov" ? 6 : 30, 4);
  useSpaceToPlay(pb.toggle);

  const { ref } = useCanvas((ctx, { w, h }) => {
    const pal = readPalette();
    ctx.fillStyle = pal.bg;
    ctx.fillRect(0, 0, w, h);
    if (p.system === "walk") {
      const T = Math.max(50, sim.t);
      const spread = Math.max(10, 3.5 * Math.sqrt(4 * T * p.p * (1 - p.p)) + Math.abs(T * (2 * p.p - 1)));
      const histW = w * 0.28, plotW = w - histW - 20;
      const yOf = (x: number) => h / 2 - (x / spread) * (h * 0.45);
      if (showTrails) {
        ctx.lineWidth = 1;
        sim.traces.forEach((tr, k) => {
          ctx.strokeStyle = withAlpha(k % 3 ? pal.sage : pal.gold, 0.35);
          ctx.beginPath();
          const off = Math.max(0, sim.t - (tr.length - 1));
          tr.forEach((x, i) => {
            const px = 10 + ((off + i) / T) * plotW;
            if (i) ctx.lineTo(px, yOf(x));
            else ctx.moveTo(px, yOf(x));
          });
          ctx.stroke();
        });
      }
      // ±2σ envelope
      ctx.strokeStyle = withAlpha(pal.inkDim.startsWith("#") ? pal.inkDim : "#999", 0.6);
      ctx.setLineDash([4, 4]);
      for (const sgn of [-1, 1]) {
        ctx.beginPath();
        for (let i = 0; i <= 100; i++) {
          const tt = (i / 100) * T;
          const m = tt * (2 * p.p - 1) + sgn * 2 * Math.sqrt(4 * tt * p.p * (1 - p.p));
          const px = 10 + (tt / T) * plotW;
          if (i) ctx.lineTo(px, yOf(m));
          else ctx.moveTo(px, yOf(m));
        }
        ctx.stroke();
      }
      ctx.setLineDash([]);
      // histogram (simulated) vs exact distribution
      if (sim.t > 0) {
        const counts = new Map<number, number>();
        for (const x of sim.pos) counts.set(x, (counts.get(x) ?? 0) + 1);
        const exact = walkDistribution(sim.t, p.p);
        const maxP = Math.max(...exact.map((e) => e.prob));
        const x0 = w - histW;
        const barH = Math.max(1, ((h * 0.9) / spread) * 1);
        for (const [x, c] of counts) {
          const len = ((c / sim.pos.length) / maxP) * (histW - 20);
          ctx.fillStyle = withAlpha(pal.sage.startsWith("#") ? pal.sage : "#A8C3AE", 0.7);
          ctx.fillRect(x0, yOf(x) - barH / 2, len, barH);
        }
        ctx.fillStyle = pal.gold;
        for (const e of exact) if (e.prob > 1e-6) ctx.fillRect(x0 + (e.prob / maxP) * (histW - 20) - 1, yOf(e.x) - barH / 2, 3, barH);
      }
      if (showEq && view === "science") {
        const xs = Array.from(sim.pos);
        const m = xs.reduce((a, b) => a + b, 0) / xs.length;
        const v = xs.reduce((a, b) => a + (b - m) ** 2, 0) / xs.length;
        label(ctx, `t = ${sim.t}   mean ${fmt(m, 3)} (exact ${fmt(sim.t * (2 * p.p - 1), 3)})   variance ${fmt(v, 4)} (exact ${fmt(4 * sim.t * p.p * (1 - p.p), 4)})`, [14, 22], pal.ink, 13);
        label(ctx, t({ en: "right: simulated positions (bars) vs exact binomial (gold ticks); dashed: mean ± 2σ", zh: "右侧：模拟位置（柱）与精确二项分布（金色刻度）；虚线：均值 ± 2σ" }), [14, 42], pal.inkDim, 12);
      }
    } else if (p.system === "brownian") {
      const S = Math.min(w, h) / 24;
      const cx = w / 2, cy = h / 2;
      if (showTrails) {
        let tc = trail.current;
        if (!tc || tc.width !== Math.ceil(w) || tc.height !== Math.ceil(h)) {
          tc = document.createElement("canvas");
          tc.width = Math.ceil(w);
          tc.height = Math.ceil(h);
          trail.current = tc;
        }
        const tctx = tc.getContext("2d")!;
        tctx.fillStyle = withAlpha(pal.bg.startsWith("#") ? pal.bg : "#0B1410", 0.06);
        tctx.fillRect(0, 0, tc.width, tc.height);
        tctx.fillStyle = withAlpha(pal.gold.startsWith("#") ? pal.gold : "#D6B77A", 0.35);
        for (const q of sim.ps) tctx.fillRect(cx + q.x * S - 0.6, cy - q.y * S - 0.6, 1.2, 1.2);
        ctx.drawImage(tc, 0, 0, w, h);
      }
      ctx.fillStyle = pal.ink;
      for (const q of sim.ps) ctx.fillRect(cx + q.x * S - 1, cy - q.y * S - 1, 2, 2);
      const r = Math.sqrt(4 * p.D * sim.t * DT + 0.5);
      ctx.strokeStyle = pal.c2;
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      ctx.arc(cx + p.drift * sim.t * DT * S, cy, r * S, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      if (showEq && view === "science") label(ctx, `t = ${fmt(sim.t * DT, 3)}   MSD = ${fmt(sim.msd.at(-1) ?? 0, 4)}   4Dt = ${fmt(4 * p.D * sim.t * DT, 4)}   dashed circle: √(4Dt + initial spread)`, [14, 22], pal.ink, 13);
    } else {
      const R = Math.min(w, h) * 0.3;
      const centers: [number, number][] = [0, 1, 2].map((k) => [w / 2 + R * Math.cos(-Math.PI / 2 + (k * 2 * Math.PI) / 3), h / 2 + R * Math.sin(-Math.PI / 2 + (k * 2 * Math.PI) / 3)]);
      const total = sim.visits.reduce((a, b) => a + b, 0) || 1;
      for (let i = 0; i < 3; i++)
        for (let j = 0; j < 3; j++) {
          if (i === j || PN[i][j] < 1e-3) continue;
          const [a, b] = [centers[i], centers[j]];
          const nx = (b[1] - a[1]), ny = -(b[0] - a[0]);
          const L = Math.hypot(nx, ny) || 1;
          const off = 10;
          ctx.strokeStyle = withAlpha(pal.sage.startsWith("#") ? pal.sage : "#A8C3AE", 0.3 + 0.7 * PN[i][j]);
          ctx.lineWidth = 1 + 6 * PN[i][j];
          ctx.beginPath();
          ctx.moveTo(a[0] + (nx / L) * off, a[1] + (ny / L) * off);
          ctx.lineTo(b[0] + (nx / L) * off, b[1] + (ny / L) * off);
          ctx.stroke();
          label(ctx, fmt(PN[i][j], 2), [(a[0] + b[0]) / 2 + (nx / L) * 22, (a[1] + b[1]) / 2 + (ny / L) * 22], pal.inkDim, 11, "center");
        }
      centers.forEach(([x, y], k) => {
        const rr = 26 + 40 * sim.pi[k];
        ctx.fillStyle = withAlpha(pal.forest.startsWith("#") ? pal.forest : "#345A46", 0.85);
        ctx.beginPath();
        ctx.arc(x, y, rr, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = k === sim.state ? pal.gold : pal.lineStrong;
        ctx.lineWidth = k === sim.state ? 4 : 1.5;
        ctx.stroke();
        label(ctx, String.fromCharCode(65 + k), [x, y + 5], pal.ink, 16, "center");
        label(ctx, `πₜ ${fmt(sim.pi[k], 3)} · visits ${fmt(sim.visits[k] / total, 3)}${piStar ? ` · π* ${fmt(piStar[k], 3)}` : ""}`, [x, y + rr + 18], pal.ink, 11.5, "center");
      });
      if (showEq && view === "science") label(ctx, `step ${sim.t}: circle size = exact πₜ = π₀Pᵗ; gold ring = simulated token`, [14, 22], pal.ink, 13);
    }
  });

  const panel = (
    <>
      <Section title={t({ en: "System", zh: "系统" })}>
        <Segmented ariaLabel="System" value={p.system} options={[{ value: "walk", label: t({ en: "Random walk", zh: "随机游走" }) }, { value: "brownian", label: t({ en: "Brownian", zh: "布朗运动" }) }, { value: "markov", label: t({ en: "Markov chain", zh: "马尔可夫链" }) }]} onChange={(system) => { pb.setPlaying(false); set({ system }); }} />
      </Section>
      {p.system === "walk" && (
        <Section title={t({ en: "±1 random walk", zh: "±1 随机游走" })}>
          <Slider label={t({ en: "P(step = +1)", zh: "P(步长 = +1)" })} value={p.p} min={0.05} max={0.95} step={0.01} onChange={(v) => set({ p: v })} />
          <Slider label={t({ en: "Walkers", zh: "行者数" })} value={p.walkers} min={100} max={10000} step={100} onChange={(walkers) => set({ walkers })} />
          <div className="text-[13px]"><Tex math="\mathbb{E}S_t = t(2p-1),\quad \operatorname{Var}S_t = 4tp(1-p)" /></div>
        </Section>
      )}
      {p.system === "brownian" && (
        <Section title={t({ en: "Brownian motion (Δt = 0.05)", zh: "布朗运动（Δt = 0.05）" })}>
          <Slider label={t({ en: "Diffusion D", zh: "扩散系数 D" })} value={p.D} min={0.05} max={3} step={0.05} onChange={(D) => set({ D })} />
          <Slider label={t({ en: "Drift (x direction)", zh: "漂移（x 方向）" })} value={p.drift} min={-1} max={1} step={0.05} onChange={(drift) => set({ drift })} />
          <Slider label={t({ en: "Particles", zh: "粒子数" })} value={p.particles} min={100} max={4000} step={100} onChange={(particles) => set({ particles })} />
          <Note>{t({ en: "Drift shifts the whole cloud but MSD is measured from each particle's start, so it then grows like 4Dt + (vt)².", zh: "漂移会整体平移粒子云，但 MSD 从每个粒子的起点度量，因此增长为 4Dt + (vt)²。" })}</Note>
        </Section>
      )}
      {p.system === "markov" && (
        <Section title={t({ en: "Transition weights (rows are normalised)", zh: "转移权重（按行归一化）" })}>
          {[0, 1, 2].map((i) => (
            <div key={i} className="grid grid-cols-3 gap-x-2">
              {[0, 1, 2].map((j) => (
                <Slider key={j} label={`${String.fromCharCode(65 + i)}→${String.fromCharCode(65 + j)}`} value={p.P[i][j]} min={0} max={1} step={0.05} onChange={(v) => set({ P: p.P.map((r, a) => r.map((x, b) => (a === i && b === j ? v : x))) })} />
              ))}
            </div>
          ))}
          <Readout rows={[[t({ en: "stationary π*", zh: "平稳分布 π*" }), piStar ? piStar.map((x) => fmt(x, 3)).join(", ") : t({ en: "not unique", zh: "不唯一" })], [t({ en: "TV distance ‖πₜ − π*‖", zh: "全变差距离 ‖πₜ − π*‖" }), fmt(sim.tv.at(-1) ?? NaN, 3)]]} />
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
      canvas={<canvas ref={ref} className="h-full w-full" role="img" aria-label={p.system === "walk" ? "Random walk paths and position histogram" : p.system === "brownian" ? "Cloud of Brownian particles" : "Three-state Markov chain"} />}
      panel={panel}
      controls={
        <ExperimentControls
          experimentId="probability-universe"
          title={t(meta.title)}
          saveKind="artwork"
          playback={{ ...pb, restart: () => { restart(); pb.setPlaying(true); }, stepForward: () => setSim((s) => advance(s, 1)), clock: `t = ${sim.t}` }}
          onReset={() => { setP(DEFAULT); restart(DEFAULT); }}
          onRandomize={() => set({ seed: Math.floor(Math.random() * 1e6) })}
          seed={[p.seed, (seed) => set({ seed })]}
          toggles={{ equations: [showEq, setShowEq], trails: [showTrails, (v: boolean) => { setShowTrails(v); trail.current = null; }] }}
          fullscreenRef={centerRef}
          canvasRef={ref}
          getState={() => ({ ...p, t: sim.t, msd: sim.msd.at(-1), pi: sim.pi, visits: sim.visits, stationary: piStar })}
        />
      }
      below={
        p.system === "brownian" ? (
          <div className="px-4 py-5">
            <h3 className="mb-2 font-mono text-[11px] uppercase tracking-[0.12em] text-muted">{t({ en: "Mean squared displacement vs the prediction 4Dt", zh: "均方位移与预测 4Dt" })}</h3>
            <LineChart ariaLabel="MSD versus time" xLabel="step" series={[{ label: "MSD", values: sim.msd, color: "gold" }, { label: "4Dt (+ drift²t²)", values: sim.msd.map((_, i) => 4 * p.D * i * DT + (p.drift * i * DT) ** 2), color: "c2", dash: [4, 4] }]} height={180} />
          </div>
        ) : p.system === "markov" ? (
          <div className="px-4 py-5">
            <h3 className="mb-2 font-mono text-[11px] uppercase tracking-[0.12em] text-muted">{t({ en: "Distance from the stationary distribution (log scale)", zh: "与平稳分布的距离（对数坐标）" })}</h3>
            <LineChart ariaLabel="Total variation distance versus step" logY xLabel="step" series={[{ label: "‖πₜ − π*‖_TV", values: sim.tv.map((v) => Math.max(1e-16, v)), color: "gold" }]} height={170} />
          </div>
        ) : undefined
      }
      learning={probabilityUniverseContent}
    />
  );
}
