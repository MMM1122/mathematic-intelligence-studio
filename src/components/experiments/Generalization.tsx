"use client";
import { useMemo, useRef, useState } from "react";
import { useT } from "@/i18n";
import { getExperiment } from "@/data/experiment-registry";
import { generalizationContent } from "@/data/learning/generalization";
import { Workspace } from "@/components/studio/Workspace";
import { ExperimentControls, loadSavedParams } from "@/components/studio/ExperimentControls";
import { Note, Readout, Section, Segmented, Slider } from "@/components/controls";
import { LineChart } from "@/components/visualizations/LineChart";
import { useCanvas } from "@/components/visualizations/useCanvas";
import { drawGrid, label, makeView, polyline, readPalette } from "@/lib/renderers/canvas";
import { covariateShift, cvPolynomial, kFolds, leakageDemo } from "@/lib/ml/generalization";
import { fitPolynomial, predictPoly, sampleDataset, TRUE_FUNCTIONS } from "@/lib/ml/regression";
import { createRng, randomSeed } from "@/lib/math/random";
import { fmt, linspace } from "@/lib/math/numeric";

const meta = getExperiment("generalization")!;
const DOM: [number, number] = [-3, 3];
const DEGREES = Array.from({ length: 13 }, (_, i) => i + 1);
const SHIFTS = linspace(0, 3, 13);

interface Params {
  tab: "cv" | "leakage" | "shift";
  n: number;
  noise: number;
  k: number;
  degree: number;
  fold: number;
  p: number;
  m: number;
  shift: number;
  seed: number;
}
const DEFAULT: Params = { tab: "cv", n: 30, noise: 0.4, k: 5, degree: 4, fold: 0, p: 300, m: 8, shift: 1, seed: 7 };

