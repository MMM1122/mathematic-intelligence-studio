"use client";
import { useMemo, useRef, useState } from "react";
import { useT } from "@/i18n";
import { getExperiment } from "@/data/experiment-registry";
import { distributionsContent } from "@/data/learning/foundations2";
import { Workspace } from "@/components/studio/Workspace";
import { ExperimentControls, loadSavedParams, useSpaceToPlay } from "@/components/studio/ExperimentControls";
import { Note, Readout, Section, Segmented, Select, Slider } from "@/components/controls";
import { Tex } from "@/components/learning/Tex";
import { useCanvas, usePlayback } from "@/components/visualizations/useCanvas";
import { dot, drawGrid, label, makeView, polyline, readPalette, withAlpha } from "@/lib/renderers/canvas";
import { DISTS, bivariateNormal, density, moments, sample, type DistId, type P } from "@/lib/statistics/distributions";
import { createRng } from "@/lib/math/random";
import { correlation, mean, variance } from "@/lib/statistics/descriptive";
import { fmt } from "@/lib/math/numeric";

const meta = getExperiment("distributions")!;
interface Params { tab: "dist" | "cov"; dist: DistId; params: Record<DistId, P>; seed: number; rho: number; nPairs: number }
const initParams = () => Object.fromEntries((Object.keys(DISTS) as DistId[]).map((d) => [d, Object.fromEntries(DISTS[d].params.map((q) => [q.key, q.def]))])) as Record<DistId, P>;
const DEFAULT: Params = { tab: "dist", dist: "binomial", params: initParams(), seed: 7, rho: 0.6, nPairs: 300 };
const MAX = 20000;
const LABEL: Record<DistId, { en: string; zh: string }> = {
  bernoulli: { en: "Bernoulli", zh: "伯努利" }, binomial: { en: "Binomial", zh: "二项" }, poisson: { en: "Poisson", zh: "泊松" }, geometric: { en: "Geometric", zh: "几何" },
  uniform: { en: "Uniform", zh: "均匀" }, normal: { en: "Normal", zh: "正态" }, exponential: { en: "Exponential", zh: "指数" }, beta: { en: "Beta", zh: "Beta" },
};

function range(id: DistId, q: P): [number, number] {
  const { mean: m, variance: v } = moments(id, q);
  const s = Math.sqrt(v);
  switch (id) {
    case "bernoulli": return [-0.5, 1.5];
    case "binomial": return [-0.5, q.n + 0.5];
    case "poisson": return [-0.5, Math.ceil(m + 5 * s) + 0.5];
    case "geometric": return [0.5, Math.ceil(m + 5 * s) + 0.5];
    case "uniform": return [Math.min(q.a, q.b) - 0.5, Math.max(q.a, q.b) + 0.5];
    case "beta": return [0, 1];
    case "exponential": return [0, m + 6 * s];
    default: return [m - 4.5 * s, m + 4.5 * s];
  }
}

