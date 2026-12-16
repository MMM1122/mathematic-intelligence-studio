"use client";
import { useMemo, useRef, useState } from "react";
import { useT } from "@/i18n";
import { getExperiment } from "@/data/experiment-registry";
import { regularizationContent } from "@/data/learning/regularization";
import { Workspace } from "@/components/studio/Workspace";
import { ExperimentControls, loadSavedParams, useSpaceToPlay } from "@/components/studio/ExperimentControls";
import { Note, Readout, Section, Segmented, Slider } from "@/components/controls";
import { Tex } from "@/components/learning/Tex";
import { LineChart, type Series } from "@/components/visualizations/LineChart";
import { useCanvas, usePlayback } from "@/components/visualizations/useCanvas";
import { fitLasso, fitOLS, fitRidge, lassoLambdaMax, makeLossFunction, makeRegressionData, mseLinear, regularizationPath } from "@/lib/ml/regularization";
import { norm1, norm2 } from "@/lib/linear-algebra/matrix";
import { createRng, randomSeed } from "@/lib/math/random";
import { dot as drawDot, drawGrid, label, makeView, polyline, readPalette } from "@/lib/renderers/canvas";
import { renderField, type FieldImage } from "@/lib/renderers/landscape";
import { fmt, logspace } from "@/lib/math/numeric";
import type { Palette } from "@/lib/renderers/canvas";

const meta = getExperiment("regularization")!;

interface Params {
  seed: number;
  logLambda: number;
  penalty: "ridge" | "lasso" | "both";
  correlation: number;
  noise: number;
  nTrain: number;
}

const DEFAULT: Params = { seed: 5, logLambda: 1.2, penalty: "both", correlation: 0.5, noise: 1, nTrain: 30 };
const TRUE_2D = [1.5, 0.4];
const TRUE_8D = [2.5, -1.5, 0, 0, 1.2, 0, 0.6, 0];
const LAMBDAS = logspace(-2, 3.2, 80);