export default function Generalization() {
  const t = useT();
  const [p, setP] = useState<Params>(() => ({ ...DEFAULT, ...loadSavedParams<Params>("generalization") }));
  const [showGrid, setShowGrid] = useState(true);
  const [showEq, setShowEq] = useState(true);
  const centerRef = useRef<HTMLDivElement>(null);
  const set = (q: Partial<Params>) => setP((o) => ({ ...o, ...q }));
  const f = TRUE_FUNCTIONS.sine.f;

  const cv = useMemo(() => {
    const rng = createRng(p.seed);
    const pts = sampleDataset(rng, p.n, p.noise, f, DOM);
    const fresh = sampleDataset(rng, 1000, p.noise, f, DOM);
    const fold = kFolds(p.n, p.k, createRng(p.seed + 1));
    return { pts, fold, rows: cvPolynomial(pts, DEGREES, fold, p.k, fresh, DOM) };
  }, [p.seed, p.n, p.noise, p.k, f]);
  const row = cv.rows[p.degree - 1];
  const bestCv = cv.rows.reduce((a, b) => (b.cvMse < a.cvMse ? b : a));
  const bestFresh = cv.rows.reduce((a, b) => (b.freshMse < a.freshMse ? b : a));
  const foldSel = Math.min(p.fold, p.k - 1);
  const foldModel = useMemo(() => fitPolynomial(cv.pts.filter((_, i) => cv.fold[i] !== foldSel), p.degree, DOM), [cv, foldSel, p.degree]);

  const leak = useMemo(() => {
    if (p.tab !== "leakage") return null;
    const R = 12;
    const acc = { leakyCv: 0, honestCv: 0, freshTest: 0, baseline: 0 };
    const runs = Array.from({ length: R }, (_, r) => leakageDemo(createRng(p.seed * 100 + r), 50, p.p, p.m, p.k));
    runs.forEach((r) => (Object.keys(acc) as (keyof typeof acc)[]).forEach((key) => (acc[key] += r[key] / R)));
    return { mean: acc, runs };
  }, [p.tab, p.seed, p.p, p.m, p.k]);

  const shift = useMemo(() => (p.tab === "shift" ? covariateShift(createRng(p.seed), f, p.degree, p.noise, SHIFTS) : null), [p.tab, p.seed, p.degree, p.noise, f]);
  const shiftRow = shift ? shift.rows.reduce((a, b) => (Math.abs(b.shift - p.shift) < Math.abs(a.shift - p.shift) ? b : a)) : null;

  const { ref } = useCanvas((ctx, { w, h }) => {
    const pal = readPalette();
    if (p.tab === "leakage" && leak) {
      const bars = [
        { k: t({ en: "CV, selection on all data (leaky)", zh: "CV，在全部数据上选特征（泄漏）" }), v: leak.mean.leakyCv, c: pal.danger },
        { k: t({ en: "CV, selection inside each fold", zh: "CV，在每折内部选特征" }), v: leak.mean.honestCv, c: pal.sage },
        { k: t({ en: "Fresh test data (1000 rows)", zh: "新测试数据（1000 行）" }), v: leak.mean.freshTest, c: pal.c2 },
        { k: t({ en: "Predict the mean (best possible)", zh: "预测均值（最优）" }), v: leak.mean.baseline, c: pal.gold },
      ];
      const max = Math.max(...bars.map((b) => b.v)) * 1.15;
      const top = 70;
      const bh = (h - top - 30) / bars.length;
      bars.forEach((b, i) => {
        const y = top + i * bh;
        const len = ((w - 280) * b.v) / max;
        ctx.fillStyle = b.c;
        ctx.fillRect(260, y + bh * 0.2, len, bh * 0.55);
        ctx.fillStyle = pal.ink;
        ctx.font = "13px var(--font-inter)";
        ctx.fillText(b.k, 14, y + bh * 0.52);
        ctx.font = "12px var(--font-jetbrains)";
        ctx.fillText(fmt(b.v, 4), 268 + len, y + bh * 0.52);
      });
      if (showEq) {
        label(ctx, `y is pure noise. n = 50 rows, p = ${p.p} noise features, keep m = ${p.m}, ${p.k}-fold CV, OLS. Means over 12 seeds.`, [14, 22], pal.ink, 13);
        label(ctx, "Any estimate clearly below the gold bar is impossible on new data.", [14, 42], pal.inkDim, 12);
      }
      return;
    }
    const v = makeView([-3.3, 3.3, -2.4, 2.4], w, h, false);
    if (showGrid) drawGrid(ctx, v, pal, { labels: true, axes: true });
    const xs = linspace(-3.3, 3.3, 300);
    polyline(ctx, xs.map((x) => v.toPx(x, f(x))), pal.inkDim, 1.2, [4, 4]);
    if (p.tab === "cv") {
      polyline(
        ctx,
        xs.map((x) => v.toPx(x, Math.max(-5, Math.min(5, predictPoly(foldModel, x))))),
        pal.gold,
        2,
      );
      cv.pts.forEach((q, i) => {
        const [px, py] = v.toPx(q.x, q.y);
        ctx.beginPath();
        ctx.arc(px, py, 5, 0, Math.PI * 2);
        if (cv.fold[i] === foldSel) {
          ctx.strokeStyle = pal.c3;
          ctx.lineWidth = 2;
          ctx.stroke();
        } else {
          ctx.fillStyle = pal.c2;
          ctx.fill();
        }
      });
      if (showEq) {
        label(ctx, `degree ${p.degree} fitted without fold ${foldSel + 1} (hollow rose points = held-out fold)`, [14, 22], pal.ink, 13);
        label(ctx, `held-out MSE on this fold = ${fmt(row.foldMse[foldSel], 4)}   ·   dashed = true f(x) = sin(1.5x)`, [14, 42], pal.inkDim, 12);
      }
    } else if (shift) {
      const [x0] = v.toPx(-1.5, 0);
      const [x1] = v.toPx(1.5, 0);
      const [s0] = v.toPx(-1.5 + p.shift, 0);
      const [s1] = v.toPx(1.5 + p.shift, 0);
      ctx.fillStyle = "rgba(143,184,201,0.10)";
      ctx.fillRect(x0, 0, x1 - x0, h);
      ctx.fillStyle = "rgba(214,183,122,0.10)";
      ctx.fillRect(s0, 0, s1 - s0, h);
      polyline(ctx, xs.map((x) => v.toPx(x, Math.max(-5, Math.min(5, predictPoly(shift.model, x))))), pal.gold, 2);
      shift.train.forEach((q) => {
        const [px, py] = v.toPx(q.x, q.y);
        ctx.beginPath();
        ctx.arc(px, py, 4, 0, Math.PI * 2);
        ctx.fillStyle = pal.c2;
        ctx.fill();
      });
      if (showEq) {
        label(ctx, `degree ${p.degree} fit on x ∈ [−1.5, 1.5] (blue band); test inputs x ∈ [${fmt(-1.5 + p.shift, 2)}, ${fmt(1.5 + p.shift, 2)}] (gold band)`, [14, 22], pal.ink, 13);
        label(ctx, `same y | x in both bands; only the input distribution moved`, [14, 42], pal.inkDim, 12);
      }
    }
  });

  return (
    <Workspace
      meta={meta}
      centerRef={centerRef}
      center={<canvas ref={ref} className="h-full w-full" role="img" aria-label="Generalization experiment view" />}
      right={
        <>
          <Section title={t({ en: "Experiment", zh: "实验" })}>
            <Segmented ariaLabel="Experiment" value={p.tab} options={[{ value: "cv", label: t({ en: "k-fold CV", zh: "k 折 CV" }) }, { value: "leakage", label: t({ en: "Leakage", zh: "数据泄漏" }) }, { value: "shift", label: t({ en: "Shift", zh: "分布偏移" }) }]} onChange={(tab) => set({ tab })} />
          </Section>
          {p.tab === "cv" && (
            <Section title={t({ en: "Cross-validation", zh: "交叉验证" })}>
              <Slider label={t({ en: "Training points n", zh: "训练点 n" })} value={p.n} min={10} max={120} step={1} onChange={(n) => set({ n })} />
              <Slider label={t({ en: "Noise σ", zh: "噪声 σ" })} value={p.noise} min={0} max={1.5} step={0.05} onChange={(noise) => set({ noise })} />
              <Slider label="k" value={p.k} min={2} max={10} step={1} onChange={(k) => set({ k, fold: 0 })} />
              <Slider label={t({ en: "Polynomial degree", zh: "多项式阶数" })} value={p.degree} min={1} max={13} step={1} onChange={(degree) => set({ degree })} />
              <Slider label={t({ en: "Show fold", zh: "显示第几折" })} value={foldSel + 1} min={1} max={p.k} step={1} onChange={(v) => set({ fold: v - 1 })} />
              <Readout
                rows={[
                  [t({ en: "training MSE", zh: "训练 MSE" }), fmt(row.trainMse, 4)],
                  [t({ en: "CV MSE ± s.e.", zh: "CV MSE ± 标准误" }), `${fmt(row.cvMse, 4)} ± ${fmt(row.cvSe, 3)}`],
                  [t({ en: "fresh-data MSE", zh: "新数据 MSE" }), fmt(row.freshMse, 4)],
                  [t({ en: "degree chosen by CV", zh: "CV 选出的阶数" }), bestCv.degree],
                  [t({ en: "best degree on fresh data", zh: "新数据上最优阶数" }), bestFresh.degree],
                ]}
              />
              <Note>{t({ en: "Fresh-data MSE uses 1000 extra samples from the same distribution. In practice you would not have them; it is shown to check the CV estimate.", zh: "新数据 MSE 使用同分布的额外 1000 个样本。实际中你没有这些数据；这里用来检验 CV 估计。" })}</Note>
            </Section>
          )}
          {p.tab === "leakage" && leak && (
            <Section title={t({ en: "Feature-selection leakage", zh: "特征选择泄漏" })}>
              <Slider label={t({ en: "Noise features p", zh: "噪声特征 p" })} value={p.p} min={10} max={500} step={10} onChange={(v) => set({ p: v })} />
              <Slider label={t({ en: "Features kept m", zh: "保留特征 m" })} value={p.m} min={1} max={20} step={1} onChange={(m) => set({ m })} />
              <Slider label="k" value={p.k} min={2} max={10} step={1} onChange={(k) => set({ k })} />
              <Readout
                rows={[
                  [t({ en: "leaky CV MSE", zh: "泄漏 CV MSE" }), fmt(leak.mean.leakyCv, 4)],
                  [t({ en: "honest CV MSE", zh: "诚实 CV MSE" }), fmt(leak.mean.honestCv, 4)],
                  [t({ en: "fresh test MSE", zh: "新测试 MSE" }), fmt(leak.mean.freshTest, 4)],
                  [t({ en: "seeds where leaky < honest", zh: "泄漏 < 诚实 的种子数" }), `${leak.runs.filter((r) => r.leakyCv < r.honestCv).length} / ${leak.runs.length}`],
                ]}
              />
            </Section>
          )}
          {p.tab === "shift" && shift && shiftRow && (
            <Section title={t({ en: "Covariate shift", zh: "协变量偏移" })}>
              <Slider label={t({ en: "Test window shift s", zh: "测试窗口偏移 s" })} value={p.shift} min={0} max={3} step={0.25} onChange={(s) => set({ shift: s })} />
              <Slider label={t({ en: "Polynomial degree", zh: "多项式阶数" })} value={p.degree} min={1} max={13} step={1} onChange={(degree) => set({ degree })} />
              <Slider label={t({ en: "Noise σ", zh: "噪声 σ" })} value={p.noise} min={0} max={1.5} step={0.05} onChange={(noise) => set({ noise })} />
              <Readout
                rows={[
                  [t({ en: "in-distribution MSE", zh: "同分布 MSE" }), fmt(shiftRow.inDistMse, 4)],
                  [t({ en: "shifted MSE", zh: "偏移后 MSE" }), fmt(shiftRow.shiftedMse, 4)],
                ]}
              />
              <Note>{t({ en: "Cross-validation on the training band would report something close to the in-distribution number, however far the test window moves.", zh: "无论测试窗口移多远，在训练区间上做交叉验证都会给出接近同分布误差的结果。" })}</Note>
            </Section>
          )}
        </>
      }
      controls={
        <ExperimentControls
          experimentId="generalization"
          title={t(meta.title)}
          onReset={() => setP(DEFAULT)}
          onRandomize={() => set({ seed: randomSeed() })}
          seed={[p.seed, (seed) => set({ seed })]}
          toggles={{ grid: [showGrid, setShowGrid], equations: [showEq, setShowEq] }}
          fullscreenRef={centerRef}
          canvasRef={ref}
          getState={() => ({ ...p, cv: p.tab === "cv" ? cv.rows.map(({ foldMse: _f, ...r }) => r) : undefined, leakage: leak?.mean, shift: shift?.rows })}
        />
      }
      below={
        <div className="px-4 py-5">
          {p.tab === "cv" && (
            <>
              <h3 className="mb-2 font-mono text-[11px] uppercase tracking-[0.12em] text-muted">{t({ en: "Error vs polynomial degree", zh: "误差与多项式阶数" })}</h3>
              <LineChart
                ariaLabel="Training, cross-validation and fresh-data error by degree"
                logY
                xLabel="degree"
                marker={p.degree}
                series={[
                  { label: "train", xs: DEGREES, values: cv.rows.map((r) => r.trainMse), color: "c2", points: true },
                  { label: `${p.k}-fold CV`, xs: DEGREES, values: cv.rows.map((r) => r.cvMse), color: "gold", points: true },
                  { label: "fresh data", xs: DEGREES, values: cv.rows.map((r) => r.freshMse), color: "sage", dash: [4, 3] },
                ]}
                height={200}
              />
            </>
          )}
          {p.tab === "shift" && shift && (
            <>
              <h3 className="mb-2 font-mono text-[11px] uppercase tracking-[0.12em] text-muted">{t({ en: "Test error vs shift of the test window", zh: "测试误差与测试窗口偏移" })}</h3>
              <LineChart ariaLabel="Test error as a function of shift" logY xLabel="shift s" marker={p.shift} series={[{ label: "shifted test MSE", xs: SHIFTS, values: shift.rows.map((r) => r.shiftedMse), color: "gold", points: true }, { label: "in-distribution MSE", xs: SHIFTS, values: shift.rows.map((r) => r.inDistMse), color: "c2", dash: [4, 3] }]} height={200} />
            </>
          )}
          {p.tab === "leakage" && leak && (
            <>
              <h3 className="mb-2 font-mono text-[11px] uppercase tracking-[0.12em] text-muted">{t({ en: "Per-seed estimates", zh: "各种子的估计" })}</h3>
              <LineChart ariaLabel="Leaky and honest CV estimates per seed" xLabel="seed #" series={[{ label: "leaky CV", values: leak.runs.map((r) => r.leakyCv), color: "danger", points: true }, { label: "honest CV", values: leak.runs.map((r) => r.honestCv), color: "sage", points: true }, { label: "predict mean", values: leak.runs.map((r) => r.baseline), color: "gold", dash: [4, 3] }]} height={200} />
            </>
          )}
        </div>
      }
      learning={generalizationContent}
    />
  );
}
