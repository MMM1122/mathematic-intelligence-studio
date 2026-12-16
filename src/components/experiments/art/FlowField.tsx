"use client";
import { useEffect, useRef, useState } from "react";
import { useT } from "@/i18n";
import { getExperiment } from "@/data/experiment-registry";
import { flowContent } from "@/data/learning/art";
import { ArtShell, type ViewMode } from "@/components/studio/ArtShell";
import { ExperimentControls, loadSavedParams, useSpaceToPlay } from "@/components/studio/ExperimentControls";
import { Readout, Section, Select, Slider } from "@/components/controls";
import { Tex } from "@/components/learning/Tex";
import { useReducedMotion } from "@/components/visualizations/useCanvas";
import { createRng, randomSeed } from "@/lib/math/random";
import { readPalette, withAlpha } from "@/lib/renderers/canvas";
import { useSettings } from "@/stores/settings";

const meta = getExperiment("flow-field")!;
type FieldId = "waves" | "vortex" | "sink" | "saddle" | "dipole" | "gradient";

const FIELDS: Record<FieldId, { label: string; tex: string; v: (x: number, y: number, t: number) => [number, number] }> = {
  waves: { label: "Travelling waves", tex: "v = (\\sin(1.3y + 0.2t) + \\tfrac12\\cos 0.7x,\\ \\cos(1.1x - 0.15t) - \\tfrac12\\sin 0.9y)", v: (x, y, t) => [Math.sin(1.3 * y + 0.2 * t) + 0.5 * Math.cos(0.7 * x), Math.cos(1.1 * x - 0.15 * t) - 0.5 * Math.sin(0.9 * y)] },
  vortex: { label: "Vortex", tex: "v = \\frac{(-y,\\ x)}{x^2+y^2+0.5}", v: (x, y) => { const r = x * x + y * y + 0.5; return [(-y / r) * 3, (x / r) * 3]; } },
  sink: { label: "Spiral sink", tex: "v = (-0.3x - y,\\ x - 0.3y)", v: (x, y) => [-0.3 * x - y, x - 0.3 * y] },
  saddle: { label: "Saddle", tex: "v = (x,\\ -y)", v: (x, y) => [0.5 * x, -0.5 * y] },
  dipole: { label: "Two vortices", tex: "v = \\sum_{i}\\pm\\frac{(-(y-y_i),\\ x-x_i)}{\\|p - p_i\\|^2+0.3}", v: (x, y) => { const a = (x - 1.5) ** 2 + y * y + 0.3; const b = (x + 1.5) ** 2 + y * y + 0.3; return [(-y / a + y / b) * 2, ((x - 1.5) / a - (x + 1.5) / b) * 2]; } },
  gradient: { label: "Gradient flow −∇f", tex: "v = -\\nabla\\big(0.05\\|p\\|^2 - \\cos x\\cos y\\big)", v: (x, y) => [-(0.1 * x + Math.sin(x) * Math.cos(y)) * 2, -(0.1 * y + Math.cos(x) * Math.sin(y)) * 2] },
};

interface Params {
  field: FieldId;
  count: number;
  dt: number;
  fade: number;
  seed: number;
}
const DEFAULT: Params = { field: "waves", count: 2500, dt: 0.02, fade: 0.05, seed: 3 };

