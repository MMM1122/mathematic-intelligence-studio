"use client";
import { useMemo, useRef, useState } from "react";
import { useT } from "@/i18n";
import { getExperiment } from "@/data/experiment-registry";
import { pcaContent } from "@/data/learning/pca";
import { Workspace } from "@/components/studio/Workspace";
import { ExperimentControls, loadSavedParams, useSpaceToPlay } from "@/components/studio/ExperimentControls";
import { Note, Readout, Section, Slider } from "@/components/controls";
import { Tex } from "@/components/learning/Tex";
import { LineChart } from "@/components/visualizations/LineChart";
import { useAnimationFrame, useCanvas, usePlayback, useReducedMotion } from "@/components/visualizations/useCanvas";
import { pca, projectedVariance } from "@/lib/statistics/pca";
import { createRng, randomSeed } from "@/lib/math/random";
import { arrow, dot as drawDot, drawGrid, label, makeView, polyline, readPalette, withAlpha } from "@/lib/renderers/canvas";
import { fmt, smoothstep } from "@/lib/math/numeric";

const meta = getExperiment("pca")!;

interface Params {
  seed: number;
  n: number;
  spread: number;
  ratio: number;
  angle: number;
  candidate: number;
  points?: [number, number][];
}

const DEFAULT: Params = { seed: 7, n: 40, spread: 1.6, ratio: 0.35, angle: 35, candidate: 100 };

function generate(p: Params): [number, number][] {
  const rng = createRng(p.seed);
  const a = (p.angle * Math.PI) / 180;
  return Array.from({ length: p.n }, () => {
    const u = rng.normal(0, p.spread);
    const v = rng.normal(0, p.spread * p.ratio);
    return [Number((1 + u * Math.cos(a) - v * Math.sin(a)).toFixed(3)), Number((0.5 + u * Math.sin(a) + v * Math.cos(a)).toFixed(3))];
  });
}

const STAGES = [
  { en: "Original data", zh: "原始数据" },
  { en: "1 · Mean μ", zh: "1 · 均值 μ" },
  { en: "2 · Centered data", zh: "2 · 中心化" },
  { en: "3 · Covariance Σ", zh: "3 · 协方差 Σ" },
  { en: "4 · Principal directions", zh: "4 · 主方向" },
  { en: "5 · Project onto u₁", zh: "5 · 投影到 u₁" },
  { en: "6 · Reconstruct", zh: "6 · 重构" },
];

