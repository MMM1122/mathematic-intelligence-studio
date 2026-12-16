"use client";
import { useEffect, useRef, useState } from "react";
import { useT } from "@/i18n";
import { Btn, Note, Section, Select, Slider, Toggle } from "@/components/controls";
import { Tex } from "@/components/learning/Tex";
import { ExperimentControls, loadSavedParams, useSpaceToPlay } from "@/components/studio/ExperimentControls";
import { useCanvas, usePlayback } from "@/components/visualizations/useCanvas";
import { polyline, readPalette, withAlpha } from "@/lib/renderers/canvas";
import { EASINGS, GENERATORS, defaultParams, isComposition, resolveLayer, sampleLayer, sonifyLayer, type Composition, type Easing, type GeneratorId, type Keyframe, type Layer } from "@/lib/composer/generators";
import { Sonifier } from "@/lib/audio/sonify";
import { fmt } from "@/lib/math/numeric";

const COLORS: Layer["color"][] = ["gold", "sage", "c2", "c3", "c5", "ink"];
const MAX_LAYERS = 4;
let counter = 0;
const newId = () => `L${Date.now().toString(36)}${(counter++).toString(36)}`;

function makeLayer(g: GeneratorId, color: Layer["color"]): Layer {
  return { id: newId(), generator: g, params: defaultParams(g), color, opacity: 0.85, scale: 1, rotation: 0, lineWidth: 1.2, keyframes: [] };
}

const DEFAULT: Composition = {
  version: 1,
  duration: 12,
  layers: [
    { ...makeLayer("hypotrochoid", "gold"), id: "base", keyframes: [{ target: "d", from: 0.2, to: 0.9 }] },
    { ...makeLayer("lissajous", "sage"), id: "over", scale: 0.55, opacity: 0.7, keyframes: [{ target: "delta", from: 0, to: 3.1416 }, { target: "rotation", from: 0, to: 1.5708 }] },
  ],
};

const TRANSFORM_TARGETS = [
  { key: "scale", label: "scale", min: 0.1, max: 2 },
  { key: "rotation", label: "rotation (rad)", min: -6.2832, max: 6.2832 },
  { key: "opacity", label: "opacity", min: 0, max: 1 },
];

const fmtNum = (x: number) => Math.round(x * 10) / 10;