export default function FlowField() {
  const t = useT();
  const [p, setP] = useState<Params>(() => ({ ...DEFAULT, ...loadSavedParams<Params>("flow-field") }));
  const [view, setView] = useState<ViewMode>("art");
  const [playing, setPlaying] = useState(true);
  const [speed, setSpeed] = useState(1);
  const [simTime, setSimTime] = useState(0);
  const [showTrails, setShowTrails] = useState(true);
  const [showGrid, setShowGrid] = useState(false);
  const [showEq, setShowEq] = useState(true);
  const [restartKey, setRestartKey] = useState(0);
  const reduced = useReducedMotion();
  const theme = useSettings((s) => s.theme);
  const ref = useRef<HTMLCanvasElement>(null);
  const centerRef = useRef<HTMLDivElement>(null);
  const state = useRef({ parts: [] as [number, number][], time: 0, step: false });
  const live = useRef({ playing, speed, showTrails, showGrid, reduced });
  useEffect(() => {
    live.current = { playing, speed, showTrails, showGrid, reduced };
  });
  useSpaceToPlay(() => setPlaying((x) => !x));

  useEffect(() => {
    const c = ref.current;
    if (!c) return;
    const ctx = c.getContext("2d")!;
    const pal = readPalette();
    const rng = createRng(p.seed);
    const W = 4.5;
    state.current.parts = Array.from({ length: p.count }, () => [rng.uniform(-W, W), rng.uniform(-W, W)]);
    state.current.time = 0;
    let w = 0;
    let h = 0;
    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = c.clientWidth;
      h = c.clientHeight;
      c.width = w * dpr;
      c.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.fillStyle = pal.bg;
      ctx.fillRect(0, 0, w, h);
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(c);
    const f = FIELDS[p.field].v;
    let raf = 0;
    let frames = 0;
    const frame = () => {
      const st = state.current;
      const { playing, speed, showTrails, showGrid, reduced } = live.current;
      const run = (playing && !reduced && !document.hidden) || st.step;
      if (run) {
        st.step = false;
        const scale = Math.min(w, h) / (2 * W);
        ctx.fillStyle = withAlpha(pal.bg.startsWith("#") ? pal.bg : "#0b1410", showTrails ? p.fade : 1);
        ctx.fillRect(0, 0, w, h);
        if (showGrid) {
          ctx.strokeStyle = pal.grid;
          for (let gx = -4; gx <= 4; gx++) {
            ctx.beginPath();
            ctx.moveTo(w / 2 + gx * scale, 0);
            ctx.lineTo(w / 2 + gx * scale, h);
            ctx.moveTo(0, h / 2 + gx * scale);
            ctx.lineTo(w, h / 2 + gx * scale);
            ctx.stroke();
          }
        }
        ctx.fillStyle = withAlpha(pal.sage.startsWith("#") ? pal.sage : "#a8c3ae", 0.7);
        const sub = Math.max(1, Math.round(speed));
        for (const q of st.parts) {
          for (let k = 0; k < sub; k++) {
            const v = f(q[0], q[1], st.time);
            q[0] += p.dt * v[0] * (speed < 1 ? speed : 1);
            q[1] += p.dt * v[1] * (speed < 1 ? speed : 1);
          }
          if (Math.abs(q[0]) > W * 1.4 || Math.abs(q[1]) > W * 1.4 || !Number.isFinite(q[0])) {
            q[0] = rng.uniform(-W, W);
            q[1] = rng.uniform(-W, W);
          }
          ctx.fillRect(w / 2 + q[0] * scale, h / 2 - q[1] * scale, 1.4, 1.4);
        }
        st.time += p.dt * sub;
        if (++frames % 15 === 0) setSimTime(st.time);
      }
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
    };
  }, [p, theme, restartKey]);

  const panel = (
    <>
      <Section title={t({ en: "Vector field", zh: "向量场" })}>
        <Select label={t({ en: "Field", zh: "场" })} value={p.field} options={(Object.keys(FIELDS) as FieldId[]).map((k) => ({ value: k, label: FIELDS[k].label }))} onChange={(field) => setP({ ...p, field })} />
        {showEq && (
          <div className="overflow-x-auto text-[12px]">
            <Tex display math={FIELDS[p.field].tex} />
            <Tex display math={"p_{k+1} = p_k + \\Delta t\\, v(p_k)"} />
          </div>
        )}
      </Section>
      <Section title={t({ en: "Particles", zh: "粒子" })}>
        <Slider label={t({ en: "Count (capped at 8000)", zh: "数量（上限 8000）" })} value={p.count} min={100} max={8000} step={100} onChange={(count) => setP({ ...p, count })} />
        <Slider label="Δt" value={p.dt} min={0.002} max={0.1} step={0.001} onChange={(dt) => setP({ ...p, dt })} />
        <Slider label={t({ en: "Trail fade", zh: "轨迹淡出" })} value={p.fade} min={0.01} max={0.5} step={0.01} onChange={(fade) => setP({ ...p, fade })} />
        <Readout rows={[[t({ en: "simulation time", zh: "仿真时间" }), simTime.toFixed(2)]]} />
      </Section>
    </>
  );

  return (
    <ArtShell
      meta={meta}
      mode={view}
      setMode={setView}
      centerRef={centerRef}
      canvas={<canvas ref={ref} className="h-full w-full" role="img" aria-label="Particles flowing through a vector field" />}
      panel={panel}
      controls={
        <ExperimentControls
          experimentId="flow-field"
          title={t(meta.title)}
          saveKind="artwork"
          playback={{ playing, toggle: () => setPlaying((x) => !x), restart: () => setRestartKey((k) => k + 1), stepForward: () => (state.current.step = true), speed, setSpeed, clock: `t = ${simTime.toFixed(2)}` }}
          onReset={() => setP(DEFAULT)}
          onRandomize={() => setP({ ...p, seed: randomSeed() })}
          seed={[p.seed, (seed) => setP({ ...p, seed })]}
          toggles={{ grid: [showGrid, setShowGrid], equations: [showEq, setShowEq], trails: [showTrails, setShowTrails] }}
          fullscreenRef={centerRef}
          canvasRef={ref}
          getState={() => ({ ...p })}
        />
      }
      learning={flowContent}
    />
  );
}
