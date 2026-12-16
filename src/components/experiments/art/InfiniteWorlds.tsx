"use client";
import { useMemo, useRef, useState } from "react";
import { useT } from "@/i18n";
import { getExperiment } from "@/data/experiment-registry";
import { fractalContent } from "@/data/learning/art2";
import { ArtShell, type ViewMode } from "@/components/studio/ArtShell";
import { ExperimentControls, loadSavedParams, useSpaceToPlay } from "@/components/studio/ExperimentControls";
import { Btn, Note, Readout, Section, Segmented, Slider } from "@/components/controls";
import { Tex } from "@/components/learning/Tex";
import { useCanvas, usePlayback } from "@/components/visualizations/useCanvas";
import { hexToRgb, readPalette, type Palette } from "@/lib/renderers/canvas";
import { escapeTime, fractalTree, inMainCardioidOrBulb, treeLength } from "@/lib/simulations/fractals";
import { fmt } from "@/lib/math/numeric";

const meta = getExperiment("infinite-worlds")!;

interface Params {
  kind: "mandelbrot" | "julia" | "tree";
  cx: number;
  cy: number;
  scale: number; // world units per CSS pixel
  maxIter: number;
  jr: number;
  ji: number;
  depth: number;
  angle: number;
  ratio: number;
  asym: number;
}
const DEFAULT: Params = { kind: "mandelbrot", cx: -0.6, cy: 0, scale: 0.004, maxIter: 200, jr: -0.8, ji: 0.156, depth: 10, angle: 0.45, ratio: 0.72, asym: 0 };

function gradient(pal: Palette): [number, number, number][] {
  const h = (c: string, fb: [number, number, number]) => (c.startsWith("#") ? hexToRgb(c) : fb);
  return [h(pal.bg, [11, 20, 16]), h(pal.forest, [52, 90, 70]), h(pal.sage, [168, 195, 174]), h(pal.gold, [214, 183, 122]), h(pal.ink, [230, 233, 221])];
}

function colour(stops: [number, number, number][], v: number): [number, number, number] {
  const u = (v % 1 + 1) % 1;
  const x = u * (stops.length - 1);
  const i = Math.floor(x);
  const f = x - i;
  const a = stops[i];
  const b = stops[Math.min(stops.length - 1, i + 1)];
  return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f];
}

