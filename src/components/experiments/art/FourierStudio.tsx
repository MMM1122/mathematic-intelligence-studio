"use client";
import { useMemo, useRef, useState } from "react";
import { useT } from "@/i18n";
import { getExperiment } from "@/data/experiment-registry";
import { fourierContent } from "@/data/learning/art";
import { ArtShell, type ViewMode } from "@/components/studio/ArtShell";
import { ExperimentControls, loadSavedParams, useSpaceToPlay } from "@/components/studio/ExperimentControls";
import { Btn, Note, Readout, Section, Segmented, Slider } from "@/components/controls";
import { useCanvas, usePlayback } from "@/components/visualizations/useCanvas";
import { dft, evaluateSeries, presetShape, resampleClosed, sortByAmplitude, squareWavePartialSum, type Complex } from "@/lib/simulations/fourier";
import { readPalette, withAlpha } from "@/lib/renderers/canvas";
import { fmt } from "@/lib/math/numeric";

const meta = getExperiment("fourier")!;
type Shape = "heart" | "star" | "square" | "trefoil" | "drawn";

interface Params {
  mode: "shape" | "square-wave";
  shape: Shape;
  K: number;
  phaseTwist: number;
  drawn?: Complex[];
}

export default function FourierStudio() {
  const t = useT();
  const [p, setP] = useState<Params>(() => ({ mode: "shape", shape: "heart", K: 24, phaseTwist: 0, ...loadSavedParams<Params>("fourier") }));
  const [view, setView] = useState<ViewMode>("science");
  const [time, setTime] = useState(0);
  const [drawing, setDrawing] = useState<Complex[] | null>(null);
  const [showGrid, setShowGrid] = useState(false);
  const [showEq, setShowEq] = useState(true);
  const [showTrails, setShowTrails] = useState(true);
  const centerRef = useRef<HTMLDivElement>(null);

  const samples = useMemo(() => (p.shape === "drawn" && p.drawn ? resampleClosed(p.drawn, 256) : presetShape(p.shape === "drawn" ? "heart" : p.shape, 256)), [p.shape, p.drawn]);
  const coeffs = useMemo(() => sortByAmplitude(dft(samples)), [samples]);
  const used = useMemo(() => coeffs.slice(0, p.K).map((c) => ({ ...c, phase: c.phase + p.phaseTwist * Math.abs(c.freq) })), [coeffs, p.K, p.phaseTwist]);
  const energyTotal = coeffs.reduce((s, c) => s + c.amp * c.amp, 0);
  const energyKept = used.reduce((s, c) => s + c.amp * c.amp, 0);
  const reconErr = useMemo(() => samples.reduce((s, z, n) => {
    const a = evaluateSeries(used, n / samples.length);
    return s + (a.re - z.re) ** 2 + (a.im - z.im) ** 2;
  }, 0) / samples.length, [samples, used]);

  const pb = usePlayback((n) => {
    setTime((x) => x + n / 600);
  }, 60);
  useSpaceToPlay(pb.toggle);

  const { ref } = useCanvas((ctx, { w, h }) => {
    const pal = readPalette();
    if (showGrid) {
      ctx.strokeStyle = pal.grid;
      for (let x = 0; x < w; x += 40) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, h);
        ctx.stroke();
      }
      for (let y = 0; y < h; y += 40) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(w, y);
        ctx.stroke();
      }
    }
    if (p.mode === "square-wave") return drawSquareWave(ctx, w, h, time, p.K, pal, showEq);
    const s = Math.min(w, h) * 0.36;
    const cx = w / 2;
    const cy = h / 2;
    if (drawing) {
      ctx.strokeStyle = pal.ink;
      ctx.lineWidth = 2;
      ctx.beginPath();
      drawing.forEach((z, i) => (i ? ctx.lineTo(cx + z.re * s, cy - z.im * s) : ctx.moveTo(cx + z.re * s, cy - z.im * s)));
      ctx.stroke();
      return;
    }
    // target shape (faint)
    if (showTrails) {
      ctx.strokeStyle = withAlpha(pal.ink.startsWith("#") ? pal.ink : "#e6e9dd", 0.12);
      ctx.lineWidth = 1;
      ctx.beginPath();
      samples.forEach((z, i) => (i ? ctx.lineTo(cx + z.re * s, cy - z.im * s) : ctx.moveTo(cx + z.re * s, cy - z.im * s)));
      ctx.closePath();
      ctx.stroke();
    }
    // reconstruction traced up to current time
    const u = time % 1;
    ctx.strokeStyle = pal.gold;
    ctx.lineWidth = 2;
    ctx.beginPath();
    const steps = 500;
    const upto = Math.floor(u * steps);
    for (let i = 0; i <= (time >= 1 ? steps : upto); i++) {
      const z = evaluateSeries(used, i / steps);
      if (i === 0) ctx.moveTo(cx + z.re * s, cy - z.im * s);
      else ctx.lineTo(cx + z.re * s, cy - z.im * s);
    }
    ctx.stroke();
    // epicycles
    let x = 0;
    let y = 0;
    for (const e of used) {
      const ang = 2 * Math.PI * e.freq * u + e.phase;
      const nx = x + e.amp * Math.cos(ang);
      const ny = y + e.amp * Math.sin(ang);
      ctx.strokeStyle = withAlpha(pal.sage.startsWith("#") ? pal.sage : "#a8c3ae", 0.22);
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(cx + x * s, cy - y * s, e.amp * s, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = withAlpha(pal.sage.startsWith("#") ? pal.sage : "#a8c3ae", 0.75);
      ctx.beginPath();
      ctx.moveTo(cx + x * s, cy - y * s);
      ctx.lineTo(cx + nx * s, cy - ny * s);
      ctx.stroke();
      x = nx;
      y = ny;
    }
    ctx.fillStyle = pal.ink;
    ctx.beginPath();
    ctx.arc(cx + x * s, cy - y * s, 3.5, 0, 7);
    ctx.fill();
    if (showEq && view === "science") {
      ctx.fillStyle = pal.inkDim;
      ctx.font = "12px var(--font-jetbrains), monospace";
      ctx.fillText(`z(t) = Σ_{k∈top ${p.K}} c_k e^{2πikt}   t = ${u.toFixed(3)}`, 14, 22);
    }
  });

  const toWorld = (e: React.PointerEvent<HTMLCanvasElement>): Complex => {
    const r = e.currentTarget.getBoundingClientRect();
    const s = Math.min(r.width, r.height) * 0.36;
    return { re: (e.clientX - r.left - r.width / 2) / s, im: -(e.clientY - r.top - r.height / 2) / s };
  };

  const spectrum = useMemo(() => {
    const byF = new Map(coeffs.map((c) => [c.freq, c.amp]));
    const kept = new Set(used.map((c) => c.freq));
    return Array.from({ length: 41 }, (_, i) => i - 20).map((f) => ({ f, amp: byF.get(f) ?? 0, kept: kept.has(f) }));
  }, [coeffs, used]);

  const panel = (
    <>
      <Section title={t({ en: "Mode", zh: "模式" })}>
        <Segmented
          ariaLabel="Fourier mode"
          value={p.mode}
          onChange={(mode) => setP({ ...p, mode })}
          options={[
            { value: "shape", label: t({ en: "Epicycles", zh: "本轮" }) },
            { value: "square-wave", label: t({ en: "Square wave", zh: "方波" }) },
          ]}
        />
      </Section>
      {p.mode === "shape" && (
        <Section title={t({ en: "Shape", zh: "图形" })}>
          <div className="flex flex-wrap gap-1">
            {(["heart", "star", "square", "trefoil"] as const).map((s) => (
              <Btn key={s} variant="outline" active={p.shape === s} onClick={() => setP({ ...p, shape: s })}>
                {s}
              </Btn>
            ))}
          </div>
          <Note>{t({ en: "Or draw your own closed path directly on the canvas (press, drag, release).", zh: "或者直接在画布上绘制闭合路径（按下、拖动、松开）。" })}</Note>
        </Section>
      )}
      <Section title={t({ en: "Harmonics", zh: "谐波" })}>
        <Slider label={p.mode === "shape" ? t({ en: "Circles K", zh: "圆的个数 K" }) : t({ en: "Odd harmonics", zh: "奇次谐波个数" })} value={p.K} min={1} max={p.mode === "shape" ? 256 : 60} step={1} onChange={(K) => setP({ ...p, K })} />
        {p.mode === "shape" && <Slider label={t({ en: "Phase twist φ (adds φ·|k|)", zh: "相位扭转 φ（加 φ·|k|）" })} value={p.phaseTwist} min={-1} max={1} step={0.01} onChange={(phaseTwist) => setP({ ...p, phaseTwist })} />}
        {p.mode === "shape" && (
          <Readout
            rows={[
              [t({ en: "energy kept (Parseval)", zh: "保留能量（帕塞瓦尔）" }), `${((100 * energyKept) / energyTotal).toFixed(2)}%`],
              [t({ en: "mean sq. error", zh: "均方误差" }), fmt(reconErr, 3)],
              [t({ en: "largest |c_k|", zh: "最大 |c_k|" }), `${fmt(coeffs[0].amp)} (k=${coeffs[0].freq})`],
            ]}
          />
        )}
        {p.phaseTwist !== 0 && <Note>{t({ en: "Same amplitudes, different phases — a different shape. Phase carries most of the structure.", zh: "幅度相同、相位不同——形状不同。相位承载了大部分结构。" })}</Note>}
      </Section>
      {p.mode === "shape" && (
        <Section title={t({ en: "Amplitude spectrum |c_k|", zh: "幅度谱 |c_k|" })}>
          <svg viewBox="0 0 410 90" className="w-full" role="img" aria-label="Amplitude spectrum">
            {spectrum.map((s, i) => {
              const hgt = Math.min(80, (s.amp / (coeffs[0].amp || 1)) * 80);
              return <rect key={s.f} x={i * 10} y={85 - hgt} width={7} height={hgt} fill={s.kept ? "var(--gold)" : "var(--line-strong)"} />;
            })}
            <text x="200" y="90" fontSize="8" fill="var(--muted)" textAnchor="middle">
              k = −20 … 20
            </text>
          </svg>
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
      canvas={
        <canvas
          ref={ref}
          className="h-full w-full touch-none"
          role="img"
          aria-label="Fourier epicycles drawing a closed path"
          onPointerDown={(e) => {
            if (p.mode !== "shape") return;
            e.currentTarget.setPointerCapture(e.pointerId);
            setDrawing([toWorld(e)]);
            pb.setPlaying(false);
          }}
          onPointerMove={(e) => drawing && setDrawing([...drawing, toWorld(e)])}
          onPointerUp={() => {
            if (drawing && drawing.length > 10) setP({ ...p, shape: "drawn", drawn: drawing.filter((_, i) => i % 1 === 0) });
            setDrawing(null);
            setTime(0);
            pb.setPlaying(true);
          }}
        />
      }
      panel={panel}
      controls={
        <ExperimentControls
          experimentId="fourier"
          title={t(meta.title)}
          saveKind="artwork"
          playback={{ ...pb, restart: () => setTime(0), stepForward: () => setTime((x) => x + 1 / 256), stepBack: () => setTime((x) => Math.max(0, x - 1 / 256)), canBack: time > 0, clock: `t = ${(time % 1).toFixed(3)}` }}
          onReset={() => setP({ mode: "shape", shape: "heart", K: 24, phaseTwist: 0 })}
          onRandomize={() => setP({ ...p, shape: (["heart", "star", "square", "trefoil"] as const)[Math.floor(Math.random() * 4)], K: 3 + Math.floor(Math.random() * 60) })}
          toggles={{ grid: [showGrid, setShowGrid], equations: [showEq, setShowEq], trails: [showTrails, setShowTrails] }}
          fullscreenRef={centerRef}
          canvasRef={ref}
          getState={() => ({ ...p })}
        />
      }
      learning={fourierContent}
    />
  );
}

function drawSquareWave(ctx: CanvasRenderingContext2D, w: number, h: number, time: number, K: number, pal: ReturnType<typeof readPalette>, showEq: boolean) {
  const cy = h / 2;
  const amp = Math.min(h * 0.28, 160);
  const x0 = w * 0.32;
  const theta = time * 2 * Math.PI * 2;
  // rotating circles on the left
  let x = w * 0.15;
  let y = cy;
  for (let i = 0; i < K; i++) {
    const k = 2 * i + 1;
    const r = (amp * 4) / (Math.PI * k);
    ctx.strokeStyle = withAlpha(pal.sage.startsWith("#") ? pal.sage : "#a8c3ae", 0.2);
    ctx.beginPath();
    ctx.arc(x, y, r, 0, 7);
    ctx.stroke();
    const nx = x + r * Math.cos(k * theta);
    const ny = y - r * Math.sin(k * theta);
    ctx.strokeStyle = withAlpha(pal.sage.startsWith("#") ? pal.sage : "#a8c3ae", 0.7);
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(nx, ny);
    ctx.stroke();
    x = nx;
    y = ny;
  }
  ctx.strokeStyle = pal.lineStrong;
  ctx.setLineDash([3, 3]);
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x0, y);
  ctx.stroke();
  ctx.setLineDash([]);
  // wave on the right: partial sum as a function of phase lag
  const span = w - x0 - 20;
  ctx.strokeStyle = pal.gold;
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let i = 0; i <= 600; i++) {
    const xx = (i / 600) * 4 * Math.PI;
    const val = squareWavePartialSum(theta - xx, K);
    const px = x0 + (i / 600) * span;
    const py = cy - val * amp;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.stroke();
  // ideal square wave
  ctx.strokeStyle = withAlpha(pal.ink.startsWith("#") ? pal.ink : "#e6e9dd", 0.25);
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let i = 0; i <= 600; i++) {
    const xx = (i / 600) * 4 * Math.PI;
    const ph = (((theta - xx) % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI);
    const val = ph < Math.PI ? 1 : -1;
    const px = x0 + (i / 600) * span;
    if (i === 0) ctx.moveTo(px, cy - val * amp);
    else ctx.lineTo(px, cy - val * amp);
  }
  ctx.stroke();
  if (showEq) {
    ctx.fillStyle = pal.inkDim;
    ctx.font = "12px var(--font-jetbrains), monospace";
    ctx.fillText(`(4/π) Σ_{k=1,3,…,${2 * K - 1}} sin(kθ)/k`, 14, 22);
    ctx.fillText(`overshoot above 1 = ${(Math.max(...Array.from({ length: 400 }, (_, i) => squareWavePartialSum((i / 400) * Math.PI, K))) - 1).toFixed(3)} (limit ≈ 0.179 ≈ 9% of the jump: Gibbs)`, 14, 40);
  }
}