export default function ComposerClient() {
  const t = useT();
  const [comp, setComp] = useState<Composition>(() => {
    const saved = loadSavedParams<Composition>("composer");
    return saved && isComposition(saved) ? saved : DEFAULT;
  });
  const [time, setTime] = useState(0);
  const [loop, setLoop] = useState(true);
  const [selId, setSelId] = useState(comp.layers[0]?.id ?? "");
  const [showGrid, setShowGrid] = useState(false);
  const [sound, setSound] = useState(false);
  const [volume, setVolume] = useState(0.5);
  const [penRate, setPenRate] = useState(0.25); // traversals of each curve per second
  const sonifier = useRef<Sonifier | null>(null);
  const centerRef = useRef<HTMLDivElement>(null);
  const u = comp.duration > 0 ? Math.min(1, time / comp.duration) : 0;
  const sel = comp.layers.find((l) => l.id === selId) ?? comp.layers[0];
  const resolved = comp.layers.map((l) => resolveLayer(l, u));
  const pens = sound ? resolved.map((L) => sonifyLayer(L, time * penRate)) : [];

  useEffect(() => {
    const s = sonifier.current;
    if (!sound || !s) return;
    pens.forEach((v, i) => s.set(i, v.freq, v.pan, v.level));
    for (let i = pens.length; i < MAX_LAYERS; i++) s.set(i, 220, 0, 0);
  });
  useEffect(() => () => void sonifier.current?.stop(), []);
  useEffect(() => sonifier.current?.setVolume(volume), [volume]);

  const toggleSound = async () => {
    if (sound) {
      setSound(false);
      await sonifier.current?.stop();
      sonifier.current = null;
      return;
    }
    const s = new Sonifier();
    await s.start(MAX_LAYERS, volume); // inside a click handler: allowed by autoplay policies
    sonifier.current = s;
    setSound(true);
  };

  const pb = usePlayback((n) => {
    let stop = false;
    setTime((x) => {
      const next = x + n / 60;
      if (next >= comp.duration) {
        if (loop) return next - comp.duration;
        stop = true;
        return comp.duration;
      }
      return next;
    });
    return stop ? false : undefined;
  }, 60, 6);
  useSpaceToPlay(pb.toggle);

  const updateLayer = (id: string, f: (l: Layer) => Layer) => setComp((c) => ({ ...c, layers: c.layers.map((l) => (l.id === id ? f(l) : l)) }));

  const { ref } = useCanvas((ctx, { w, h }) => {
    const pal = readPalette();
    ctx.fillStyle = pal.bg;
    ctx.fillRect(0, 0, w, h);
    const R = Math.min(w, h) * 0.42;
    const cx = w / 2;
    const cy = h / 2;
    if (showGrid) {
      ctx.strokeStyle = pal.grid;
      for (const r of [0.5, 1, 1.5]) {
        ctx.beginPath();
        ctx.arc(cx, cy, r * R, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
    for (const L of resolved) {
      const col = pal[L.color];
      const pts = sampleLayer(L).map(([x, y]) => [cx + x * R, cy - y * R] as [number, number]);
      ctx.globalAlpha = Math.max(0, Math.min(1, L.opacity));
      polyline(ctx, pts, col.startsWith("#") ? col : withAlpha("#d6b77a", 1), L.lineWidth);
      ctx.globalAlpha = 1;
    }
    pens.forEach((v, i) => {
      const col = pal[resolved[i].color];
      ctx.fillStyle = col;
      ctx.strokeStyle = pal.bg;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(cx + v.x * R, cy - v.y * R, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    });
  });

  const addKeyframe = (l: Layer) => {
    const used = new Set(l.keyframes.map((k) => k.target));
    const spec = GENERATORS[l.generator].params.find((p) => !used.has(p.key));
    const target = spec?.key ?? TRANSFORM_TARGETS.find((x) => !used.has(x.key))?.key;
    if (!target) return;
    const cur = target in l.params ? l.params[target] : (l as unknown as Record<string, number>)[target];
    const range = spec ? [spec.min, spec.max] : [TRANSFORM_TARGETS.find((x) => x.key === target)!.min, TRANSFORM_TARGETS.find((x) => x.key === target)!.max];
    updateLayer(l.id, (x) => ({ ...x, keyframes: [...x.keyframes, { target, from: cur, to: Math.min(range[1], cur + (range[1] - range[0]) * 0.25) }] }));
  };

  const rangeOf = (l: Layer, target: string): [number, number, number] => {
    const p = GENERATORS[l.generator].params.find((x) => x.key === target);
    if (p) return [p.min, p.max, p.step];
    const tr = TRANSFORM_TARGETS.find((x) => x.key === target)!;
    return [tr.min, tr.max, 0.01];
  };

  return (
    <div className="mx-auto grid max-w-[1800px] grid-cols-1 lg:grid-cols-[minmax(0,1fr)_360px]">
      <div className="min-w-0">
        <div className="flex items-baseline gap-4 px-4 pb-3 pt-5 lg:px-6">
          <h1 className="font-serif text-[30px] text-ink">{t({ en: "Math Composer", zh: "数学作曲器" })}</h1>
          <p className="text-[13px] text-ink-dim">{t({ en: "Layer parametric curves and animate their parameters along a timeline.", zh: "叠加参数曲线，并沿时间线为参数设置动画。" })}</p>
        </div>
        <div ref={centerRef} className="aspect-[4/3] border-y border-line bg-bg lg:aspect-auto lg:h-[min(66vh,700px)]">
          <canvas ref={ref} className="h-full w-full" role="img" aria-label="Composition of layered parametric curves" />
        </div>
        <div className="border-b border-line px-4 py-3 lg:px-6">
          <div className="flex items-center gap-3">
            <span className="w-24 font-mono text-[12px] tabular-nums text-ink">
              {fmt(time, 3)} / {comp.duration}s
            </span>
            <input type="range" aria-label={t({ en: "Timeline position", zh: "时间线位置" })} className="flex-1" min={0} max={comp.duration} step={0.01} value={time} onChange={(e) => setTime(parseFloat(e.target.value))} />
          </div>
          <div className="relative mt-2 space-y-1">
            {comp.layers.map((l) => (
              <div key={l.id} className="flex items-center gap-3 text-[11px]">
                <span className="w-24 truncate font-mono text-muted">{t(GENERATORS[l.generator].name).split(" ")[0]}</span>
                <div className="relative h-3 flex-1 bg-surface">
                  {l.keyframes.map((k, j) => (
                    <div key={j} title={`${k.target}: ${fmt(k.from, 3)} → ${fmt(k.to, 3)}`} className="absolute opacity-50" style={{ left: `${(k.start ?? 0) * 100}%`, width: `${((k.end ?? 1) - (k.start ?? 0)) * 100}%`, top: `${(j % 3) * 33}%`, height: "33%", background: `var(--${l.color})` }} />
                  ))}
                  <div className="absolute inset-y-0 w-px bg-ink" style={{ left: `${u * 100}%` }} />
                </div>
                <span className="w-28 font-mono text-muted">{l.keyframes.length ? l.keyframes.map((k) => k.target).join(", ") : t({ en: "static", zh: "静态" })}</span>
              </div>
            ))}
          </div>
        </div>
        <ExperimentControls
          experimentId="composer"
          title={t({ en: "Composition", zh: "作品" })}
          playback={{ ...pb, restart: () => setTime(0), stepForward: () => setTime((x) => Math.min(comp.duration, x + 1 / 30)), stepBack: () => setTime((x) => Math.max(0, x - 1 / 30)), canBack: time > 0, clock: `${fmt(u * 100, 3)}%` }}
          onReset={() => { setComp(DEFAULT); setSelId(DEFAULT.layers[0].id); setTime(0); }}
          toggles={{ grid: [showGrid, setShowGrid] }}
          fullscreenRef={centerRef}
          canvasRef={ref}
          saveKind="composition"
          getState={() => ({ ...comp })}
        />
        <div className="px-4 py-4 lg:px-6">
          <Note>
            {t({
              en: "Each keyframe is a segment on the timeline: it holds its start value before its window, eases to its end value inside it (smooth = 3u² − 2u³), and holds after it. Several segments can animate the same target in sequence. Saved compositions store every layer and keyframe and reopen from the Library.",
              zh: "每个关键帧是时间线上的一段：窗口之前保持起始值，窗口内缓动到结束值（smooth = 3u² − 2u³），之后保持不变。多个片段可依次为同一目标设置动画。保存的作品记录所有图层和关键帧，可从资料库重新打开。",
            })}
          </Note>
        </div>
      </div>

      <aside className="border-line lg:max-h-[calc(100vh-56px)] lg:overflow-y-auto lg:border-l lg:sticky lg:top-14 lg:self-start">
        <Section title={t({ en: "Sound (optional)", zh: "声音（可选）" })} aside={<Btn variant={sound ? "solid" : "outline"} onClick={toggleSound}>{sound ? t({ en: "Stop sound", zh: "停止声音" }) : t({ en: "Start sound", zh: "开启声音" })}</Btn>}>
          <Slider label={t({ en: "Volume", zh: "音量" })} value={volume} min={0} max={1} step={0.01} onChange={setVolume} />
          <Slider label={t({ en: "Pen speed (loops / s)", zh: "笔速（圈 / 秒）" })} value={penRate} min={0.02} max={1} step={0.01} onChange={setPenRate} />
          <Note>{t({ en: "One sine voice per layer. A pen travels along each curve as the timeline plays: its height sets pitch (220–880 Hz), its left–right position sets stereo pan, and layer opacity sets loudness. This mapping is a design choice, not a meaning hidden in the curve. Sound never starts without your click.", zh: "每个图层一个正弦声部。时间线播放时，一支笔沿每条曲线移动：高度决定音高（220–880 Hz），左右位置决定声像，图层不透明度决定响度。这一映射是设计选择，并非曲线中隐藏的含义。没有你的点击，声音不会开始。" })}</Note>
        </Section>
        <Section
          title={t({ en: "Layers", zh: "图层" })}
          aside={
            <Btn
              disabled={comp.layers.length >= MAX_LAYERS}
              onClick={() => {
                const l = makeLayer("rose", COLORS[comp.layers.length % COLORS.length]);
                setComp((c) => ({ ...c, layers: [...c.layers, l] }));
                setSelId(l.id);
              }}
            >
              + {t({ en: "Add", zh: "添加" })}
            </Btn>
          }
        >
          <ul className="space-y-1">
            {comp.layers.map((l, i) => (
              <li key={l.id} className={`flex items-center gap-2 px-2 py-1 ${sel?.id === l.id ? "bg-surface2" : ""}`}>
                <span className="inline-block h-2.5 w-2.5 rounded-full" style={{ background: `var(--${l.color})` }} />
                <button className="flex-1 text-left text-[12.5px] text-ink" onClick={() => setSelId(l.id)}>
                  {i + 1}. {t(GENERATORS[l.generator].name)}
                </button>
                <Btn title={t({ en: "Remove layer", zh: "删除图层" })} disabled={comp.layers.length <= 1} onClick={() => { setComp((c) => ({ ...c, layers: c.layers.filter((x) => x.id !== l.id) })); if (sel?.id === l.id) setSelId(comp.layers.find((x) => x.id !== l.id)!.id); }}>
                  ×
                </Btn>
              </li>
            ))}
          </ul>
          <Slider label={t({ en: "Duration (s)", zh: "时长（秒）" })} value={comp.duration} min={2} max={60} step={1} onChange={(duration) => { setComp((c) => ({ ...c, duration })); setTime((x) => Math.min(x, duration)); }} />
          <Toggle label={t({ en: "Loop playback", zh: "循环播放" })} checked={loop} onChange={setLoop} />
        </Section>
        {sel && (
          <>
            <Section title={t({ en: "Generator", zh: "生成器" })}>
              <Select label={t({ en: "Curve", zh: "曲线" })} value={sel.generator} options={(Object.keys(GENERATORS) as GeneratorId[]).map((g) => ({ value: g, label: t(GENERATORS[g].name) }))} onChange={(g) => updateLayer(sel.id, (l) => ({ ...l, generator: g, params: defaultParams(g), keyframes: l.keyframes.filter((k) => TRANSFORM_TARGETS.some((x) => x.key === k.target)) }))} />
              <div className="overflow-x-auto text-[12px] text-ink-dim">
                <Tex math={GENERATORS[sel.generator].tex} />
              </div>
              {GENERATORS[sel.generator].params.map((p) => (
                <Slider key={p.key} label={p.label} tex value={sel.params[p.key]} min={p.min} max={p.max} step={p.step} onChange={(v) => updateLayer(sel.id, (l) => ({ ...l, params: { ...l.params, [p.key]: v } }))} />
              ))}
              {sel.keyframes.some((k) => k.target in sel.params) && <Note>{t({ en: "Keyframed parameters override these sliders during playback.", zh: "播放时，关键帧参数会覆盖这些滑块。" })}</Note>}
            </Section>
            <Section title={t({ en: "Layer transform", zh: "图层变换" })}>
              <Select label={t({ en: "Colour", zh: "颜色" })} value={sel.color} options={COLORS.map((c) => ({ value: c, label: c }))} onChange={(color) => updateLayer(sel.id, (l) => ({ ...l, color }))} />
              <Slider label={t({ en: "Scale", zh: "缩放" })} value={sel.scale} min={0.1} max={2} step={0.01} onChange={(scale) => updateLayer(sel.id, (l) => ({ ...l, scale }))} />
              <Slider label={t({ en: "Rotation (rad)", zh: "旋转（弧度）" })} value={sel.rotation} min={-3.1416} max={3.1416} step={0.01} onChange={(rotation) => updateLayer(sel.id, (l) => ({ ...l, rotation }))} />
              <Slider label={t({ en: "Opacity", zh: "不透明度" })} value={sel.opacity} min={0} max={1} step={0.01} onChange={(opacity) => updateLayer(sel.id, (l) => ({ ...l, opacity }))} />
              <Slider label={t({ en: "Line width", zh: "线宽" })} value={sel.lineWidth} min={0.3} max={4} step={0.1} onChange={(lineWidth) => updateLayer(sel.id, (l) => ({ ...l, lineWidth }))} />
            </Section>
            <Section title={t({ en: "Keyframes", zh: "关键帧" })} aside={<Btn onClick={() => addKeyframe(sel)}>+ {t({ en: "Add", zh: "添加" })}</Btn>}>
              {sel.keyframes.length === 0 && <p className="text-[12px] text-muted">{t({ en: "No keyframes: this layer is static.", zh: "没有关键帧：该图层静止。" })}</p>}
              {sel.keyframes.map((k, i) => {
                const [mn, mx, st] = rangeOf(sel, k.target);
                const setK = (q: Partial<Keyframe>) => updateLayer(sel.id, (l) => ({ ...l, keyframes: l.keyframes.map((x, j) => (j === i ? { ...x, ...q } : x)) }));
                return (
                  <div key={i} className="space-y-2 border-l-2 border-line-strong pl-3">
                    <div className="flex items-end gap-2">
                      <div className="flex-1">
                        <Select
                          label={t({ en: "Animate", zh: "动画目标" })}
                          value={k.target}
                          options={[...GENERATORS[sel.generator].params.map((p) => ({ value: p.key, label: p.key })), ...TRANSFORM_TARGETS.map((x) => ({ value: x.key, label: x.label }))]}
                          onChange={(target) => {
                            const [a, b] = rangeOf(sel, target);
                            setK({ target, from: a, to: a + (b - a) / 2 });
                          }}
                        />
                      </div>
                      <Btn title={t({ en: "Remove keyframe", zh: "删除关键帧" })} onClick={() => updateLayer(sel.id, (l) => ({ ...l, keyframes: l.keyframes.filter((_, j) => j !== i) }))}>
                        ×
                      </Btn>
                    </div>
                    <Slider label={t({ en: "Window start (s)", zh: "窗口开始（秒）" })} value={fmtNum((k.start ?? 0) * comp.duration)} min={0} max={comp.duration} step={0.1} onChange={(v) => setK({ start: Math.min(v / comp.duration, k.end ?? 1) })} />
                    <Slider label={t({ en: "Window end (s)", zh: "窗口结束（秒）" })} value={fmtNum((k.end ?? 1) * comp.duration)} min={0} max={comp.duration} step={0.1} onChange={(v) => setK({ end: Math.max(v / comp.duration, k.start ?? 0) })} />
                    <Slider label={t({ en: "Start value", zh: "起始值" })} value={k.from} min={mn} max={mx} step={st} onChange={(from) => setK({ from })} />
                    <Slider label={t({ en: "End value", zh: "结束值" })} value={k.to} min={mn} max={mx} step={st} onChange={(to) => setK({ to })} />
                    <div className="flex items-end gap-2">
                      <div className="flex-1">
                        <Select label={t({ en: "Easing", zh: "缓动" })} value={k.easing ?? "smooth"} options={EASINGS.map((e) => ({ value: e, label: e }))} onChange={(easing: Easing) => setK({ easing })} />
                      </div>
                      <Btn
                        title={t({ en: "Add a following segment for the same target", zh: "为同一目标添加后续片段" })}
                        disabled={(k.end ?? 1) >= 1}
                        onClick={() => updateLayer(sel.id, (l) => ({ ...l, keyframes: [...l.keyframes, { target: k.target, from: k.to, to: k.to, start: k.end ?? 1, end: 1, easing: k.easing }] }))}
                      >
                        + {t({ en: "Next segment", zh: "下一段" })}
                      </Btn>
                    </div>
                  </div>
                );
              })}
            </Section>
          </>
        )}
      </aside>
    </div>
  );
}
