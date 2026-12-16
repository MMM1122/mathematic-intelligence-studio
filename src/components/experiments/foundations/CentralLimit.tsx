"use client";
import { useMemo, useRef, useState } from "react";
import { useT } from "@/i18n";
import { getExperiment } from "@/data/experiment-registry";
import { cltContent } from "@/data/learning/foundations";
import { Workspace } from "@/components/studio/Workspace";
import { ExperimentControls, loadSavedParams, useSpaceToPlay } from "@/components/studio/ExperimentControls";
import { Note, Readout, Section, Select, Slider } from "@/components/controls";
import { useCanvas, usePlayback } from "@/components/visualizations/useCanvas";
import { createRng, randomSeed, type Rng } from "@/lib/math/random";
import { mean, variance } from "@/lib/statistics/descriptive";
import { readPalette, withAlpha } from "@/lib/renderers/canvas";
import { fmt } from "@/lib/math/numeric";

const meta = getExperiment("clt")!;
type Dist = "uniform" | "exponential" | "bernoulli" | "bimodal" | "cauchy";
const DISTS: Record<Dist, { label: string; mu: number; sigma: number; draw: (r: Rng) => number; range: [number, number] }> = {
  uniform: { label: "Uniform(0, 1)", mu: 0.5, sigma: Math.sqrt(1 / 12), draw: (r) => r.next(), range: [0, 1] },
  exponential: { label: "Exponential(1)", mu: 1, sigma: 1, draw: (r) => -Math.log(1 - r.next()), range: [0, 4] },
  bernoulli: { label: "Bernoulli(0.2)", mu: 0.2, sigma: Math.sqrt(0.16), draw: (r) => (r.next() < 0.2 ? 1 : 0), range: [0, 1] },
  bimodal: { label: "Bimodal ±1 + N(0, 0.2²)", mu: 0, sigma: Math.sqrt(1 + 0.04), draw: (r) => (r.next() < 0.5 ? -1 : 1) + r.normal(0, 0.2), range: [-2, 2] },
  cauchy: { label: "Cauchy (infinite variance)", mu: NaN, sigma: NaN, draw: (r) => Math.tan(Math.PI * (r.next() - 0.5)), range: [-5, 5] },
};

interface Params {
  dist: Dist;
  n: number;
  seed: number;
}

