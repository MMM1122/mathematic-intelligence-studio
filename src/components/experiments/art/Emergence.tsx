"use client";
import { useRef, useState } from "react";
import { useT } from "@/i18n";
import { getExperiment } from "@/data/experiment-registry";
import { emergenceContent } from "@/data/learning/art2";
import { ArtShell, type ViewMode } from "@/components/studio/ArtShell";
import { ExperimentControls, loadSavedParams, useSpaceToPlay } from "@/components/studio/ExperimentControls";
import { Btn, Note, Readout, Section, Segmented, Select, Slider } from "@/components/controls";
import { Tex } from "@/components/learning/Tex";
import { LineChart } from "@/components/visualizations/LineChart";
import { useCanvas, usePlayback } from "@/components/visualizations/useCanvas";
import { hexToRgb, readPalette, withAlpha } from "@/lib/renderers/canvas";
import {
  GS_PRESETS, LIFE_RULES, PATTERNS, boidsStep, grayScottStep, gridHash, initBoids, initGrayScott, lifeStep, meanNearestNeighbour,
  polarization, population, randomGrid, ruleString, stamp, sum, type Boid, type GrayScott,
} from "@/lib/simulations/emergence";
import { mulberry32 } from "@/lib/math/random";
import { fmt } from "@/lib/math/numeric";

const meta = getExperiment("emergence")!;
type System = "life" | "boids" | "rd";
type RuleKey = keyof typeof LIFE_RULES;
type PatternKey = keyof typeof PATTERNS;
type PresetKey = keyof typeof GS_PRESETS;

interface Params {
  system: System;
  seed: number;
  rule: RuleKey;
  density: number;
  pattern: PatternKey;
  nBoids: number;
  separation: number;
  alignment: number;
  cohesion: number;
  radius: number;
  noise: number;
  preset: PresetKey;
  F: number;
  k: number;
}
const DEFAULT: Params = {
  system: "life", seed: 7, rule: "conway", density: 0.3, pattern: "gosper",
  nBoids: 120, separation: 1.5, alignment: 1, cohesion: 1, radius: 50, noise: 0.1,
  preset: "mitosis", F: 0.0367, k: 0.0649,
};

const LW = 120, LH = 80; // Life grid
const BW = 800, BH = 500; // boids world
const RW = 180, RH = 120; // reaction–diffusion grid
const HIST = 600;

interface Sim {
  gen: number;
  grid: Uint8Array;
  boids: Boid[];
  rd: GrayScott;
  hist: number[];
  hist2: number[];
  period: { p: number; since: number } | null;
}

function initSim(p: Params, blank = false): Sim {
  return {
    gen: 0,
    grid: blank ? new Uint8Array(LW * LH) : randomGrid(LW, LH, p.density, p.seed),
    boids: initBoids(p.nBoids, BW, BH, p.seed),
    rd: initGrayScott(RW, RH, p.seed),
    hist: [],
    hist2: [],
    period: null,
  };
}