export default function PCAStudio() {
  const t = useT();
  const [saved]=useState(()=>loadSavedParams<Params&{step:number;mode:string}>("pca"))
  const centering = (saved ? saved.mode : new URLSearchParams(location.search).get("mode")) === "centered-data";
  const [p, setP] = useState<Params>(() => {
    const q={...DEFAULT}
    const keys=["seed","n","spread","ratio","angle","candidate"] as const
    for(const key of keys)if(Number.isFinite(saved?.[key]))q[key]=saved![key]!
    q.n=Math.round(Math.max(5,Math.min(200,q.n)))
    if(Array.isArray(saved?.points)&&saved.points.length>=2&&saved.points.length<=5000&&saved.points.every(r=>Array.isArray(r)&&r.length===2&&r.every(a=>Number.isFinite(a)&&Math.abs(a)<1e8)))q.points=saved.points
    return q
  });
  const [pts, setPts] = useState<[number, number][]>(() => p.points ?? generate(p));
  const [s, setS] = useState(typeof saved?.step==="number"?Math.max(0,Math.min(6,saved.step)):centering ? 2 : 0);
  const [showGrid, setShowGrid] = useState(true);
  const [showEq, setShowEq] = useState(true);
  const [showTrails, setShowTrails] = useState(true);
  const centerRef = useRef<HTMLDivElement>(null);
  const drag = useRef<number | null>(null);

  const res = useMemo(() => (pts.length >= 2 ? pca(pts) : null), [pts]);
  const pb = usePlayback((n) => {
    let end = false;
    setS((x) => {
      const nx = x + n / 50;
      if (nx >= 6) {
        end = true;
        return 6;
      }
      return nx;
    });
    return !end;
  }, 40);
  useSpaceToPlay(pb.toggle);

  const u1: [number, number] = res ? [res.components[0][0], res.components[1][0]] : [1, 0];
  const u2: [number, number] = res ? [res.components[0][1], res.components[1][1]] : [0, 1];
  const mu = res?.mean ?? [0, 0];
  const th = (p.candidate * Math.PI) / 180;
  const cand: [number, number] = [Math.cos(th), Math.sin(th)];
  const candVar = res ? projectedVariance(res.covariance, cand) : 0;
  const totalVar = res ? res.eigenvalues[0] + res.eigenvalues[1] : 0;
  const n = pts.length;

  const domain: [number, number, number, number] = useMemo(() => {
    let xmin = -1;
    let xmax = 1;
    let ymin = -1;
    let ymax = 1;
    for (const q of pts) {
      xmin = Math.min(xmin, q[0], q[0] - mu[0]);
      xmax = Math.max(xmax, q[0], q[0] - mu[0]);
      ymin = Math.min(ymin, q[1], q[1] - mu[1]);
      ymax = Math.max(ymax, q[1], q[1] - mu[1]);
    }
    const pad = 0.8;
    return [xmin - pad, xmax + pad, ymin - pad, ymax + pad];
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pts.length, p.seed, p.n, p.spread, p.ratio, p.angle]);

  const { ref } = useCanvas((ctx, { w, h }) => {
    const pal = readPalette();
    const v = makeView(domain, w, h, true);
    if (showGrid) drawGrid(ctx, v, pal, { labels: true });
    if (!res) return;
    // centering shift: 0 for s<=1, animated 1→2, full until 6, then back during reconstruction
    const c = s <= 1 ? 0 : s < 2 ? smoothstep(s - 1) : s < 5.5 ? 1 : s < 6 ? 1 - smoothstep((s - 5.5) * 2) : 0;
    const shift: [number, number] = [-mu[0] * c, -mu[1] * c];
    const projT = s <= 4 ? 0 : s < 5 ? smoothstep(s - 4) : 1;
    const origin = v.toPx(mu[0] + shift[0], mu[1] + shift[1]);
    // candidate direction line
    const L = 12;
    const candA = v.toPx(mu[0] + shift[0] - cand[0] * L, mu[1] + shift[1] - cand[1] * L);
    const candB = v.toPx(mu[0] + shift[0] + cand[0] * L, mu[1] + shift[1] + cand[1] * L);
    polyline(ctx, [candA, candB], withAlpha(pal.c2.startsWith("#") ? pal.c2 : "#8fb8c9", 0.6), 1.2, [6, 5]);
    // covariance ellipse (2 sd)
    if (s >= 3) {
      const a = Math.min(1, s - 3 + 0.0001);
      ctx.strokeStyle = withAlpha(pal.sage.startsWith("#") ? pal.sage : "#a8c3ae", 0.8 * a);
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      for (let i = 0; i <= 100; i++) {
        const ang = (2 * Math.PI * i) / 100;
        const e1 = 2 * Math.sqrt(res.eigenvalues[0]) * Math.cos(ang);
        const e2 = 2 * Math.sqrt(res.eigenvalues[1]) * Math.sin(ang);
        const q = v.toPx(mu[0] + shift[0] + e1 * u1[0] + e2 * u2[0], mu[1] + shift[1] + e1 * u1[1] + e2 * u2[1]);
        if (i === 0) ctx.moveTo(q[0], q[1]);
        else ctx.lineTo(q[0], q[1]);
      }
      ctx.stroke();
    }
    // principal axis line through the mean
    if (s >= 4) {
      const A = v.toPx(mu[0] + shift[0] - u1[0] * L, mu[1] + shift[1] - u1[1] * L);
      const B = v.toPx(mu[0] + shift[0] + u1[0] * L, mu[1] + shift[1] + u1[1] * L);
      polyline(ctx, [A, B], withAlpha(pal.gold.startsWith("#") ? pal.gold : "#d6b77a", 0.45), 1);
    }
    // points, projection lines, residuals
    pts.forEach((q) => {
      const xc = [q[0] - mu[0], q[1] - mu[1]];
      const z = xc[0] * u1[0] + xc[1] * u1[1];
      const proj = [mu[0] + z * u1[0], mu[1] + z * u1[1]];
      const P0: [number, number] = [q[0] + shift[0], q[1] + shift[1]];
      const P1: [number, number] = [proj[0] + shift[0], proj[1] + shift[1]];
      if (s >= 4.5 && showTrails) polyline(ctx, [v.toPx(P0[0], P0[1]), v.toPx(P1[0], P1[1])], pal.c3, 1, [3, 3]);
      const P = [P0[0] + (P1[0] - P0[0]) * projT, P0[1] + (P1[1] - P0[1]) * projT];
      if (projT > 0 && showTrails) drawDot(ctx, v.toPx(P0[0], P0[1]), 2.5, withAlpha(pal.ink.startsWith("#") ? pal.ink : "#e6e9dd", 0.25));
      drawDot(ctx, v.toPx(P[0], P[1]), 4, projT >= 1 ? pal.gold : pal.ink, pal.bg);
    });
    // mean marker
    if (s >= 1) {
      const m = v.toPx(mu[0] + shift[0], mu[1] + shift[1]);
      ctx.strokeStyle = pal.gold;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(m[0] - 8, m[1]);
      ctx.lineTo(m[0] + 8, m[1]);
      ctx.moveTo(m[0], m[1] - 8);
      ctx.lineTo(m[0], m[1] + 8);
      ctx.stroke();
      label(ctx, c > 0.5 ? "μ → 0" : "μ", [m[0] + 10, m[1] - 10], pal.gold, 12);
    }
    if (s >= 4) {
      const k = Math.min(1, s - 4 + 0.0001);
      arrow(ctx, origin, v.toPx(mu[0] + shift[0] + u1[0] * Math.sqrt(res.eigenvalues[0]) * 2 * k, mu[1] + shift[1] + u1[1] * Math.sqrt(res.eigenvalues[0]) * 2 * k), pal.gold, 2.6);
      arrow(ctx, origin, v.toPx(mu[0] + shift[0] + u2[0] * Math.sqrt(res.eigenvalues[1]) * 2 * k, mu[1] + shift[1] + u2[1] * Math.sqrt(res.eigenvalues[1]) * 2 * k), pal.c4, 2.2);
      const t1 = v.toPx(mu[0] + shift[0] + u1[0] * Math.sqrt(res.eigenvalues[0]) * 2.15, mu[1] + shift[1] + u1[1] * Math.sqrt(res.eigenvalues[0]) * 2.15);
      label(ctx, "2√λ₁ u₁", t1, pal.gold, 12);
    }
    if (showEq) {
      label(ctx, t(STAGES[Math.min(6, Math.floor(s + 1e-6))]), [14, 22], pal.ink, 13);
      label(ctx, t({ en: "drag points · click to add · shift-click to remove", zh: "拖动点 · 点击添加 · Shift+点击删除" }), [14, h - 12], pal.muted, 11);
    }
  });

  const onPointer = (e: React.PointerEvent<HTMLCanvasElement>, type: "down" | "move" | "up") => {
    const c = e.currentTarget;
    const r = c.getBoundingClientRect();
    const v = makeView(domain, r.width, r.height, true);
    const [x, y] = v.toWorld(e.clientX - r.left, e.clientY - r.top);
    if (type === "down") {
      if (s > 1) setS(0);
      let best = -1;
      let bd = 14 / v.sx;
      pts.forEach((q, i) => {
        const d = Math.hypot(q[0] - x, q[1] - y);
        if (d < bd) {
          bd = d;
          best = i;
        }
      });
      if (best >= 0 && e.shiftKey) setPts(pts.filter((_, i) => i !== best));
      else if (best >= 0) {
        drag.current = best;
        c.setPointerCapture(e.pointerId);
      } else setPts([...pts, [Number(x.toFixed(3)), Number(y.toFixed(3))]]);
    } else if (type === "move" && drag.current !== null) {
      const i = drag.current;
      setPts(pts.map((q, j) => (j === i ? [Number(x.toFixed(3)), Number(y.toFixed(3))] : q)));
    } else if (type === "up") drag.current = null;
  };

  const regen = (np: Params) => {
    setP(np);
    setPts(generate(np));
    setS(centering ? 2 : 0);
  };

  const curve = useMemo(() => {
    if (!res) return { xs: [], ys: [] };
    const xs = Array.from({ length: 181 }, (_, i) => i);
    return { xs, ys: xs.map((deg) => projectedVariance(res.covariance, [Math.cos((deg * Math.PI) / 180), Math.sin((deg * Math.PI) / 180)])) };
  }, [res]);

  const cov = res?.covariance;
  const right = res && cov && (
    <>
      {centering && <Section title={t({en:"Translate every point",zh:"平移所有样本"})}>
        <p className="text-sm text-ink-dim">{t({en:"Track the first row. Subtracting the training mean shifts the origin and preserves pairwise distances.",zh:"跟踪第一行。减去训练集均值后，原点改变，点间距离保持不变。"})}</p>
        <Readout rows={[
          ["x₁",pts[0].map(v=>fmt(v)).join(", ")],
          ["μ",mu.map(v=>fmt(v)).join(", ")],
          ["x₁ − μ",res.centered[0].map(v=>fmt(v)).join(", ")],
          [t({en:"Centred mean",zh:"中心化后均值"}),[0,1].map(j=>fmt(res.centered.reduce((sum,row)=>sum+row[j],0)/n)).join(", ")]
        ]} />
      </Section>}
      <Section title={t({ en: "Dataset", zh: "数据集" })}>
        <Slider label={t({ en: "Points n", zh: "点数 n" })} value={p.n} min={5} max={200} step={1} onChange={(n2) => regen({ ...p, n: n2 })} />
        <Slider label={t({ en: "Spread", zh: "离散程度" })} value={p.spread} min={0.3} max={3} step={0.05} onChange={(spread) => regen({ ...p, spread })} />
        <Slider label={t({ en: "Minor/major ratio", zh: "短轴/长轴比" })} value={p.ratio} min={0} max={1} step={0.01} onChange={(ratio) => regen({ ...p, ratio })} />
        <Slider label={t({ en: "True orientation (°)", zh: "真实方向（°）" })} value={p.angle} min={0} max={180} step={1} onChange={(angle) => regen({ ...p, angle })} />
      </Section>
      <Section title={t({ en: "Steps", zh: "步骤" })}>
        <Slider label={t({ en: "PCA step", zh: "PCA 步骤" })} value={s} min={0} max={6} step={0.01} onChange={setS} />
        <p className="text-[12.5px] text-ink">{t(STAGES[Math.min(6, Math.floor(s + 1e-6))])}</p>
      </Section>
      <Section title={t({ en: "Results", zh: "结果" })}>
        <Tex display math={`\\mu = \\begin{bmatrix}${fmt(mu[0])}\\\\${fmt(mu[1])}\\end{bmatrix},\\ \\Sigma = \\begin{bmatrix}${fmt(cov[0][0])} & ${fmt(cov[0][1])}\\\\ ${fmt(cov[1][0])} & ${fmt(cov[1][1])}\\end{bmatrix}`.replace(/−/g, "-")} />
        <Readout
          rows={[
            ["n, d", `${n}, 2`],
            ["λ₁, λ₂", `${fmt(res.eigenvalues[0])}, ${fmt(res.eigenvalues[1])}`],
            ["u₁", `(${fmt(u1[0])}, ${fmt(u1[1])})`],
            ["u₂", `(${fmt(u2[0])}, ${fmt(u2[1])})`],
            [t({ en: "explained variance", zh: "方差解释比例" }), `${(res.explainedVarianceRatio[0] * 100).toFixed(1)}%, ${(res.explainedVarianceRatio[1] * 100).toFixed(1)}%`],
            [t({ en: "residual var. (k=1)", zh: "残差方差 (k=1)" }), fmt(res.eigenvalues[1])],
            [t({ en: "mean sq. recon. error", zh: "平均平方重构误差" }), fmt((res.eigenvalues[1] * (n - 1)) / n)],
          ]}
        />
      </Section>
      <Section title={t({ en: "Candidate direction (dashed blue)", zh: "候选方向（蓝色虚线）" })}>
        <Slider label="θ (°)" value={p.candidate} min={0} max={180} step={0.5} onChange={(candidate) => setP({ ...p, candidate })} />
        <Readout
          rows={[
            [t({ en: "captured uᵀΣu", zh: "保留方差 uᵀΣu" }), fmt(candVar)],
            [t({ en: "optimal λ₁", zh: "最优 λ₁" }), fmt(res.eigenvalues[0])],
            [t({ en: "residual (total − captured)", zh: "残差（总量 − 保留）" }), fmt(totalVar - candVar)],
            [t({ en: "share of total", zh: "占总方差" }), `${((candVar / totalVar) * 100).toFixed(1)}%`],
          ]}
        />
        <Note>{t({ en: "captured + residual = tr Σ for every direction, so maximising one minimises the other.", zh: "对任意方向：保留 + 残差 = tr Σ，因此最大化一个等价于最小化另一个。" })}</Note>
      </Section>
    </>
  );

  return (
    <Workspace
      meta={meta}
      target={centering ? "pca:centered-data" : "pca"}
      centerRef={centerRef}
      center={
        <canvas
          ref={ref}
          className="h-full w-full touch-none"
          onPointerDown={(e) => onPointer(e, "down")}
          onPointerMove={(e) => onPointer(e, "move")}
          onPointerUp={(e) => onPointer(e, "up")}
          role="img"
          aria-label="Scatter plot with PCA steps: mean, centring, covariance ellipse, principal directions, projection and reconstruction"
        />
      }
      right={right ?? <p className="p-4 text-ink-dim">Add at least two points.</p>}
      controls={
        <ExperimentControls
          experimentId="pca"
          title={t(meta.title)}
          playback={{
            ...pb,
            restart: () => {
              setS(0);
              pb.setPlaying(true);
            },
            stepForward: () => setS((x) => Math.min(6, Math.floor(x + 1e-6) + 1)),
            stepBack: () => setS((x) => Math.max(0, Math.ceil(x - 1e-6) - 1)),
            canBack: s > 0,
            clock: t(STAGES[Math.min(6, Math.floor(s + 1e-6))]),
          }}
          onReset={() => regen(DEFAULT)}
          onRandomize={() => regen({ ...p, seed: randomSeed() })}
          seed={[p.seed, (seed) => regen({ ...p, seed })]}
          toggles={{ grid: [showGrid, setShowGrid], equations: [showEq, setShowEq], trails: [showTrails, setShowTrails] }}
          fullscreenRef={centerRef}
          canvasRef={ref}
          getState={() => ({ ...p, ...(centering ? {mode:"centered-data"} : {}), step:s,points: pts, result: res && { mean: res.mean, covariance: res.covariance, eigenvalues: res.eigenvalues, components: res.components, explainedVarianceRatio: res.explainedVarianceRatio } })}
        />
      }
      below={
        <div className="grid gap-6 lg:grid-cols-2">
          <div>
            <h3 className="mb-1 text-[13px] text-ink">{t({ en: "Captured variance uᵀΣu versus direction θ", zh: "保留方差 uᵀΣu 随方向 θ 的变化" })}</h3>
            <LineChart ariaLabel="Projected variance as a function of angle" series={[{ label: "uᵀΣu", values: curve.ys, xs: curve.xs, color: "c2" }]} marker={p.candidate} xLabel="θ°" />
            <p className="mt-1 text-[12px] text-ink-dim">{t({ en: "Maximum λ₁ at u₁, minimum λ₂ at u₂ — the curve is λ₁cos²(θ−θ₁) + λ₂sin²(θ−θ₁).", zh: "最大值 λ₁ 在 u₁ 处，最小值 λ₂ 在 u₂ 处——曲线为 λ₁cos²(θ−θ₁) + λ₂sin²(θ−θ₁)。" })}</p>
          </div>
          <PCA3D />
        </div>
      }
      learning={pcaContent}
    />
  );
}

