"use client";
import { useMemo, useRef, useState } from "react";
import { useT } from "@/i18n";
import { getExperiment } from "@/data/experiment-registry";
import { highDimContent } from "@/data/learning/high-dimensional";
import { Workspace } from "@/components/studio/Workspace";
import { ExperimentControls, loadSavedParams } from "@/components/studio/ExperimentControls";
import { Note, Readout, Section, Segmented, Slider } from "@/components/controls";
import { LineChart } from "@/components/visualizations/LineChart";
import { useCanvas } from "@/components/visualizations/useCanvas";
import { label, readPalette } from "@/lib/renderers/canvas";
import { ballToCubeRatio, distanceStats, knnExperiment, shellFraction } from "@/lib/ml/high-dim";
import { createRng, randomSeed } from "@/lib/math/random";
import { fmt } from "@/lib/math/numeric";

const meta = getExperiment("high-dimensional")!;
const DIMS = [1, 2, 3, 5, 10, 20, 50, 100, 200, 500, 1000];
const NOISE_DIMS = [0, 2, 5, 10, 20, 50, 100];
const VOL_D = Array.from({ length: 30 }, (_, i) => i + 1);

interface Params {
  tab: "distances" | "volume" | "knn";
  logD: number;
  n: number;
  eps: number;
  noiseDims: number;
  logScale: number;
  k: number;
  seed: number;
}
const DEFAULT: Params = { tab: "distances", logD: 1, n: 80, eps: 0.05, noiseDims: 0, logScale: 2, k: 5, seed: 1 };