export default function RegularizationLab() {
  const t = useT();
  const [p, setP] = useState<Params>(() => ({ ...DEFAULT, ...loadSavedParams<Params>("regularization") }));
  const [showGrid, setShowGrid] = useState(true);
  const [showEq, setShowEq] = useState(true);
  const [showTrails, setShowTrails] = useState(true);
  const centerRef = useRef<HTMLDivElement>(null);
  const cache = useRef<FieldImage | null>(null);
  const lambda = Math.pow(10, p.logLambda);

  const d2 = useMemo(() => makeRegressionData(createRng(p.seed), { nTrain: p.nTrain, nTest: 300, noise: p.noise, correlation: p.correlation, trueW: TRUE_2D }), [p.seed, p.nTrain, p.noise, p.correlation]);
  const d8 = useMemo(() => makeRegressionData(createRng(p.seed + 100), { nTrain: p.nTrain, nTest: 300, noise: p.noise, correlation: p.correlation, trueW: TRUE_8D }), [p.seed, p.nTrain, p.noise, p.correlation]);
  const ols = useMemo(() => fitOLS(d2.Xtrain, d2.ytrain), [d2]);
  const ridge = useMemo(() => fitRidge(d2.Xtrain, d2.ytrain, lambda), [d2, lambda]);
  const lasso = useMemo(() => fitLasso(d2.Xtrain, d2.ytrain, lambda), [d2, lambda]);
  const loss = useMemo(() => makeLossFunction(d2.Xtrain, d2.ytrain), [d2]);
  const paths2 = useMemo(() => ({ ridge: regularizationPath("ridge", d2, LAMBDAS), lasso: regularizationPath("lasso", d2, LAMBDAS) }), [d2]);
  const paths8 = useMemo(() => ({ ridge: regularizationPath("ridge", d8, LAMBDAS), lasso: regularizationPath("lasso", d8, LAMBDAS) }), [d8]);
  const lmax2 = lassoLambdaMax(d2.Xtrain, d2.ytrain);
  const tRidge = norm2(ridge.w);
  const tLasso = norm1(lasso.w);

  const pb = usePlayback(() => {
    let end = false;
    setP((q) => {
      const nl = q.logLambda + 0.04;
      if (nl > 3.2) {
        end = true;
        return q;
      }
      return { ...q, logLambda: Number(nl.toFixed(3)) };
    });
    return !end;
  }, 20);
  useSpaceToPlay(pb.toggle);

  const span = Math.max(2.2, Math.abs(ols.w[0]) + 0.8, Math.abs(ols.w[1]) + 0.8);
  const dom: [number, number, number, number] = [-span, span, -span, span];

  const { ref } = useCanvas((ctx, { w, h }) => {
    const pal = readPalette();
    const v = makeView(dom, w, h, true);
    ctx.drawImage(renderField((a, b) => loss([a, b]), v, pal, `${p.seed}-${p.nTrain}-${p.noise}-${p.correlation}-${w}-${h}-${pal.bg}`, cache, 16), 0, 0);
    if (showGrid) drawGrid(ctx, v, pal, { labels: true });
    const O = v.toPx(0, 0);
    const showR = p.penalty !== "lasso";
    const showL = p.penalty !== "ridge";
    if (showR) {
      ctx.strokeStyle = pal.c2;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(O[0], O[1], tRidge * v.sx, 0, Math.PI * 2);
      ctx.stroke();
      if (showTrails) polyline(ctx, paths2.ridge.map((q) => v.toPx(q.w[0], q.w[1])), pal.c2, 1.2, [3, 3]);
    }
    if (showL) {
      ctx.strokeStyle = pal.c3;
      ctx.lineWidth = 2;
      ctx.beginPath();
      const r = tLasso;
      [
        [r, 0],
        [0, r],
        [-r, 0],
        [0, -r],
        [r, 0],
      ].forEach(([a, b], i) => {
        const q = v.toPx(a, b);
        if (i === 0) ctx.moveTo(q[0], q[1]);
        else ctx.lineTo(q[0], q[1]);
      });
      ctx.stroke();
      if (showTrails) polyline(ctx, paths2.lasso.map((q) => v.toPx(q.w[0], q.w[1])), pal.c3, 1.2, [3, 3]);
    }
    // OLS
    const Pols = v.toPx(ols.w[0], ols.w[1]);
    ctx.strokeStyle = pal.ink;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(Pols[0] - 6, Pols[1] - 6);
    ctx.lineTo(Pols[0] + 6, Pols[1] + 6);
    ctx.moveTo(Pols[0] + 6, Pols[1] - 6);
    ctx.lineTo(Pols[0] - 6, Pols[1] + 6);
    ctx.stroke();
    label(ctx, "OLS", [Pols[0] + 8, Pols[1] - 8], pal.ink, 12);
    if (showR) {
      const P = v.toPx(ridge.w[0], ridge.w[1]);
      drawDot(ctx, P, 5.5, pal.c2, pal.bg);
      if (showEq) label(ctx, "ridge", [P[0] + 8, P[1] + 14], pal.c2, 12);
    }
    if (showL) {
      const P = v.toPx(lasso.w[0], lasso.w[1]);
      drawDot(ctx, P, 5.5, pal.c3, pal.bg);
      if (showEq) label(ctx, "lasso", [P[0] + 8, P[1] - 8], pal.c3, 12);
    }
    if (showEq) {
      label(ctx, `λ = ${fmt(lambda, 3)}`, [14, 22], pal.ink, 13);
      if (showR) label(ctx, `ridge: t = ‖w‖₂ = ${fmt(tRidge, 3)}`, [14, 40], pal.c2, 11);
      if (showL) label(ctx, `lasso: t = ‖w‖₁ = ${fmt(tLasso, 3)}`, [14, 56], pal.c3, 11);
      label(ctx, "w₁ →", [w - 36, v.toPx(0, 0)[1] - 6], pal.muted, 11);
      label(ctx, "w₂ ↑", [v.toPx(0, 0)[0] + 6, 14], pal.muted, 11);
    }
  });

  const pathSeries = (kind: "ridge" | "lasso"): Series[] =>
    TRUE_8D.map((_, j) => ({ label: `w${j + 1}${TRUE_8D[j] === 0 ? "*" : ""}`, values: paths8[kind].map((q) => q.w[j]), xs: LAMBDAS, color: (["c1", "c2", "c3", "c4", "c5", "ink", "sage", "muted"] as (keyof Palette)[])[j], dash: TRUE_8D[j] === 0 ? [3, 3] : undefined }));

  const right = (
    <>
      <Section title={t({ en: "Regularization", zh: "正则化" })}>
        <Slider label="\log_{10}\lambda" tex value={p.logLambda} min={-2} max={3.2} step={0.01} onChange={(logLambda) => setP({ ...p, logLambda })} />
        <Readout rows={[["λ", fmt(lambda, 4)], [t({ en: "lasso λmax (2D)", zh: "lasso λmax（二维）" }), fmt(lmax2, 4)]]} />
        <Segmented
          ariaLabel="Penalty"
          value={p.penalty}
          onChange={(penalty) => setP({ ...p, penalty })}
          options={[
            { value: "ridge", label: "L2 ridge" },
            { value: "lasso", label: "L1 lasso" },
            { value: "both", label: t({ en: "both", zh: "两者" }) },
          ]}
        />
      </Section>
      <Section title={t({ en: "Data", zh: "数据" })}>
        <Slider label={t({ en: "Feature correlation ρ", zh: "特征相关性 ρ" })} value={p.correlation} min={0} max={0.98} step={0.01} onChange={(correlation) => setP({ ...p, correlation })} />
        <Slider label={t({ en: "Noise σ", zh: "噪声 σ" })} value={p.noise} min={0} max={4} step={0.05} onChange={(noise) => setP({ ...p, noise })} />
        <Slider label={t({ en: "Training size n", zh: "训练样本 n" })} value={p.nTrain} min={5} max={200} step={1} onChange={(nTrain) => setP({ ...p, nTrain })} />
        <p className="text-[11.5px] text-muted">{t({ en: "Geometry panel: 2 features, true w = (1.5, 0.4). Paths below: 8 features, true w = (2.5, −1.5, 0, 0, 1.2, 0, 0.6, 0).", zh: "几何面板：2 个特征，真实 w = (1.5, 0.4)。下方路径：8 个特征，真实 w = (2.5, −1.5, 0, 0, 1.2, 0, 0.6, 0)。" })}</p>
      </Section>
      <Section title={t({ en: "Solutions (2D)", zh: "解（二维）" })}>
        <Readout
          rows={[
            ["w_OLS", `(${fmt(ols.w[0])}, ${fmt(ols.w[1])})`],
            ["w_ridge", `(${fmt(ridge.w[0])}, ${fmt(ridge.w[1])})`],
            ["w_lasso", `(${fmt(lasso.w[0])}, ${fmt(lasso.w[1])})`],
            [t({ en: "ridge radius t = ‖w‖₂", zh: "ridge 半径 t = ‖w‖₂" }), fmt(tRidge, 4)],
            [t({ en: "lasso radius t = ‖w‖₁", zh: "lasso 半径 t = ‖w‖₁" }), fmt(tLasso, 4)],
            [t({ en: "lasso zeros", zh: "lasso 零系数" }), lasso.w.filter((x) => x === 0).length],
            [t({ en: "train MSE OLS/R/L", zh: "训练 MSE OLS/R/L" }), `${fmt(mseLinear(ols, d2.Xtrain, d2.ytrain), 3)} / ${fmt(mseLinear(ridge, d2.Xtrain, d2.ytrain), 3)} / ${fmt(mseLinear(lasso, d2.Xtrain, d2.ytrain), 3)}`],
            [t({ en: "test MSE OLS/R/L", zh: "测试 MSE OLS/R/L" }), `${fmt(mseLinear(ols, d2.Xtest, d2.ytest), 3)} / ${fmt(mseLinear(ridge, d2.Xtest, d2.ytest), 3)} / ${fmt(mseLinear(lasso, d2.Xtest, d2.ytest), 3)}`],
          ]}
        />
        <Note>{t({ en: "The radius t is computed from each solution; it is not the number λ. The same λ gives different radii for ridge and lasso.", zh: "半径 t 从各自的解计算得到，并不是 λ 的数值。同一 λ 对 ridge 与 lasso 给出不同半径。" })}</Note>
        <Tex display math={"\\begin{aligned}&\\min_w \\tfrac12\\|y-Xw\\|^2 + \\lambda\\,\\Omega(w)\\\\ \\Longleftrightarrow\\ &\\min_{\\Omega(w)\\le t(\\lambda)} \\tfrac12\\|y-Xw\\|^2\\end{aligned}"} />
      </Section>
    </>
  );

  const idx = LAMBDAS.findIndex((l) => l >= lambda);
  const below = (
    <div className="space-y-6">
      <div className="grid gap-6 lg:grid-cols-2">
        <div>
          <h3 className="mb-1 text-[13px] text-ink">{t({ en: "Ridge coefficient trajectories (8 features)", zh: "Ridge 系数轨迹（8 个特征）" })}</h3>
          <LineChart ariaLabel="Ridge coefficients versus lambda" series={pathSeries("ridge")} logX marker={lambda} xLabel="λ" height={220} />
        </div>
        <div>
          <h3 className="mb-1 text-[13px] text-ink">{t({ en: "Lasso coefficient trajectories (8 features)", zh: "Lasso 系数轨迹（8 个特征）" })}</h3>
          <LineChart ariaLabel="Lasso coefficients versus lambda" series={pathSeries("lasso")} logX marker={lambda} xLabel="λ" height={220} />
        </div>
      </div>
      <p className="text-[12px] text-ink-dim">{t({ en: "Dashed lines (*) are features whose true coefficient is 0. Lasso paths hit zero exactly and stay there over intervals of λ; ridge paths approach zero smoothly.", zh: "虚线（*）是真实系数为 0 的特征。Lasso 路径在 λ 的区间上恰好为零；ridge 路径平滑地趋近于零。" })}</p>
      <div className="grid gap-6 lg:grid-cols-2">
        <div>
          <h3 className="mb-1 text-[13px] text-ink">{t({ en: "Training vs. test error (8 features)", zh: "训练与测试误差（8 个特征）" })}</h3>
          <LineChart
            ariaLabel="Training and test error versus lambda"
            series={[
              { label: "ridge train", values: paths8.ridge.map((q) => q.trainMse), xs: LAMBDAS, color: "c2", dash: [4, 3] },
              { label: "ridge test", values: paths8.ridge.map((q) => q.testMse), xs: LAMBDAS, color: "c2" },
              { label: "lasso train", values: paths8.lasso.map((q) => q.trainMse), xs: LAMBDAS, color: "c3", dash: [4, 3] },
              { label: "lasso test", values: paths8.lasso.map((q) => q.testMse), xs: LAMBDAS, color: "c3" },
            ]}
            logX
            marker={lambda}
            xLabel="λ"
            height={220}
          />
        </div>
        <div>
          <h3 className="mb-1 text-[13px] text-ink">{t({ en: "Sparsity: number of non-zero coefficients", zh: "稀疏性：非零系数个数" })}</h3>
          <LineChart
            ariaLabel="Number of nonzero coefficients versus lambda"
            series={[
              { label: "ridge", values: paths8.ridge.map((q) => q.nonzero), xs: LAMBDAS, color: "c2" },
              { label: "lasso", values: paths8.lasso.map((q) => q.nonzero), xs: LAMBDAS, color: "c3" },
            ]}
            logX
            marker={lambda}
            xLabel="λ"
            height={220}
          />
          {idx >= 0 && (
            <p className="font-mono text-[11.5px] text-ink-dim">
              λ≈{fmt(LAMBDAS[idx], 3)}: lasso w = ({paths8.lasso[idx].w.map((x) => fmt(x, 2)).join(", ")})
            </p>
          )}
        </div>
      </div>
    </div>
  );

  return (
    <Workspace
      meta={meta}
      centerRef={centerRef}
      center={<canvas ref={ref} className="h-full w-full" role="img" aria-label="Loss contours in parameter space with the L2 circle and L1 diamond constraints and the ridge and lasso solutions" />}
      right={right}
      controls={
        <ExperimentControls
          experimentId="regularization"
          title={t(meta.title)}
          playback={{
            ...pb,
            restart: () => {
              setP({ ...p, logLambda: -2 });
              pb.setPlaying(true);
            },
            stepForward: () => setP({ ...p, logLambda: Math.min(3.2, Number((p.logLambda + 0.2).toFixed(2))) }),
            stepBack: () => setP({ ...p, logLambda: Math.max(-2, Number((p.logLambda - 0.2).toFixed(2))) }),
            canBack: p.logLambda > -2,
            clock: `λ sweep · log₁₀λ = ${p.logLambda.toFixed(2)}`,
          }}
          onReset={() => setP(DEFAULT)}
          onRandomize={() => setP({ ...p, seed: randomSeed() })}
          seed={[p.seed, (seed) => setP({ ...p, seed })]}
          toggles={{ grid: [showGrid, setShowGrid], equations: [showEq, setShowEq], trails: [showTrails, setShowTrails] }}
          fullscreenRef={centerRef}
          canvasRef={ref}
          getState={() => ({ ...p, lambda, result: { ols: ols.w, ridge: ridge.w, lasso: lasso.w, ridgeRadius: tRidge, lassoRadius: tLasso } })}
        />
      }
      below={below}
      learning={regularizationContent}
    />
  );
}