export default function Distributions() {
  const t = useT();
  const [p, setP] = useState<Params>(() => ({ ...DEFAULT, ...loadSavedParams<Params>("distributions") }));
  const [n, setN] = useState(500);
  const [showGrid, setShowGrid] = useState(true);
  const [showEq, setShowEq] = useState(true);
  const centerRef = useRef<HTMLDivElement>(null);
  const q = p.params[p.dist];
  const spec = DISTS[p.dist];
  const all = useMemo(() => {
    const rng = createRng(p.seed);
    return Array.from({ length: MAX }, () => sample(p.dist, q, rng));
  }, [p.dist, q, p.seed]);
  const xs = all.slice(0, n);
  const pairs = useMemo(() => bivariateNormal(p.nPairs, p.rho, createRng(p.seed)), [p.nPairs, p.rho, p.seed]);
  const pb = usePlayback((k) => {
    let end = false;
    setN((x) => {
      const y = Math.min(MAX, Math.round(x * 1.04 + 5 * k));
      if (y >= MAX) end = true;
      return y;
    });
    return !end;
  }, 30);
  useSpaceToPlay(pb.toggle);
  const ex = moments(p.dist, q);
  const sm = mean(xs), sv = xs.length > 1 ? variance(xs) : NaN;
  const cx = pairs.map((r) => r[0]), cy = pairs.map((r) => r[1]);
  const r = correlation(cx, cy);
  const mx = mean(cx), my = mean(cy);
  const cov = cx.reduce((s, x, i) => s + (x - mx) * (cy[i] - my), 0) / (cx.length - 1);

  const { ref } = useCanvas((ctx, { w, h }) => {
    const pal = readPalette();
    if (p.tab === "cov") {
      const vw = makeView([-3.6, 3.6, -3.6, 3.6], w, h, true);
      if (showGrid) drawGrid(ctx, vw, pal, { labels: true });
      for (const [x, y] of pairs) dot(ctx, vw.toPx(x, y), 2.6, withAlpha(pal.sage.startsWith("#") ? pal.sage : "#A8C3AE", 0.8));
      // 2σ ellipse of the true covariance [[1, ρ],[ρ, 1]]: axes along (1,1)/√2 and (1,−1)/√2 with std √(1±ρ)
      const ell: [number, number][] = [];
      for (let k = 0; k <= 100; k++) {
        const a = (k / 100) * 2 * Math.PI;
        const u = 2 * Math.sqrt(1 + p.rho) * Math.cos(a), v = 2 * Math.sqrt(Math.max(0, 1 - p.rho)) * Math.sin(a);
        ell.push(vw.toPx((u + v) / Math.SQRT2, (u - v) / Math.SQRT2));
      }
      polyline(ctx, ell, pal.gold, 1.8);
      // least-squares line of y on x (slope = cov / var x)
      const vx = variance(cx);
      const b = cov / vx;
      polyline(ctx, [vw.toPx(-3.6, my + b * (-3.6 - mx)), vw.toPx(3.6, my + b * (3.6 - mx))], pal.c3, 1.6, [6, 4]);
      if (showEq) label(ctx, `ρ = ${fmt(p.rho, 3)}   sample r = ${fmt(r, 3)}   n = ${pairs.length}`, [14, 22], pal.ink, 13);
      return;
    }
    const [x0, x1] = range(p.dist, q);
    let ymax = 0;
    const bins: { a: number; b: number; h: number }[] = [];
    if (spec.discrete) {
      for (let k = Math.ceil(x0); k <= Math.floor(x1); k++) {
        const c = xs.filter((x) => x === k).length / Math.max(1, xs.length);
        bins.push({ a: k - 0.4, b: k + 0.4, h: c });
        ymax = Math.max(ymax, c, density(p.dist, q, k));
      }
    } else {
      const B = 50, width = (x1 - x0) / B;
      const counts = new Array(B).fill(0);
      for (const x of xs) {
        const i = Math.floor((x - x0) / width);
        if (i >= 0 && i < B) counts[i]++;
      }
      counts.forEach((c, i) => bins.push({ a: x0 + i * width, b: x0 + (i + 1) * width, h: c / (Math.max(1, xs.length) * width) }));
      for (let i = 0; i <= 200; i++) ymax = Math.max(ymax, density(p.dist, q, x0 + ((x1 - x0) * i) / 200));
      ymax = Math.max(ymax, ...bins.map((b) => b.h));
      ymax = Math.min(ymax, 12);
    }
    const vw = makeView([x0, x1, -0.04 * ymax, ymax * 1.12], w, h, false);
    if (showGrid) drawGrid(ctx, vw, pal, { labels: true });
    ctx.fillStyle = withAlpha(pal.sage.startsWith("#") ? pal.sage : "#A8C3AE", 0.55);
    for (const b of bins) {
      const A = vw.toPx(b.a, Math.min(b.h, ymax * 1.1)), B = vw.toPx(b.b, 0);
      ctx.fillRect(A[0], A[1], B[0] - A[0], B[1] - A[1]);
    }
    if (spec.discrete) {
      for (let k = Math.ceil(x0); k <= Math.floor(x1); k++) {
        const d = density(p.dist, q, k);
        polyline(ctx, [vw.toPx(k, 0), vw.toPx(k, d)], pal.gold, 2);
        dot(ctx, vw.toPx(k, d), 3.5, pal.gold);
      }
    } else {
      const pts: [number, number][] = [];
      for (let i = 0; i <= 400; i++) {
        const x = x0 + ((x1 - x0) * i) / 400;
        pts.push(vw.toPx(x, Math.min(density(p.dist, q, x), ymax * 1.1)));
      }
      polyline(ctx, pts, pal.gold, 2.2);
    }
    const mp = vw.toPx(ex.mean, 0);
    polyline(ctx, [[mp[0], 0], [mp[0], h]], pal.c2, 1.2, [5, 4]);
    if (showEq) label(ctx, `${t(LABEL[p.dist])}: n = ${xs.length} samples (bars) vs exact ${spec.discrete ? "pmf" : "pdf"} (gold)`, [14, 22], pal.ink, 13);
  });

  return (
    <Workspace
      meta={meta}
      centerRef={centerRef}
      center={<canvas ref={ref} className="h-full w-full" role="img" aria-label="Histogram of seeded samples against the exact distribution, or a correlated scatter plot" />}
      right={
        <>
          <Section title={t({ en: "View", zh: "视图" })}>
            <Segmented ariaLabel="Tab" value={p.tab} options={[{ value: "dist", label: t({ en: "Distributions", zh: "分布" }) }, { value: "cov", label: t({ en: "Covariance", zh: "协方差" }) }]} onChange={(tab) => setP({ ...p, tab })} />
          </Section>
          {p.tab === "dist" ? (
            <>
              <Section title={t({ en: "Distribution", zh: "分布" })}>
                <Select label={t({ en: "Family", zh: "分布族" })} value={p.dist} options={(Object.keys(DISTS) as DistId[]).map((d) => ({ value: d, label: `${t(LABEL[d])}${DISTS[d].discrete ? "" : " (continuous)"}` }))} onChange={(dist) => setP({ ...p, dist })} />
                <div className="overflow-x-auto text-[12.5px]"><Tex math={spec.tex} /></div>
                {spec.params.map((s) => (
                  <Slider key={s.key} label={s.label} tex value={q[s.key]} min={s.min} max={s.max} step={s.step} onChange={(v) => setP({ ...p, params: { ...p.params, [p.dist]: { ...q, [s.key]: v } } })} />
                ))}
                {p.dist === "uniform" && q.b <= q.a && <Note tone="warn">{t({ en: "Need a < b: the density is undefined otherwise.", zh: "需要 a < b，否则密度无定义。" })}</Note>}
                <Slider label={t({ en: "Samples n", zh: "样本数 n" })} value={n} min={10} max={MAX} step={10} onChange={setN} />
              </Section>
              <Section title={t({ en: "Exact vs sample", zh: "精确值与样本值" })}>
                <Readout rows={[
                  [t({ en: "mean (exact)", zh: "均值（精确）" }), fmt(ex.mean, 5)],
                  [t({ en: "mean (sample)", zh: "均值（样本）" }), fmt(sm, 5)],
                  [t({ en: "variance (exact)", zh: "方差（精确）" }), fmt(ex.variance, 5)],
                  [t({ en: "variance (sample, n−1)", zh: "方差（样本，n−1）" }), fmt(sv, 5)],
                  [t({ en: "standard error of the mean", zh: "均值的标准误" }), fmt(Math.sqrt(ex.variance / Math.max(1, xs.length)), 3)],
                ]} />
                <Note>{t({ en: "Press Play to keep drawing: the histogram converges to the exact shape and the sample mean stays within a few standard errors of the true mean.", zh: "按播放持续抽样：直方图收敛到精确形状，样本均值保持在真实均值的几个标准误之内。" })}</Note>
              </Section>
            </>
          ) : (
            <Section title={t({ en: "Bivariate normal", zh: "二元正态" })}>
              <Slider label="\rho" tex value={p.rho} min={-0.99} max={0.99} step={0.01} onChange={(rho) => setP({ ...p, rho })} />
              <Slider label={t({ en: "Pairs n", zh: "样本对数 n" })} value={p.nPairs} min={10} max={3000} step={10} onChange={(nPairs) => setP({ ...p, nPairs })} />
              <div className="overflow-x-auto text-[12.5px]"><Tex math={`\\hat\\Sigma = \\begin{bmatrix} ${fmt(variance(cx), 3)} & ${fmt(cov, 3)} \\\\ ${fmt(cov, 3)} & ${fmt(variance(cy), 3)} \\end{bmatrix},\\quad \\Sigma = \\begin{bmatrix} 1 & ${fmt(p.rho, 3)} \\\\ ${fmt(p.rho, 3)} & 1 \\end{bmatrix}`} /></div>
              <Readout rows={[["ρ", fmt(p.rho, 3)], [t({ en: "sample correlation r", zh: "样本相关系数 r" }), fmt(r, 4)], [t({ en: "sample covariance", zh: "样本协方差" }), fmt(cov, 4)]]} />
              <Note>{t({ en: "Gold: the true 2σ ellipse. Dashed: least-squares line of y on x, whose slope is Cov(x,y)/Var(x).", zh: "金色：真实的 2σ 椭圆。虚线：y 对 x 的最小二乘直线，斜率为 Cov(x,y)/Var(x)。" })}</Note>
            </Section>
          )}
        </>
      }
      controls={
        <ExperimentControls
          experimentId="distributions"
          title={t(meta.title)}
          playback={p.tab === "dist" ? { ...pb, restart: () => { setN(10); pb.setPlaying(true); }, stepForward: () => setN((x) => Math.min(MAX, x + 100)), stepBack: () => setN((x) => Math.max(10, x - 100)), canBack: n > 10, clock: `n = ${n}` } : undefined}
          onReset={() => { setP(DEFAULT); setN(500); }}
          onRandomize={() => setP({ ...p, seed: Math.floor(Math.random() * 1e6) })}
          seed={[p.seed, (seed) => setP({ ...p, seed })]}
          toggles={{ grid: [showGrid, setShowGrid], equations: [showEq, setShowEq] }}
          fullscreenRef={centerRef}
          canvasRef={ref}
          getState={() => ({ ...p, n, exact: ex, sampleMean: sm, sampleVariance: sv, correlation: r })}
        />
      }
      learning={distributionsContent}
    />
  );
}