export default function HighDimensional() {
  const t = useT();
  const [p, setP] = useState<Params>(() => ({ ...DEFAULT, ...loadSavedParams<Params>("high-dimensional") }));
  const [showEq, setShowEq] = useState(true);
  const centerRef = useRef<HTMLDivElement>(null);
  const set = (q: Partial<Params>) => setP((o) => ({ ...o, ...q }));
  const d = Math.max(1, Math.round(Math.pow(10, p.logD)));

  const stats = useMemo(() => (p.tab === "distances" ? distanceStats(createRng(p.seed), p.n, d) : null), [p.tab, p.seed, p.n, d]);
  const curve = useMemo(() => (p.tab === "distances" ? DIMS.map((dd) => distanceStats(createRng(p.seed + dd), 60, dd)) : []), [p.tab, p.seed]);
  const mc = useMemo(() => {
    if (p.tab !== "volume") return null;
    const rng = createRng(p.seed);
    const dd = Math.min(d, 30);
    const pts: { x: number; y: number; inside: boolean }[] = [];
    let inside = 0;
    const N = 4000;
    for (let i = 0; i < N; i++) {
      let r2 = 0;
      let x = 0;
      let y = 0;
      for (let k = 0; k < dd; k++) {
        const u = rng.uniform(-1, 1);
        r2 += u * u;
        if (k === 0) x = u;
        if (k === 1) y = u;
      }
      const ins = r2 <= 1;
      if (ins) inside++;
      if (i < 1500) pts.push({ x, y, inside: ins });
    }
    return { dd, pts, frac: inside / N, N };
  }, [p.tab, p.seed, d]);
  const knn = useMemo(() => {
    if (p.tab !== "knn") return null;
    const scale = Math.pow(10, p.logScale);
    const run = (noiseDims: number, standardise: boolean) => knnExperiment(createRng(p.seed), { nTrain: 200, nTest: 300, noiseDims, unitScale: scale, k: p.k, standardise });
    return {
      raw: run(p.noiseDims, false),
      std: run(p.noiseDims, true),
      curveRaw: NOISE_DIMS.map((nd) => run(nd, false)),
      curveStd: NOISE_DIMS.map((nd) => run(nd, true)),
    };
  }, [p.tab, p.seed, p.logScale, p.k, p.noiseDims]);

  const { ref } = useCanvas((ctx, { w, h }) => {
    const pal = readPalette();
    const pad = 40;
    if (p.tab === "distances" && stats) {
      const bins = 60;
      const lo = 0;
      const hi = 2;
      const counts = new Array(bins).fill(0);
      stats.normalised.forEach((v) => {
        const b = Math.floor(((v - lo) / (hi - lo)) * bins);
        if (b >= 0 && b < bins) counts[b]++;
      });
      const mx = Math.max(...counts);
      const bw = (w - 2 * pad) / bins;
      ctx.fillStyle = pal.gold;
      counts.forEach((c, i) => {
        const bh = ((h - 2 * pad - 50) * c) / mx;
        ctx.fillRect(pad + i * bw + 0.5, h - pad - bh, bw - 1, bh);
      });
      ctx.strokeStyle = pal.lineStrong;
      ctx.beginPath();
      ctx.moveTo(pad, h - pad);
      ctx.lineTo(w - pad, h - pad);
      ctx.stroke();
      ctx.fillStyle = pal.muted;
      ctx.font = "11px var(--font-jetbrains)";
      for (const v of [0, 0.5, 1, 1.5, 2]) ctx.fillText(String(v), pad + ((w - 2 * pad) * v) / 2 - 6, h - pad + 16);
      if (showEq) {
        label(ctx, `${stats.normalised.length} pairwise distances of ${p.n} uniform points in [0,1]^${d}, divided by their mean`, [14, 22], pal.ink, 13);
        label(ctx, `nearest pair ${fmt(stats.min / stats.mean, 3)} × mean, farthest ${fmt(stats.max / stats.mean, 3)} × mean`, [14, 42], pal.inkDim, 12);
      }
    } else if (p.tab === "volume" && mc) {
      const S = Math.min(w, h) - 2 * pad - 40;
      const ox = (w - S) / 2;
      const oy = pad + 40;
      ctx.strokeStyle = pal.lineStrong;
      ctx.strokeRect(ox, oy, S, S);
      mc.pts.forEach((q) => {
        ctx.fillStyle = q.inside ? pal.gold : pal.c2;
        ctx.globalAlpha = q.inside ? 0.95 : 0.35;
        ctx.fillRect(ox + ((q.x + 1) / 2) * S - 1.5, oy + ((1 - q.y) / 2) * S - 1.5, 3, 3);
      });
      ctx.globalAlpha = 1;
      ctx.strokeStyle = pal.inkDim;
      ctx.beginPath();
      ctx.arc(ox + S / 2, oy + S / 2, S / 2, 0, Math.PI * 2);
      ctx.stroke();
      if (showEq) {
        label(ctx, `uniform points in [−1,1]^${mc.dd}, showing coordinates 1–2; gold = inside the unit ball`, [14, 22], pal.ink, 13);
        label(ctx, `Monte Carlo ${fmt(mc.frac, 4)} (${mc.N} samples)   exact ${fmt(ballToCubeRatio(mc.dd), 4)}`, [14, 42], pal.inkDim, 12);
      }
    } else if (p.tab === "knn" && knn) {
      const bars = [
        { k: t({ en: "raw features", zh: "原始特征" }), v: knn.raw, c: pal.c2 },
        { k: t({ en: "standardised", zh: "标准化后" }), v: knn.std, c: pal.gold },
      ];
      const bw = (w - 2 * pad) / 4;
      bars.forEach((b, i) => {
        const x = pad + bw * (0.5 + i * 2);
        const bh = (h - 2 * pad - 60) * b.v;
        ctx.fillStyle = b.c;
        ctx.fillRect(x, h - pad - bh, bw, bh);
        ctx.fillStyle = pal.ink;
        ctx.font = "13px var(--font-inter)";
        ctx.fillText(`${b.k}: ${fmt(b.v * 100, 3)}%`, x, h - pad - bh - 8);
      });
      const yc = h - pad - (h - 2 * pad - 60) * 0.5;
      ctx.strokeStyle = pal.inkDim;
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      ctx.moveTo(pad, yc);
      ctx.lineTo(w - pad, yc);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = pal.muted;
      ctx.font = "11px var(--font-jetbrains)";
      ctx.fillText("50% = guessing", w - pad - 100, yc - 6);
      if (showEq) {
        label(ctx, `${p.k}-NN test accuracy. 2 informative features + 1 irrelevant feature in units ×${fmt(Math.pow(10, p.logScale), 3)} + ${p.noiseDims} noise features`, [14, 22], pal.ink, 13);
      }
    }
  });

  return (
    <Workspace
      meta={meta}
      centerRef={centerRef}
      center={<canvas ref={ref} className="h-full w-full" role="img" aria-label="High-dimensional geometry experiment" />}
      right={
        <>
          <Section title={t({ en: "Experiment", zh: "实验" })}>
            <Segmented ariaLabel="Experiment" value={p.tab} options={[{ value: "distances", label: t({ en: "Distances", zh: "距离" }) }, { value: "volume", label: t({ en: "Volume", zh: "体积" }) }, { value: "knn", label: t({ en: "Scaling & k-NN", zh: "缩放与 k-NN" }) }]} onChange={(tab) => set({ tab })} />
          </Section>
          {p.tab !== "knn" && (
            <Section title={t({ en: "Dimension", zh: "维度" })}>
              <Slider label={`d = ${d}`} value={p.logD} min={0} max={3} step={0.05} format={() => String(d)} onChange={(logD) => set({ logD })} />
              {p.tab === "distances" && <Slider label={t({ en: "Points", zh: "点数" })} value={p.n} min={10} max={150} step={5} onChange={(n) => set({ n })} />}
              {p.tab === "volume" && <Slider label={t({ en: "Shell thickness ε", zh: "壳厚 ε" })} value={p.eps} min={0.01} max={0.3} step={0.01} onChange={(eps) => set({ eps })} />}
              {p.tab === "distances" && stats && (
                <Readout
                  rows={[
                    [t({ en: "mean distance", zh: "平均距离" }), fmt(stats.mean, 4)],
                    ["√(d/6)", fmt(Math.sqrt(d / 6), 4)],
                    ["sd / mean", fmt(stats.sd / stats.mean, 4)],
                    ["(max − min) / min", fmt(stats.contrast, 4)],
                  ]}
                />
              )}
              {p.tab === "volume" && (
                <>
                  <Readout
                    rows={[
                      [t({ en: "ball / cube volume", zh: "球 / 立方体体积" }), fmt(ballToCubeRatio(d), 4)],
                      [t({ en: `ball volume within ε of surface`, zh: "距表面 ε 内的球体积" }), `${fmt(shellFraction(d, p.eps) * 100, 4)}%`],
                    ]}
                  />
                  {d > 30 && <Note>{t({ en: "The scatter uses d = 30 (sampling is capped); the readouts use the exact formulas at the chosen d.", zh: "散点图使用 d = 30（采样有上限）；读数使用所选 d 的精确公式。" })}</Note>}
                </>
              )}
            </Section>
          )}
          {p.tab === "knn" && knn && (
            <Section title={t({ en: "Distance-based model", zh: "基于距离的模型" })}>
              <Slider label={t({ en: "Units of the irrelevant feature (log₁₀)", zh: "无关特征的单位（log₁₀）" })} value={p.logScale} min={0} max={4} step={0.1} onChange={(logScale) => set({ logScale })} />
              <Slider label={t({ en: "Extra noise features", zh: "额外噪声特征" })} value={p.noiseDims} min={0} max={100} step={1} onChange={(noiseDims) => set({ noiseDims })} />
              <Slider label="k" value={p.k} min={1} max={25} step={2} onChange={(k) => set({ k })} />
              <Readout
                rows={[
                  [t({ en: "accuracy, raw", zh: "准确率（原始）" }), `${fmt(knn.raw * 100, 4)}%`],
                  [t({ en: "accuracy, standardised", zh: "准确率（标准化）" }), `${fmt(knn.std * 100, 4)}%`],
                ]}
              />
              <Note>{t({ en: "Standardisation uses means and standard deviations from the training set only.", zh: "标准化只使用训练集的均值与标准差。" })}</Note>
            </Section>
          )}
        </>
      }
      controls={
        <ExperimentControls
          experimentId="high-dimensional"
          title={t(meta.title)}
          onReset={() => setP(DEFAULT)}
          onRandomize={() => set({ seed: randomSeed() })}
          seed={[p.seed, (seed) => set({ seed })]}
          toggles={{ equations: [showEq, setShowEq] }}
          fullscreenRef={centerRef}
          canvasRef={ref}
          getState={() => ({ ...p, d, distance: stats ? { mean: stats.mean, sd: stats.sd, contrast: stats.contrast } : undefined, knn })}
        />
      }
      below={
        <div className="px-4 py-5">
          {p.tab === "distances" && (
            <>
              <h3 className="mb-2 font-mono text-[11px] uppercase tracking-[0.12em] text-muted">{t({ en: "Relative spread of distances vs dimension (60 points each)", zh: "距离相对离散度与维度（每次 60 点）" })}</h3>
              <LineChart ariaLabel="Relative contrast and coefficient of variation of distances versus dimension" logX logY xLabel="d" marker={d} series={[{ label: "(max − min)/min", xs: DIMS, values: curve.map((c) => c.contrast), color: "gold", points: true }, { label: "sd/mean", xs: DIMS, values: curve.map((c) => c.sd / c.mean), color: "c2", points: true }]} height={200} />
            </>
          )}
          {p.tab === "volume" && (
            <>
              <h3 className="mb-2 font-mono text-[11px] uppercase tracking-[0.12em] text-muted">{t({ en: "Exact formulas vs dimension", zh: "精确公式与维度" })}</h3>
              <LineChart ariaLabel="Ball to cube volume ratio and shell fraction versus dimension" logY xLabel="d" series={[{ label: "ball / cube", xs: VOL_D, values: VOL_D.map(ballToCubeRatio), color: "gold", points: true }, { label: `shell fraction, ε = ${p.eps}`, xs: VOL_D, values: VOL_D.map((x) => shellFraction(x, p.eps)), color: "c2", points: true }]} height={200} />
            </>
          )}
          {p.tab === "knn" && knn && (
            <>
              <h3 className="mb-2 font-mono text-[11px] uppercase tracking-[0.12em] text-muted">{t({ en: "Accuracy vs number of irrelevant noise features", zh: "准确率与无关噪声特征数" })}</h3>
              <LineChart ariaLabel="k-NN accuracy versus number of noise features" xLabel={t({ en: "noise features", zh: "噪声特征" })} marker={p.noiseDims} series={[{ label: "raw", xs: NOISE_DIMS, values: knn.curveRaw, color: "c2", points: true }, { label: "standardised", xs: NOISE_DIMS, values: knn.curveStd, color: "gold", points: true }]} height={200} />
            </>
          )}
        </div>
      }
      learning={highDimContent}
    />
  );
}
