"use client";
import { useEffect, useRef, useState } from "react";
import { useT } from "@/i18n";
import { getExperiment } from "@/data/experiment-registry";
import { lissajousContent } from "@/data/learning/art";
import { ArtShell, type ViewMode } from "@/components/studio/ArtShell";
import { ExperimentControls, loadSavedParams, useSpaceToPlay } from "@/components/studio/ExperimentControls";
import { Btn, Note, Readout, Section, Slider } from "@/components/controls";
import { Tex } from "@/components/learning/Tex";
import { useCanvas, usePlayback } from "@/components/visualizations/useCanvas";
import { readPalette, withAlpha } from "@/lib/renderers/canvas";
import { Sonifier } from "@/lib/audio/sonify";
import { useSettings } from "@/stores/settings";

const meta = getExperiment("lissajous")!;

interface Params {
  a: number;
  b: number;
  delta: number;
  drift: number;
  A: number;
  B: number;
  cycles: number;
}
const DEFAULT: Params = { a: 3, b: 4, delta: Math.PI / 2, drift: 0.15, A: 1, B: 1, cycles: 1 };

function gcd(x: number, y: number): number {
  return y === 0 ? x : gcd(y, x % y);
}

export default function Lissajous() {
  const t = useT();
  const [p, setP] = useState<Params>(() => ({ ...DEFAULT, ...loadSavedParams<Params>("lissajous") }));
  const [view, setView] = useState<ViewMode>("science");
  const [time, setTime] = useState(0);
  const [showGrid, setShowGrid] = useState(true);
  const [showEq, setShowEq] = useState(true);
  const [showTrails, setShowTrails] = useState(true);
  const [sound, setSound] = useState(false);
  const volume = useSettings((s) => s.volume);
  const setVolume = useSettings((s) => s.setVolume);
  const sonifier = useRef<Sonifier | null>(null);
  const centerRef = useRef<HTMLDivElement>(null);
  const pb = usePlayback((n) => setTime((x) => x + n / 60), 60);
  useSpaceToPlay(pb.toggle);
  const delta = p.delta + p.drift * time;

  const isInt = Number.isInteger(p.a) && Number.isInteger(p.b) && p.a > 0 && p.b > 0;
  const g = isInt ? gcd(p.a, p.b) : 0;
  const period = isInt ? (2 * Math.PI) / g : null;
  const tMax = period ? period * p.cycles : 2 * Math.PI * 6 * p.cycles;

  useEffect(() => {
    if (!sound || !sonifier.current) return;
    // frequency ratio a:b → two pitches; x-position → stereo pan of the first voice
    const x = p.A * Math.sin(p.a * time * 2 + delta);
    sonifier.current.set(0, 220 * (p.a / Math.max(p.a, p.b)) * 2, x, 1);
    sonifier.current.set(1, 220 * (p.b / Math.max(p.a, p.b)) * 2, -x, 1);
    sonifier.current.setVolume(volume);
  }, [sound, time, p, delta, volume]);
  useEffect(() => () => void sonifier.current?.stop(), []);

  const { ref } = useCanvas((ctx, { w, h }) => {
    const pal = readPalette();
    const s = Math.min(w, h) * 0.38;
    const cx = w / 2;
    const cy = h / 2;
    if (showGrid) {
      ctx.strokeStyle = pal.grid;
      ctx.strokeRect(cx - s * p.A, cy - s * p.B, 2 * s * p.A, 2 * s * p.B);
      ctx.beginPath();
      ctx.moveTo(cx - s * 1.2, cy);
      ctx.lineTo(cx + s * 1.2, cy);
      ctx.moveTo(cx, cy - s * 1.2);
      ctx.lineTo(cx, cy + s * 1.2);
      ctx.stroke();
    }
    const N = 2400;
    ctx.lineWidth = 1.8;
    let prev: [number, number] | null = null;
    for (let i = 0; i <= N; i++) {
      const u = (tMax * i) / N;
      const P: [number, number] = [cx + s * p.A * Math.sin(p.a * u + delta), cy - s * p.B * Math.sin(p.b * u)];
      if (prev) {
        ctx.strokeStyle = showTrails ? withAlpha(pal.gold.startsWith("#") ? pal.gold : "#d6b77a", 0.25 + 0.75 * (i / N)) : pal.gold;
        ctx.beginPath();
        ctx.moveTo(prev[0], prev[1]);
        ctx.lineTo(P[0], P[1]);
        ctx.stroke();
      }
      prev = P;
    }
    const u = time * 2;
    const X = cx + s * p.A * Math.sin(p.a * u + delta);
    const Y = cy - s * p.B * Math.sin(p.b * u);
    // projections onto the axes: the two independent oscillators
    ctx.strokeStyle = pal.line;
    ctx.setLineDash([3, 3]);
    ctx.beginPath();
    ctx.moveTo(X, Y);
    ctx.lineTo(X, cy + s * 1.15);
    ctx.moveTo(X, Y);
    ctx.lineTo(cx - s * 1.15, Y);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = pal.c2;
    ctx.beginPath();
    ctx.arc(X, cy + s * 1.15, 4, 0, 7);
    ctx.fill();
    ctx.fillStyle = pal.c3;
    ctx.beginPath();
    ctx.arc(cx - s * 1.15, Y, 4, 0, 7);
    ctx.fill();
    ctx.fillStyle = pal.ink;
    ctx.beginPath();
    ctx.arc(X, Y, 5, 0, 7);
    ctx.fill();
    if (showEq && view === "science") {
      ctx.fillStyle = pal.inkDim;
      ctx.font = "12px var(--font-jetbrains), monospace";
      ctx.fillText(`x = ${p.A}·sin(${p.a}t + ${delta.toFixed(2)})   y = ${p.B}·sin(${p.b}t)`, 14, 22);
    }
  });

  const panel = (
    <>
      <Section title={t({ en: "Equations", zh: "方程" })}>
        <Tex display math={`x(t) = A\\sin(a t + \\delta),\\quad y(t) = B\\sin(b t)`} />
        <Slider label="a" value={p.a} min={1} max={12} step={0.01} onChange={(a) => setP({ ...p, a })} />
        <Slider label="b" value={p.b} min={1} max={12} step={0.01} onChange={(b) => setP({ ...p, b })} />
        <Slider label="δ" value={p.delta} min={0} max={6.2832} step={0.01} onChange={(d) => setP({ ...p, delta: d })} />
        <Slider label={t({ en: "phase drift dδ/dt", zh: "相位漂移 dδ/dt" })} value={p.drift} min={0} max={1} step={0.01} onChange={(drift) => setP({ ...p, drift })} />
        <Slider label="A" value={p.A} min={0.1} max={1} step={0.01} onChange={(A) => setP({ ...p, A })} />
        <Slider label="B" value={p.B} min={0.1} max={1} step={0.01} onChange={(B) => setP({ ...p, B })} />
        <Slider label={t({ en: "periods drawn", zh: "绘制周期数" })} value={p.cycles} min={0.1} max={4} step={0.1} onChange={(cycles) => setP({ ...p, cycles })} />
      </Section>
      <Section title={t({ en: "Numbers", zh: "数值" })}>
        <Readout
          rows={[
            ["a : b", isInt ? `${p.a / g} : ${p.b / g}` : t({ en: "non-integer", zh: "非整数" })],
            [t({ en: "closed curve", zh: "闭合曲线" }), isInt ? t({ en: "yes", zh: "是" }) : t({ en: "only if a/b rational", zh: "仅当 a/b 为有理数" })],
            [t({ en: "period", zh: "周期" }), period ? period.toFixed(4) : "—"],
            ["δ(t)", delta.toFixed(3)],
          ]}
        />
        {!isInt && <Note>{t({ en: "With a non-integer ratio the drawn curve is truncated at a finite time; an irrational ratio never closes.", zh: "非整数比时曲线在有限时间截断；无理数比永不闭合。" })}</Note>}
      </Section>
      <Section title={t({ en: "Sonification (optional)", zh: "声音化（可选）" })}>
        <Btn
          variant="outline"
          onClick={async () => {
            if (sound) {
              await sonifier.current?.stop();
              sonifier.current = null;
              setSound(false);
            } else {
              sonifier.current = new Sonifier();
              await sonifier.current.start(2, volume);
              setSound(true);
            }
          }}
        >
          {sound ? t({ en: "■ Mute", zh: "■ 静音" }) : t({ en: "♪ Play sound", zh: "♪ 播放声音" })}
        </Btn>
        <Slider label={t({ en: "Volume", zh: "音量" })} value={volume} min={0} max={1} step={0.01} onChange={setVolume} />
        <Note>{t({ en: "Mapping (a design choice): frequency ratio a:b → pitch ratio of two sine voices; x-position → stereo position. A 3:2 ratio is a perfect fifth only because we chose this mapping.", zh: "映射（设计选择）：频率比 a:b → 两个正弦音的音高比；x 位置 → 立体声位置。3:2 是纯五度只是因为我们选择了这种映射。" })}</Note>
      </Section>
    </>
  );

  return (
    <ArtShell
      meta={meta}
      mode={view}
      setMode={setView}
      centerRef={centerRef}
      canvas={<canvas ref={ref} className="h-full w-full" role="img" aria-label="Lissajous curve" />}
      panel={panel}
      controls={
        <ExperimentControls
          experimentId="lissajous"
          title={t(meta.title)}
          saveKind="artwork"
          playback={{ ...pb, restart: () => setTime(0), stepForward: () => setTime((x) => x + 0.05), stepBack: () => setTime((x) => Math.max(0, x - 0.05)), canBack: time > 0, clock: `t = ${time.toFixed(2)}` }}
          onReset={() => setP(DEFAULT)}
          onRandomize={() => setP({ ...p, a: 1 + Math.floor(Math.random() * 7), b: 1 + Math.floor(Math.random() * 7), delta: Number((Math.random() * 6.28).toFixed(2)) })}
          toggles={{ grid: [showGrid, setShowGrid], equations: [showEq, setShowEq], trails: [showTrails, setShowTrails] }}
          fullscreenRef={centerRef}
          canvasRef={ref}
          getState={() => ({ ...p, time })}
        />
      }
      learning={lissajousContent}
    />
  );
}