export default function InfiniteWorlds() {
  const t = useT();
  const [p, setP] = useState<Params>(() => ({ ...DEFAULT, ...loadSavedParams<Params>("infinite-worlds") }));
  const [view, setView] = useState<ViewMode>("art");
  const [showEq, setShowEq] = useState(true);
  const [time, setTime] = useState(0);
  const centerRef = useRef<HTMLDivElement>(null);
  const cache = useRef<{ key: string; img: HTMLCanvasElement } | null>(null);
  const set = (q: Partial<Params>) => setP((o) => ({ ...o, ...q }));
  const pb = usePlayback((n) => setTime((x) => x + n / 30), 30, 4);
  useSpaceToPlay(pb.toggle);
  // Julia: when playing, c travels on a small circle around the chosen value
  const jc: [number, number] = p.kind === "julia" && time > 0 ? [p.jr + 0.04 * Math.cos(time * 0.6), p.ji + 0.04 * Math.sin(time * 0.6)] : [p.jr, p.ji];
  const branches = useMemo(() => (p.kind === "tree" ? fractalTree(p.depth, p.angle, p.ratio, p.asym, 0.25 * Math.sin(time * 1.3)) : []), [p.kind, p.depth, p.angle, p.ratio, p.asym, time]);

  const { ref } = useCanvas((ctx, { w, h }) => {
    const pal = readPalette();
    if (p.kind === "tree") {
      ctx.fillStyle = pal.bg;
      ctx.fillRect(0, 0, w, h);
      const total = treeLength(p.depth, p.ratio);
      const reach = p.ratio < 1 ? 1 / (1 - p.ratio) : p.depth + 1;
      const S = (h * 0.9) / Math.max(1.5, reach);
      const ox = w / 2;
      const oy = h * 0.97;
      const g = gradient(pal);
      for (const b of branches) {
        const f = b.depth / Math.max(1, p.depth);
        const c = colour([g[2], g[3]], f * 0.999);
        ctx.strokeStyle = `rgb(${c[0]},${c[1]},${c[2]})`;
        ctx.lineWidth = Math.max(0.6, 7 * Math.pow(p.ratio, b.depth));
        ctx.beginPath();
        ctx.moveTo(ox + b.x1 * S, oy - b.y1 * S);
        ctx.lineTo(ox + b.x2 * S, oy - b.y2 * S);
        ctx.stroke();
      }
      if (showEq && view === "science") {
        ctx.fillStyle = pal.ink;
        ctx.font = "13px var(--font-inter)";
        ctx.fillText(`${branches.length} branches = 2^${p.depth + 1} − 1   total length ${fmt(total, 4)} × trunk`, 14, 22);
      }
      return;
    }
    const cell = pb.playing ? 3 : 2;
    const key = `${p.kind}|${p.cx}|${p.cy}|${p.scale}|${p.maxIter}|${jc[0]}|${jc[1]}|${w}|${h}|${cell}|${pal.bg}|${pal.gold}`;
    if (!cache.current || cache.current.key !== key) {
      const cols = Math.ceil(w / cell);
      const rows = Math.ceil(h / cell);
      const img = ctx.createImageData(cols, rows);
      const g = gradient(pal);
      const inside = g[0];
      for (let r = 0; r < rows; r++)
        for (let c = 0; c < cols; c++) {
          const x = p.cx + (c * cell - w / 2) * p.scale;
          const y = p.cy - (r * cell - h / 2) * p.scale;
          let v: number;
          if (p.kind === "mandelbrot") v = inMainCardioidOrBulb(x, y) ? Infinity : escapeTime(0, 0, x, y, p.maxIter);
          else v = escapeTime(x, y, jc[0], jc[1], p.maxIter);
          const col = Number.isFinite(v) ? colour(g, Math.log(1 + Math.max(0, v)) / 3) : inside;
          const k = 4 * (r * cols + c);
          img.data[k] = col[0];
          img.data[k + 1] = col[1];
          img.data[k + 2] = col[2];
          img.data[k + 3] = 255;
        }
      const off = document.createElement("canvas");
      off.width = cols;
      off.height = rows;
      off.getContext("2d")!.putImageData(img, 0, 0);
      cache.current = { key, img: off };
    }
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(cache.current.img, 0, 0, Math.ceil(w / cell) * cell, Math.ceil(h / cell) * cell);
    if (showEq && view === "science") {
      ctx.fillStyle = pal.ink;
      ctx.font = "13px var(--font-inter)";
      const txt = p.kind === "mandelbrot" ? `z ← z² + c, z₀ = 0;  centre ${fmt(p.cx, 6)} ${p.cy >= 0 ? "+" : "−"} ${fmt(Math.abs(p.cy), 6)}i, width ${fmt(p.scale * w, 3)}` : `z ← z² + c, c = ${fmt(jc[0], 4)} ${jc[1] >= 0 ? "+" : "−"} ${fmt(Math.abs(jc[1]), 4)}i`;
      ctx.fillText(txt, 14, 22);
      ctx.fillStyle = pal.inkDim;
      ctx.fillText(t({ en: `click to zoom ×2 at a point; ${p.maxIter} iterations max`, zh: `点击在该点放大 2 倍；最多 ${p.maxIter} 次迭代` }), 14, 42);
    }
  });

  const onClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (p.kind === "tree") return;
    const r = e.currentTarget.getBoundingClientRect();
    const x = p.cx + (e.clientX - r.left - r.width / 2) * p.scale;
    const y = p.cy - (e.clientY - r.top - r.height / 2) * p.scale;
    set({ cx: x, cy: y, scale: p.scale / 2 });
  };

  const panel = (
    <>
      <Section title={t({ en: "World", zh: "世界" })}>
        <Segmented ariaLabel="Fractal" value={p.kind} options={[{ value: "mandelbrot", label: "Mandelbrot" }, { value: "julia", label: "Julia" }, { value: "tree", label: t({ en: "Tree", zh: "分形树" }) }]} onChange={(kind) => set({ kind, ...(kind === "julia" ? { cx: 0, cy: 0, scale: 0.0045 } : kind === "mandelbrot" ? { cx: -0.6, cy: 0, scale: 0.004 } : {}) })} />
      </Section>
      {p.kind !== "tree" ? (
        <Section title={t({ en: "Escape time", zh: "逃逸时间" })}>
          <div className="text-[13px]">
            <Tex math={p.kind === "mandelbrot" ? "z_{n+1} = z_n^2 + c,\; z_0 = 0" : "z_{n+1} = z_n^2 + c,\; c \\text{ fixed}"} />
          </div>
          <Slider label={t({ en: "Max iterations", zh: "最大迭代" })} value={p.maxIter} min={20} max={2000} step={10} onChange={(maxIter) => set({ maxIter })} />
          {p.kind === "julia" && (
            <>
              <Slider label="\operatorname{Re} c" tex value={p.jr} min={-1.5} max={0.5} step={0.001} onChange={(jr) => set({ jr })} />
              <Slider label="\operatorname{Im} c" tex value={p.ji} min={-1} max={1} step={0.001} onChange={(ji) => set({ ji })} />
              <Note>{t({ en: "While playing, c circles the chosen value with radius 0.04.", zh: "播放时，c 以半径 0.04 绕所选值旋转。" })}</Note>
            </>
          )}
          <div className="flex gap-2">
            <Btn variant="outline" onClick={() => set({ scale: p.scale * 2 })}>{t({ en: "Zoom out ×2", zh: "缩小 ×2" })}</Btn>
            <Btn variant="outline" onClick={() => set(p.kind === "mandelbrot" ? { cx: -0.6, cy: 0, scale: 0.004 } : { cx: 0, cy: 0, scale: 0.0045 })}>{t({ en: "Reset view", zh: "重置视图" })}</Btn>
          </div>
          <Readout rows={[[t({ en: "magnification", zh: "放大倍数" }), `×${fmt((p.kind === "mandelbrot" ? 0.004 : 0.0045) / p.scale, 4)}`]]} />
          {p.scale < 1e-13 && <Note tone="warn">{t({ en: "Below ~10⁻¹³ per pixel, double-precision rounding starts to show as blocky artefacts.", zh: "每像素低于约 10⁻¹³ 时，双精度舍入误差会显示为块状伪影。" })}</Note>}
        </Section>
      ) : (
        <Section title={t({ en: "Branching rule", zh: "分叉规则" })}>
          <Slider label={t({ en: "Depth", zh: "深度" })} value={p.depth} min={1} max={14} step={1} onChange={(depth) => set({ depth })} />
          <Slider label={t({ en: "Branch angle (rad)", zh: "分叉角（弧度）" })} value={p.angle} min={0} max={1.6} step={0.01} onChange={(angle) => set({ angle })} />
          <Slider label={t({ en: "Length ratio r", zh: "长度比 r" })} value={p.ratio} min={0.3} max={0.85} step={0.01} onChange={(ratio) => set({ ratio })} />
          <Slider label={t({ en: "Asymmetry (rad)", zh: "不对称（弧度）" })} value={p.asym} min={-0.4} max={0.4} step={0.01} onChange={(asym) => set({ asym })} />
          <Readout rows={[[t({ en: "branches", zh: "枝条数" }), branches.length], [t({ en: "total length / trunk", zh: "总长 / 主干" }), fmt(treeLength(p.depth, p.ratio), 4)]]} />
          <Note>{t({ en: "While playing, a depth-weighted sway rotates the branches (wind).", zh: "播放时，随深度加权的摆动使枝条旋转（风）。" })}</Note>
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
      canvas={<canvas ref={ref} onClick={onClick} className={`h-full w-full ${p.kind === "tree" ? "" : "cursor-zoom-in"}`} role="img" aria-label={p.kind === "tree" ? "Fractal tree" : `${p.kind} set; click to zoom`} />}
      panel={panel}
      controls={
        <ExperimentControls
          experimentId="infinite-worlds"
          title={t(meta.title)}
          saveKind="artwork"
          playback={p.kind === "mandelbrot" ? undefined : { ...pb, restart: () => setTime(0), stepForward: () => setTime((x) => x + 1 / 30), clock: `t = ${time.toFixed(1)}` }}
          onReset={() => { setP(DEFAULT); setTime(0); }}
          toggles={{ equations: [showEq, setShowEq] }}
          fullscreenRef={centerRef}
          canvasRef={ref}
          getState={() => ({ ...p, time })}
        />
      }
      learning={fractalContent}
    />
  );
}