/** 3D → 2D: a slowly rotating 3D cloud with its best-fit PCA plane, plus the 2D scores. */
function PCA3D() {
  const t = useT();
  const reduced = useReducedMotion();
  const [seed, setSeed] = useState(3);
  const angle = useRef(0.6);
  const data = useMemo(() => {
    const rng = createRng(seed);
    const X = Array.from({ length: 160 }, () => {
      const a = rng.normal(0, 1.6);
      const b = rng.normal(0, 0.8);
      const c = rng.normal(0, 0.18);
      return [a * 0.8 + b * 0.3 + c * 0.2, a * 0.2 - b * 0.9 + c * 0.3, a * 0.55 + b * 0.25 - c * 0.93];
    });
    return { X, res: pca(X) };
  }, [seed]);
  const { ref, redraw } = useCanvas((ctx, { w, h }) => {
    const pal = readPalette();
    const a = angle.current;
    const proj = (q: number[]): [number, number] => {
      const x = q[0] * Math.cos(a) - q[2] * Math.sin(a);
      const z = q[0] * Math.sin(a) + q[2] * Math.cos(a);
      const y = q[1] * Math.cos(0.45) - z * Math.sin(0.45);
      return [w / 4 + x * (w / 16), h / 2 - y * (h / 9)];
    };
    const { res, X } = data;
    const mu = res.mean;
    const c1 = res.components.map((r) => r[0]);
    const c2 = res.components.map((r) => r[1]);
    // PCA plane patch
    ctx.fillStyle = withAlpha(pal.gold.startsWith("#") ? pal.gold : "#d6b77a", 0.1);
    ctx.strokeStyle = withAlpha(pal.gold.startsWith("#") ? pal.gold : "#d6b77a", 0.5);
    ctx.beginPath();
    [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ].forEach(([s1, s2], i) => {
      const q = mu.map((m, j) => m + 3.5 * s1 * c1[j] + 2 * s2 * c2[j]);
      const P = proj(q);
      if (i === 0) ctx.moveTo(P[0], P[1]);
      else ctx.lineTo(P[0], P[1]);
    });
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    for (const q of X) drawDot(ctx, proj(q), 2, pal.ink);
    // 2D scores on the right
    const ox = (3 * w) / 4;
    ctx.strokeStyle = pal.line;
    ctx.beginPath();
    ctx.moveTo(w / 2 + 10, h / 2);
    ctx.lineTo(w - 10, h / 2);
    ctx.moveTo(ox, 10);
    ctx.lineTo(ox, h - 10);
    ctx.stroke();
    for (const q of X) {
      const d = q.map((v, j) => v - mu[j]);
      const z1 = d.reduce((s, v, j) => s + v * c1[j], 0);
      const z2 = d.reduce((s, v, j) => s + v * c2[j], 0);
      drawDot(ctx, [ox + z1 * (w / 20), h / 2 - z2 * (h / 10)], 2, pal.gold);
    }
    label(ctx, "3D data + PC plane", [8, 14], pal.inkDim, 11);
    label(ctx, "2D scores (z₁, z₂)", [w / 2 + 14, 14], pal.inkDim, 11);
  });
  useAnimationFrame((dt) => {
    angle.current += dt * 0.35;
    redraw();
  }, !reduced);
  const evr = data.res.explainedVarianceRatio;
  return (
    <div>
      <h3 className="mb-1 text-[13px] text-ink">{t({ en: "3D → 2D projection", zh: "3D → 2D 投影" })}</h3>
      <canvas ref={ref} className="block h-[220px] w-full" role="img" aria-label="Rotating 3D point cloud with its principal plane, and the 2D principal component scores" />
      <p className="mt-1 font-mono text-[11.5px] text-ink-dim">
        EVR = {evr.map((e) => (e * 100).toFixed(1) + "%").join(", ")} · {t({ en: "kept by 2 components", zh: "前 2 个成分保留" })}: {((evr[0] + evr[1]) * 100).toFixed(1)}%{" "}
        <button className="ml-2 underline decoration-line-strong underline-offset-4 hover:text-gold" onClick={() => setSeed(randomSeed())}>
          {t({ en: "new sample", zh: "新样本" })}
        </button>
      </p>
    </div>
  );
}