export default function CentralLimit() {
  const t = useT();
  const [p, setP] = useState<Params>(() => ({ dist: "exponential", n: 5, seed: 1, ...loadSavedParams<Params>("clt") }));
  const rng = useRef(createRng(p.seed));
  const [means, setMeans] = useState<number[]>([]);
  const [showGrid, setShowGrid] = useState(true);
  const [showEq, setShowEq] = useState(true);
  const [showTrails, setShowTrails] = useState(true);
  const centerRef = useRef<HTMLDivElement>(null);
  const D = DISTS[p.dist];
  const reset = (q: Params) => {
    rng.current = createRng(q.seed);
    setP(q);
    setMeans([]);
  };
  const drawMeans = (k: number) => {
    const out: number[] = [];
    for (let j = 0; j < k; j++) {
      let s = 0;
      for (let i = 0; i < p.n; i++) s += D.draw(rng.current);
      out.push(s / p.n);
    }
    setMeans((m) => (m.length > 20000 ? m : [...m, ...out]));
  };
  const pb = usePlayback((k) => drawMeans(k * 5), 30);
  useSpaceToPlay(pb.toggle);
  const stats = useMemo(() => (means.length > 1 ? { m: mean(means), sd: Math.sqrt(variance(means)) } : null), [means]);
  const { ref } = useCanvas((ctx, { w, h }) => {
    const pal = readPalette();
    const [lo, hi] = D.range;
    const bins = 60;
    const counts = new Array(bins).fill(0);
    let outside = 0;
    for (const m of means) {
      const b = Math.floor(((m - lo) / (hi - lo)) * bins);
      if (b >= 0 && b < bins) counts[b]++;
      else outside++;
    }
    const pad = 30;
    const bw = (w - 2 * pad) / bins;
    const binWidth = (hi - lo) / bins;
    const sd = D.sigma / Math.sqrt(p.n);
    const peak = Number.isFinite(sd) ? 1 / (sd * Math.sqrt(2 * Math.PI)) : 1;
    const maxDens = Math.max(peak, ...counts.map((c) => c / Math.max(1, means.length) / binWidth));
    const Y = (d: number) => h - pad - (d / maxDens) * (h - 2 * pad);
    if (showGrid) {
      ctx.strokeStyle = pal.line;
      ctx.beginPath();
      ctx.moveTo(pad, h - pad);
      ctx.lineTo(w - pad, h - pad);
      ctx.stroke();
      ctx.fillStyle = pal.muted;
      ctx.font = "10px var(--font-jetbrains)";
      for (let k = 0; k <= 4; k++) ctx.fillText(fmt(lo + ((hi - lo) * k) / 4, 2), pad + ((w - 2 * pad) * k) / 4 - 8, h - pad + 14);
    }
    ctx.fillStyle = withAlpha(pal.sage.startsWith("#") ? pal.sage : "#a8c3ae", 0.55);
    counts.forEach((c, i) => {
      const d = c / Math.max(1, means.length) / binWidth;
      ctx.fillRect(pad + i * bw + 0.5, Y(d), bw - 1, h - pad - Y(d));
    });
    if (showTrails && Number.isFinite(sd)) {
      ctx.strokeStyle = pal.gold;
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (let i = 0; i <= 300; i++) {
        const x = lo + ((hi - lo) * i) / 300;
        const d = Math.exp(-((x - D.mu) ** 2) / (2 * sd * sd)) / (sd * Math.sqrt(2 * Math.PI));
        const px = pad + ((x - lo) / (hi - lo)) * (w - 2 * pad);
        if (i === 0) ctx.moveTo(px, Y(d));
        else ctx.lineTo(px, Y(d));
      }
      ctx.stroke();
    }
    if (showEq) {
      ctx.fillStyle = pal.ink;
      ctx.font = "13px var(--font-inter)";
      ctx.fillText(`${means.length} sample means of n = ${p.n} draws from ${D.label}`, 14, 22);
      if (Number.isFinite(sd)) {
        ctx.fillStyle = pal.gold;
        ctx.fillText(`N(μ, σ²/n) = N(${fmt(D.mu, 3)}, ${fmt(sd * sd, 3)})`, 14, 40);
      }
      if (outside) {
        ctx.fillStyle = pal.muted;
        ctx.fillText(`${outside} means outside the plotted range`, 14, 58);
      }
    }
  });
  return (
    <Workspace
      meta={meta}
      centerRef={centerRef}
      center={<canvas ref={ref} className="h-full w-full" role="img" aria-label="Histogram of sample means with the CLT normal approximation" />}
      right={
        <>
          <Section title={t({ en: "Source distribution", zh: "源分布" })}>
            <Select label="P" value={p.dist} options={(Object.keys(DISTS) as Dist[]).map((k) => ({ value: k, label: DISTS[k].label }))} onChange={(dist) => reset({ ...p, dist })} />
            <Slider label={t({ en: "Sample size n", zh: "样本量 n" })} value={p.n} min={1} max={200} step={1} onChange={(n) => reset({ ...p, n })} />
          </Section>
          <Section title={t({ en: "Sampling distribution of the mean", zh: "均值的抽样分布" })}>
            <Readout
              rows={[
                [t({ en: "means collected", zh: "已收集均值" }), means.length],
                ["μ (exact)", fmt(D.mu, 4)],
                [t({ en: "mean of means", zh: "均值的均值" }), stats ? fmt(stats.m, 4) : "—"],
                ["σ/√n (exact)", fmt(D.sigma / Math.sqrt(p.n), 4)],
                [t({ en: "sd of means", zh: "均值的标准差" }), stats ? fmt(stats.sd, 4) : "—"],
              ]}
            />
            {p.dist === "cauchy" && <Note tone="warn">{t({ en: "Infinite variance: the CLT does not apply. The mean of n Cauchy draws is again Cauchy.", zh: "方差无穷：CLT 不适用。n 个柯西样本的均值仍为柯西分布。" })}</Note>}
          </Section>
        </>
      }
      controls={
        <ExperimentControls
          experimentId="clt"
          title={t(meta.title)}
          playback={{ ...pb, restart: () => reset(p), stepForward: () => drawMeans(1), stepBack: () => setMeans((m) => m.slice(0, -1)), canBack: means.length > 0, clock: `${means.length} means` }}
          onReset={() => reset({ dist: "exponential", n: 5, seed: 1 })}
          onRandomize={() => reset({ ...p, seed: randomSeed() })}
          seed={[p.seed, (seed) => reset({ ...p, seed })]}
          toggles={{ grid: [showGrid, setShowGrid], equations: [showEq, setShowEq], trails: [showTrails, setShowTrails] }}
          fullscreenRef={centerRef}
          canvasRef={ref}
          getState={() => ({ ...p, collected: means.length, meanOfMeans: stats?.m, sdOfMeans: stats?.sd })}
        />
      }
      learning={cltContent}
    />
  );
}