export default function Emergence() {
  const t = useT();
  const [p, setP] = useState<Params>(() => ({ ...DEFAULT, ...loadSavedParams<Params>("emergence") }));
  const [view, setView] = useState<ViewMode>("art");
  const [showEq, setShowEq] = useState(true);
  const [showTrails, setShowTrails] = useState(true);
  const [sim, setSim] = useState<Sim>(() => initSim(p));
  const seen = useRef(new Map<number, number>());
  const rand = useRef(mulberry32(p.seed));
  const centerRef = useRef<HTMLDivElement>(null);
  const trailCanvas = useRef<HTMLCanvasElement | null>(null);

  const set = (q: Partial<Params>, reinit = false) => {
    const next = { ...p, ...q };
    setP(next);
    if (reinit) restart(next);
  };
  const restart = (q: Params = p, blank = false) => {
    seen.current.clear();
    rand.current = mulberry32(q.seed);
    trailCanvas.current = null;
    setSim(initSim(q, blank));
  };

  const advance = (s: Sim, n: number): Sim => {
    let { grid, boids, rd, period } = s;
    let gen = s.gen;
    const hist = s.hist.slice(-HIST);
    const hist2 = s.hist2.slice(-HIST);
    for (let i = 0; i < n; i++) {
      gen++;
      if (p.system === "life") {
        grid = lifeStep(grid, LW, LH, LIFE_RULES[p.rule].rule);
        if (!period) {
          const h = gridHash(grid);
          const prev = seen.current.get(h);
          if (prev !== undefined) period = { p: gen - prev, since: prev };
          else seen.current.set(h, gen);
        }
        hist.push(population(grid));
      } else if (p.system === "boids") {
        boids = boidsStep(boids, BW, BH, { separation: p.separation, alignment: p.alignment, cohesion: p.cohesion, radius: p.radius, sepRadius: 14, maxSpeed: 3, noise: p.noise }, rand.current);
        hist.push(polarization(boids));
        if (gen % 5 === 0) hist2.push(meanNearestNeighbour(boids, BW, BH));
      } else {
        rd = grayScottStep(rd, { F: p.F, k: p.k, Du: 1, Dv: 0.5, dt: 1 });
        if (gen % 10 === 0) hist.push(sum(rd.v) / rd.v.length);
      }
    }
    return { gen, grid, boids, rd, hist, hist2, period };
  };

  const stepsPerSecond = p.system === "rd" ? 400 : p.system === "life" ? 15 : 60;
  const pb = usePlayback((n) => setSim((s) => advance(s, n)), stepsPerSecond, p.system === "rd" ? 16 : 4);
  useSpaceToPlay(pb.toggle);

  const { ref } = useCanvas((ctx, { w, h }) => {
    const pal = readPalette();
    ctx.fillStyle = pal.bg;
    ctx.fillRect(0, 0, w, h);
    if (p.system === "life") {
      const c = Math.min(w / LW, h / LH);
      const ox = (w - c * LW) / 2, oy = (h - c * LH) / 2;
      if (view === "science") {
        ctx.strokeStyle = withAlpha(pal.line, 0.5);
        ctx.lineWidth = 0.5;
        ctx.strokeRect(ox, oy, c * LW, c * LH);
      }
      ctx.fillStyle = pal.sage;
      for (let y = 0; y < LH; y++)
        for (let x = 0; x < LW; x++) if (sim.grid[y * LW + x]) ctx.fillRect(ox + x * c + 0.5, oy + y * c + 0.5, c - 1, c - 1);
    } else if (p.system === "boids") {
      const s = Math.min(w / BW, h / BH);
      const ox = (w - s * BW) / 2, oy = (h - s * BH) / 2;
      // persistent trail layer
      if (showTrails) {
        let tc = trailCanvas.current;
        if (!tc || tc.width !== Math.ceil(w) || tc.height !== Math.ceil(h)) {
          tc = document.createElement("canvas");
          tc.width = Math.ceil(w);
          tc.height = Math.ceil(h);
          trailCanvas.current = tc;
        }
        const tctx = tc.getContext("2d")!;
        tctx.fillStyle = withAlpha(pal.bg, 0.08);
        tctx.fillRect(0, 0, tc.width, tc.height);
        tctx.fillStyle = withAlpha(pal.gold, 0.5);
        for (const b of sim.boids) tctx.fillRect(ox + b.x * s - 0.75, oy + b.y * s - 0.75, 1.5, 1.5);
        ctx.drawImage(tc, 0, 0, w, h);
      }
      for (const b of sim.boids) {
        const a = Math.atan2(b.vy, b.vx);
        const x = ox + b.x * s, y = oy + b.y * s;
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(a);
        ctx.fillStyle = pal.ink;
        ctx.beginPath();
        ctx.moveTo(7, 0);
        ctx.lineTo(-5, 3.5);
        ctx.lineTo(-3, 0);
        ctx.lineTo(-5, -3.5);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
      if (view === "science" && sim.boids.length) {
        const b = sim.boids[0];
        ctx.strokeStyle = withAlpha(pal.c2, 0.8);
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.arc(ox + b.x * s, oy + b.y * s, p.radius * s, 0, 2 * Math.PI);
        ctx.stroke();
        ctx.setLineDash([]);
      }
    } else {
      const img = ctx.createImageData(RW, RH);
      const lo = pal.bg.startsWith("#") ? hexToRgb(pal.bg) : [11, 20, 16];
      const mid = pal.forest.startsWith("#") ? hexToRgb(pal.forest) : [52, 90, 70];
      const hi = pal.gold.startsWith("#") ? hexToRgb(pal.gold) : [214, 183, 122];
      for (let i = 0; i < RW * RH; i++) {
        const v = Math.min(1, Math.max(0, sim.rd.v[i] * 3));
        const [a, b, f] = v < 0.5 ? [lo, mid, v * 2] : [mid, hi, (v - 0.5) * 2];
        img.data[4 * i] = a[0] + (b[0] - a[0]) * f;
        img.data[4 * i + 1] = a[1] + (b[1] - a[1]) * f;
        img.data[4 * i + 2] = a[2] + (b[2] - a[2]) * f;
        img.data[4 * i + 3] = 255;
      }
      const off = document.createElement("canvas");
      off.width = RW;
      off.height = RH;
      off.getContext("2d")!.putImageData(img, 0, 0);
      const c = Math.min(w / RW, h / RH);
      ctx.imageSmoothingEnabled = true;
      ctx.drawImage(off, (w - c * RW) / 2, (h - c * RH) / 2, c * RW, c * RH);
    }
    if (showEq && view === "science") {
      ctx.fillStyle = pal.ink;
      ctx.font = "13px var(--font-inter)";
      const txt =
        p.system === "life" ? `${ruleString(LIFE_RULES[p.rule].rule)}   generation ${sim.gen}   population ${population(sim.grid)}`
          : p.system === "boids" ? `N = ${sim.boids.length}   step ${sim.gen}   polarisation ${fmt(polarization(sim.boids), 3)}`
            : `F = ${fmt(p.F, 4)}  k = ${fmt(p.k, 4)}   step ${sim.gen}`;
      ctx.fillText(txt, 14, 22);
      if (p.system === "boids") {
        ctx.fillStyle = pal.inkDim;
        ctx.fillText(t({ en: "dashed circle: perception radius of one boid", zh: "虚线圆：一只 boid 的感知半径" }), 14, 42);
      }
    }
    if (sim.gen === 0 && !pb.playing) {
      ctx.fillStyle = pal.inkDim;
      ctx.font = "13px var(--font-inter)";
      ctx.fillText(t({ en: "Press Play (or Space) to run", zh: "按播放（或空格）开始运行" }), 14, h - 16);
    }
  });

  const onClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    const mx = e.clientX - r.left, my = e.clientY - r.top;
    if (p.system === "life") {
      const c = Math.min(r.width / LW, r.height / LH);
      const x = Math.floor((mx - (r.width - c * LW) / 2) / c);
      const y = Math.floor((my - (r.height - c * LH) / 2) / c);
      if (x < 0 || y < 0 || x >= LW || y >= LH) return;
      setSim((s) => {
        const g = s.grid.slice();
        g[y * LW + x] ^= 1;
        seen.current.clear();
        return { ...s, grid: g, period: null };
      });
    } else if (p.system === "rd") {
      const c = Math.min(r.width / RW, r.height / RH);
      const cx = Math.floor((mx - (r.width - c * RW) / 2) / c);
      const cy = Math.floor((my - (r.height - c * RH) / 2) / c);
      setSim((s) => {
        const u = s.rd.u.slice(), v = s.rd.v.slice();
        for (let dy = -3; dy <= 3; dy++)
          for (let dx = -3; dx <= 3; dx++) {
            const i = ((cy + dy + RH) % RH) * RW + ((cx + dx + RW) % RW);
            u[i] = 0.5;
            v[i] = 0.25;
          }
        return { ...s, rd: { ...s.rd, u, v } };
      });
    }
  };

  const stampPattern = () => {
    seen.current.clear();
    const cells = PATTERNS[p.pattern];
    const pw = Math.max(...cells.map((c) => c[0])) + 1;
    const ph = Math.max(...cells.map((c) => c[1])) + 1;
    setSim((s) => ({ ...s, grid: stamp(LW, LH, cells, Math.floor((LW - pw) / 2), Math.floor((LH - ph) / 2), s.grid.slice()), period: null }));
  };

  const lifePanel = (
    <>
      <Section title={t({ en: "Rule", zh: "规则" })}>
        <Select label={t({ en: "Birth / survival", zh: "诞生 / 存活" })} value={p.rule} options={Object.entries(LIFE_RULES).map(([value, r]) => ({ value: value as RuleKey, label: r.label }))} onChange={(rule) => { set({ rule }); seen.current.clear(); setSim((s) => ({ ...s, period: null })); }} />
        <Slider label={t({ en: "Random density", zh: "随机密度" })} value={p.density} min={0.05} max={0.8} step={0.01} onChange={(density) => set({ density }, true)} />
        <div className="flex flex-wrap gap-2">
          <Btn variant="outline" onClick={() => restart()}>{t({ en: "New random soup", zh: "新的随机初态" })}</Btn>
          <Btn variant="outline" onClick={() => restart(p, true)}>{t({ en: "Clear", zh: "清空" })}</Btn>
        </div>
      </Section>
      <Section title={t({ en: "Patterns", zh: "图案" })}>
        <Select label={t({ en: "Pattern", zh: "图案" })} value={p.pattern} options={[
          { value: "glider", label: t({ en: "Glider", zh: "滑翔机" }) },
          { value: "lwss", label: t({ en: "Lightweight spaceship", zh: "轻型飞船" }) },
          { value: "blinker", label: t({ en: "Blinker (period 2)", zh: "闪烁器（周期 2）" }) },
          { value: "block", label: t({ en: "Block (still life)", zh: "方块（静物）" }) },
          { value: "rpentomino", label: "R-pentomino" },
          { value: "gosper", label: t({ en: "Gosper glider gun", zh: "Gosper 滑翔机枪" }) },
        ]} onChange={(pattern) => set({ pattern })} />
        <Btn variant="outline" onClick={stampPattern}>{t({ en: "Stamp at centre", zh: "放到中央" })}</Btn>
        <Note>{t({ en: "Click a cell to toggle it. The grid wraps around at the edges.", zh: "点击单元格可切换其状态。网格边缘首尾相接。" })}</Note>
        <Readout rows={[
          [t({ en: "generation", zh: "代数" }), sim.gen],
          [t({ en: "population", zh: "种群" }), population(sim.grid)],
          [t({ en: "periodic?", zh: "是否周期" }), sim.period ? t({ en: `yes: period ${sim.period.p} from gen ${sim.period.since}`, zh: `是：从第 ${sim.period.since} 代起周期 ${sim.period.p}` }) : t({ en: "not detected yet", zh: "尚未检测到" })],
        ]} />
        <Note>{t({ en: "Periodicity is detected by an exact repeat of the whole grid, so a single glider moving forever on an otherwise empty torus is also reported (on this 120 × 80 grid it returns after 4 × 240 = 960 generations).", zh: "周期性通过整张网格完全重复来检测，所以在空环面上永远移动的单个滑翔机也会被报告（在这个 120 × 80 的网格上，经过 4 × 240 = 960 代后回到原处）。" })}</Note>
      </Section>
    </>
  );

  const boidsPanel = (
    <Section title={t({ en: "Three local rules", zh: "三条局部规则" })}>
      <Slider label={t({ en: "Separation", zh: "分离" })} value={p.separation} min={0} max={4} step={0.05} onChange={(separation) => set({ separation })} />
      <Slider label={t({ en: "Alignment", zh: "对齐" })} value={p.alignment} min={0} max={4} step={0.05} onChange={(alignment) => set({ alignment })} />
      <Slider label={t({ en: "Cohesion", zh: "聚合" })} value={p.cohesion} min={0} max={4} step={0.05} onChange={(cohesion) => set({ cohesion })} />
      <Slider label={t({ en: "Perception radius", zh: "感知半径" })} value={p.radius} min={10} max={150} step={1} onChange={(radius) => set({ radius })} />
      <Slider label={t({ en: "Noise", zh: "噪声" })} value={p.noise} min={0} max={2} step={0.01} onChange={(noise) => set({ noise })} />
      <Slider label={t({ en: "Number of boids", zh: "个体数" })} value={p.nBoids} min={10} max={300} step={5} onChange={(nBoids) => set({ nBoids }, true)} />
      <Readout rows={[
        [t({ en: "polarisation", zh: "极化度" }), fmt(polarization(sim.boids), 3)],
        [t({ en: "mean nearest-neighbour distance", zh: "平均最近邻距离" }), fmt(meanNearestNeighbour(sim.boids, BW, BH), 3)],
      ]} />
      <Note>{t({ en: "Polarisation is near 1/√N for random headings and 1 when all boids fly the same way.", zh: "随机朝向时极化度约为 1/√N，所有个体同向时为 1。" })}</Note>
    </Section>
  );

  const rdPanel = (
    <Section title={t({ en: "Gray–Scott", zh: "Gray–Scott 模型" })}>
      <div className="text-[13px]">
        <Tex math="\partial_t v = D_v\nabla^2 v + uv^2 - (F+k)v" />
      </div>
      <Select label={t({ en: "Preset", zh: "预设" })} value={p.preset} options={Object.entries(GS_PRESETS).map(([value, g]) => ({ value: value as PresetKey, label: t(g) }))} onChange={(preset) => set({ preset, F: GS_PRESETS[preset].F, k: GS_PRESETS[preset].k })} />
      <Slider label="F" tex value={p.F} min={0.005} max={0.08} step={0.0005} onChange={(F) => set({ F })} />
      <Slider label="k" tex value={p.k} min={0.03} max={0.075} step={0.0005} onChange={(k) => set({ k })} />
      <Btn variant="outline" onClick={() => restart()}>{t({ en: "Re-seed", zh: "重新播种" })}</Btn>
      <Readout rows={[[t({ en: "step", zh: "步数" }), sim.gen], [t({ en: "mean v", zh: "v 的均值" }), fmt(sum(sim.rd.v) / sim.rd.v.length, 4)]]} />
      <Note>{t({ en: "Click the canvas to drop more V. Patterns take a few thousand steps to develop; D_u = 1, D_v = 0.5, Δt = 1.", zh: "点击画布可加入更多 V。图案需要几千步才能形成；D_u = 1，D_v = 0.5，Δt = 1。" })}</Note>
    </Section>
  );

  const panel = (
    <>
      <Section title={t({ en: "System", zh: "系统" })}>
        <Segmented ariaLabel="System" value={p.system} options={[{ value: "life", label: t({ en: "Life", zh: "生命游戏" }) }, { value: "boids", label: "Boids" }, { value: "rd", label: t({ en: "Reaction–diffusion", zh: "反应扩散" }) }]} onChange={(system) => { pb.setPlaying(false); set({ system }, true); }} />
      </Section>
      {p.system === "life" ? lifePanel : p.system === "boids" ? boidsPanel : rdPanel}
    </>
  );

  const chart =
    p.system === "life" ? { title: t({ en: "Population per generation", zh: "每代种群数" }), series: [{ label: "population", values: sim.hist, color: "sage" as const }], x: "generation" }
      : p.system === "boids" ? { title: t({ en: "Polarisation (order parameter)", zh: "极化度（序参量）" }), series: [{ label: "polarisation", values: sim.hist, color: "gold" as const }], x: "step" }
        : { title: t({ en: "Mean concentration of V (every 10 steps)", zh: "V 的平均浓度（每 10 步）" }), series: [{ label: "mean v", values: sim.hist, color: "c2" as const }], x: "step / 10" };

  return (
    <ArtShell
      meta={meta}
      mode={view}
      setMode={setView}
      centerRef={centerRef}
      canvas={<canvas ref={ref} onClick={onClick} className={`h-full w-full ${p.system === "boids" ? "" : "cursor-crosshair"}`} role="img" aria-label={p.system === "life" ? "Game of Life grid; click to toggle cells" : p.system === "boids" ? "Flock of boids" : "Gray–Scott reaction–diffusion; click to add V"} />}
      panel={panel}
      controls={
        <ExperimentControls
          experimentId="emergence"
          title={t(meta.title)}
          saveKind="artwork"
          playback={{ ...pb, restart: () => restart(), stepForward: () => setSim((s) => advance(s, p.system === "rd" ? 20 : 1)), clock: `${p.system === "life" ? "gen" : "step"} ${sim.gen}` }}
          onReset={() => { setP(DEFAULT); restart(DEFAULT); }}
          onRandomize={() => set({ seed: Math.floor(Math.random() * 100000) }, true)}
          seed={[p.seed, (seed) => set({ seed }, true)]}
          toggles={{ equations: [showEq, setShowEq], ...(p.system === "boids" ? { trails: [showTrails, (v: boolean) => { setShowTrails(v); trailCanvas.current = null; }] as [boolean, (v: boolean) => void] } : {}) }}
          fullscreenRef={centerRef}
          canvasRef={ref}
          getState={() => ({ ...p, generation: sim.gen, period: sim.period, history: sim.hist.slice(-200) })}
        />
      }
      below={
        <div className="px-4 py-5">
          <h3 className="mb-2 font-mono text-[11px] uppercase tracking-[0.12em] text-muted">{chart.title}</h3>
          <LineChart ariaLabel={chart.title} xLabel={chart.x} series={chart.series} height={180} />
        </div>
      }
      learning={emergenceContent}
    />
  );
}
