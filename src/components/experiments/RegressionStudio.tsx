"use client";
import { useMemo, useRef, useState } from "react";
import { useT } from "@/i18n";
import { getExperiment } from "@/data/experiment-registry";
import { regressionContent } from "@/data/learning/regression";
import { Workspace } from "@/components/studio/Workspace";
import { ExperimentControls, loadSavedParams, useSpaceToPlay } from "@/components/studio/ExperimentControls";
import { Btn, Note, Readout, Section, Segmented, Select, Slider, Toggle } from "@/components/controls";
import { Tex } from "@/components/learning/Tex";
import { LineChart } from "@/components/visualizations/LineChart";
import { useCanvas, usePlayback } from "@/components/visualizations/useCanvas";
import { TRUE_FUNCTIONS, biasVarianceStudy, evaluate, fitPolynomial, fitPolynomialGD, predictPoly, sampleDataset, simpleLinear, sse, type BiasVarianceRow, type Point2, type PolyModel, type TrueFunctionId } from "@/lib/ml/regression";
import { createRng, randomSeed } from "@/lib/math/random";
import { dot as drawDot, drawGrid, label, makeView, polyline, readPalette, withAlpha } from "@/lib/renderers/canvas";
import { renderField, type FieldImage } from "@/lib/renderers/landscape";
import { fmt } from "@/lib/math/numeric";

const meta = getExperiment("regression")!;
const DOMAIN: [number, number] = [-3, 3];

interface Params {
  seed: number;
  fn: TrueFunctionId;
  noise: number;
  nTrain: number;
  nTest: number;
  degree: number;
  method: "qr" | "gd";
  gdLr: number;
  gdIters: number;
  train?: Point2[];
  test?: Point2[];
}

const DEFAULT: Params = { seed: 11, fn: "sine", noise: 0.3, nTrain: 15, nTest: 100, degree: 3, method: "qr", gdLr: 0.3, gdIters: 300 };

function genData(p: Params) {
  const rng = createRng(p.seed);
  const f = TRUE_FUNCTIONS[p.fn].f;
  return { train: sampleDataset(rng, p.nTrain, p.noise, f, DOMAIN), test: sampleDataset(rng, p.nTest, p.noise, f, DOMAIN) };
}

export default function RegressionStudio() {
  const t = useT();
  const [p, setP] = useState<Params>(() => ({ ...DEFAULT, ...loadSavedParams<Params>("regression") }));
  const [data, setData] = useState(() => (p.train && p.test ? { train: p.train, test: p.test } : genData(p)));
  const [showGrid, setShowGrid] = useState(true);
  const [showEq, setShowEq] = useState(true);
  const [showTrails, setShowTrails] = useState(true);
  const [showTrue, setShowTrue] = useState(false);
  const [showTest, setShowTest] = useState(true);
  const [squares, setSquares] = useState(0); // residual squares revealed (SSE animation)
  const [bv, setBv] = useState<BiasVarianceRow[] | null>(null);
  const centerRef = useRef<HTMLDivElement>(null);
  const drag = useRef<number | null>(null);

  const fit = useMemo(() => {
    if (data.train.length === 0) return null;
    if (p.method === "qr") return { model: fitPolynomial(data.train, p.degree, DOMAIN), history: [] as number[] };
    return fitPolynomialGD(data.train, p.degree, p.gdLr, p.gdIters, DOMAIN);
  }, [data.train, p.degree, p.method, p.gdLr, p.gdIters]);
  const model: PolyModel | null = fit?.model ?? null;
  const trainErr = model ? evaluate(model, data.train) : NaN;
  const testErr = model ? evaluate(model, data.test) : NaN;
  const lin = useMemo(() => (data.train.length >= 2 ? simpleLinear(data.train) : null), [data.train]);

  const degreeCurve = useMemo(() => {
    const ds = Array.from({ length: Math.min(15, Math.max(1, data.train.length + 2)) }, (_, i) => i);
    return ds.map((d) => {
      const m = fitPolynomial(data.train, d, DOMAIN);
      return { d, train: evaluate(m, data.train), test: evaluate(m, data.test) };
    });
  }, [data]);

  const residualSSE = model ? data.train.slice(0, squares).reduce((s, q) => s + (predictPoly(model, q.x) - q.y) ** 2, 0) : 0;
  const pb = usePlayback(() => {
    let end = false;
    setSquares((k) => {
      if (k >= data.train.length) {
        end = true;
        return k;
      }
      return k + 1;
    });
    return !end;
  }, 4);
  useSpaceToPlay(pb.toggle);

  const yr = useMemo(() => {
    const ys = [...data.train, ...data.test].map((q) => q.y);
    const lo = Math.min(-1.5, ...ys);
    const hi = Math.max(1.5, ...ys);
    return [lo - 0.5, hi + 0.5] as [number, number];
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [p.seed, p.fn, p.noise, p.nTrain, p.nTest]);

  const { ref } = useCanvas((ctx, { w, h }) => {
    const pal = readPalette();
    const v = makeView([DOMAIN[0] - 0.3, DOMAIN[1] + 0.3, yr[0], yr[1]], w, h, false);
    if (showGrid) drawGrid(ctx, v, pal, { labels: true });
    if (showTrue) {
      const f = TRUE_FUNCTIONS[p.fn].f;
      const pts: [number, number][] = [];
      for (let i = 0; i <= 200; i++) {
        const x = DOMAIN[0] + ((DOMAIN[1] - DOMAIN[0]) * i) / 200;
        pts.push(v.toPx(x, f(x)));
      }
      polyline(ctx, pts, pal.c4, 1.4, [6, 5]);
    }
    if (model) {
      // residual squares (area = r²) for the first `squares` points
      data.train.slice(0, squares).forEach((q) => {
        const yhat = predictPoly(model, q.x);
        const a = v.toPx(q.x, q.y);
        const b = v.toPx(q.x, yhat);
        const side = Math.abs(b[1] - a[1]);
        const sideX = side * (v.sy > 0 ? 1 : 1);
        ctx.fillStyle = withAlpha(pal.c3.startsWith("#") ? pal.c3 : "#c98f8f", 0.18);
        ctx.strokeStyle = withAlpha(pal.c3.startsWith("#") ? pal.c3 : "#c98f8f", 0.6);
        ctx.fillRect(a[0], Math.min(a[1], b[1]), sideX, side);
        ctx.strokeRect(a[0], Math.min(a[1], b[1]), sideX, side);
      });
      if (showTrails)
        data.train.forEach((q) => {
          const yhat = predictPoly(model, q.x);
          polyline(ctx, [v.toPx(q.x, q.y), v.toPx(q.x, yhat)], pal.c3, 1.2);
        });
      const pts: [number, number][] = [];
      for (let i = 0; i <= 400; i++) {
        const x = DOMAIN[0] - 0.3 + ((DOMAIN[1] - DOMAIN[0] + 0.6) * i) / 400;
        const y = predictPoly(model, x);
        pts.push(v.toPx(x, Math.max(yr[0] - 10, Math.min(yr[1] + 10, y))));
      }
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, w, h);
      ctx.clip();
      polyline(ctx, pts, pal.gold, 2.2);
      ctx.restore();
    }
    if (showTest) data.test.forEach((q) => drawDot(ctx, v.toPx(q.x, q.y), 2.5, "transparent", withAlpha(pal.c2.startsWith("#") ? pal.c2 : "#8fb8c9", 0.7)));
    data.train.forEach((q) => drawDot(ctx, v.toPx(q.x, q.y), 4.5, pal.ink, pal.bg));
    if (showEq) {
      label(ctx, `degree p = ${p.degree} · ${model?.method ?? ""}`, [14, 22], pal.ink, 13);
      label(ctx, `train MSE = ${fmt(trainErr, 4)}   test MSE = ${fmt(testErr, 4)}`, [14, 40], pal.inkDim, 11);
      if (squares > 0) label(ctx, `Σ r² over ${squares} pts = ${fmt(residualSSE, 4)}`, [14, 56], pal.c3, 11);
      label(ctx, t({ en: "● train  ○ test · click to add · drag · shift-click removes", zh: "● 训练 ○ 测试 · 点击添加 · 拖动 · Shift+点击删除" }), [14, h - 12], pal.muted, 11);
    }
  });

  const onPointer = (e: React.PointerEvent<HTMLCanvasElement>, type: "down" | "move" | "up") => {
    const c = e.currentTarget;
    const r = c.getBoundingClientRect();
    const v = makeView([DOMAIN[0] - 0.3, DOMAIN[1] + 0.3, yr[0], yr[1]], r.width, r.height, false);
    const [x, y] = v.toWorld(e.clientX - r.left, e.clientY - r.top);
    if (type === "down") {
      let best = -1;
      let bd = 12;
      data.train.forEach((q, i) => {
        const P = v.toPx(q.x, q.y);
        const d = Math.hypot(P[0] - (e.clientX - r.left), P[1] - (e.clientY - r.top));
        if (d < bd) {
          bd = d;
          best = i;
        }
      });
      if (best >= 0 && e.shiftKey) setData({ ...data, train: data.train.filter((_, i) => i !== best) });
      else if (best >= 0) {
        drag.current = best;
        c.setPointerCapture(e.pointerId);
      } else if (x >= DOMAIN[0] && x <= DOMAIN[1]) setData({ ...data, train: [...data.train, { x, y }] });
      setSquares(0);
    } else if (type === "move" && drag.current !== null) {
      const i = drag.current;
      setData({ ...data, train: data.train.map((q, j) => (j === i ? { x: Math.max(DOMAIN[0], Math.min(DOMAIN[1], x)), y } : q)) });
    } else if (type === "up") drag.current = null;
  };

  const regen = (np: Params) => {
    setP(np);
    setData(genData(np));
    setSquares(0);
    setBv(null);
  };

  const runBV = () => {
    const rows = biasVarianceStudy(createRng(p.seed + 1), Array.from({ length: 11 }, (_, i) => i), { datasets: 200, n: Math.max(p.nTrain, 3), noise: p.noise, f: TRUE_FUNCTIONS[p.fn].f, domain: DOMAIN });
    setBv(rows);
  };

  const right = (
    <>
      <Section title={t({ en: "Data", zh: "数据" })}>
        <Select
          label={t({ en: "True function", zh: "真实函数" })}
          value={p.fn}
          options={[
            { value: "sine", label: "sin(1.5x)" },
            { value: "cubic", label: "0.25x³ − 0.8x" },
            { value: "linear", label: "0.7x + 0.3" },
          ]}
          onChange={(fn) => regen({ ...p, fn })}
        />
        <Slider label={t({ en: "Noise σ", zh: "噪声 σ" })} value={p.noise} min={0} max={1.5} step={0.01} onChange={(noise) => regen({ ...p, noise })} />
        <Slider label={t({ en: "Training size n", zh: "训练样本 n" })} value={p.nTrain} min={2} max={200} step={1} onChange={(nTrain) => regen({ ...p, nTrain })} />
        <Slider label={t({ en: "Test size", zh: "测试样本" })} value={p.nTest} min={10} max={500} step={10} onChange={(nTest) => regen({ ...p, nTest })} />
        <Toggle label={t({ en: "Show true function f(x)", zh: "显示真实函数 f(x)" })} checked={showTrue} onChange={setShowTrue} />
        <Toggle label={t({ en: "Show test points", zh: "显示测试点" })} checked={showTest} onChange={setShowTest} />
      </Section>
      <Section title={t({ en: "Model", zh: "模型" })}>
        <Slider label={t({ en: "Polynomial degree p", zh: "多项式次数 p" })} value={p.degree} min={0} max={15} step={1} onChange={(degree) => { setP({ ...p, degree }); setSquares(0); }} />
        <Segmented
          ariaLabel="Fitting algorithm"
          value={p.method}
          onChange={(method) => setP({ ...p, method })}
          options={[
            { value: "qr", label: t({ en: "Least squares (QR)", zh: "最小二乘 (QR)" }) },
            { value: "gd", label: t({ en: "Gradient descent", zh: "梯度下降" }) },
          ]}
        />
        {p.method === "gd" && (
          <>
            <Slider label="\eta" tex value={p.gdLr} min={0.01} max={1} step={0.01} onChange={(gdLr) => setP({ ...p, gdLr })} />
            <Slider label={t({ en: "Iterations", zh: "迭代次数" })} value={p.gdIters} min={1} max={5000} step={1} onChange={(gdIters) => setP({ ...p, gdIters })} />
          </>
        )}
      </Section>
      <Section title={t({ en: "Errors & parameters", zh: "误差与参数" })}>
        <Readout
          rows={[
            [t({ en: "train MSE", zh: "训练 MSE" }), fmt(trainErr, 5)],
            [t({ en: "test MSE", zh: "测试 MSE" }), fmt(testErr, 5)],
            [t({ en: "noise floor σ²", zh: "噪声下限 σ²" }), fmt(p.noise ** 2, 4)],
            [t({ en: "parameters", zh: "参数个数" }), p.degree + 1],
            ["n train / test", `${data.train.length} / ${data.test.length}`],
          ]}
        />
        {model && (
          <div className="max-h-32 overflow-y-auto font-mono text-[11px] text-ink-dim">
            {model.coef.map((c, i) => (
              <div key={i}>
                w{i} = {fmt(c, 4)}
              </div>
            ))}
          </div>
        )}
        <p className="text-[11px] text-muted">{t({ en: "Coefficients are for the scaled input u = x/3 ∈ [−1, 1].", zh: "系数对应缩放后的输入 u = x/3 ∈ [−1, 1]。" })}</p>
        {p.degree + 1 > data.train.length && <Note tone="warn">{t({ en: "More parameters than training points: infinitely many exact fits exist. The minimum-norm solution (SVD) is shown.", zh: "参数多于训练点：存在无穷多个精确拟合，显示的是最小范数解（SVD）。" })}</Note>}
      </Section>
      {lin && (
        <Section title={t({ en: "Simple linear regression", zh: "简单线性回归" })}>
          <Tex math={`\\hat y = ${fmt(lin.w, 3)}\\,x ${lin.b >= 0 ? "+" : "-"} ${fmt(Math.abs(lin.b), 3)}`.replace(/−/g, "-")} />
          <Readout rows={[["SSE", fmt(sse(data.train, lin.w, lin.b), 4)]]} />
          <Note>{t({ en: "Press play to add the squared residuals one by one; their total area is the SSE being minimised.", zh: "按播放逐个加入平方残差；它们的总面积就是被最小化的 SSE。" })}</Note>
        </Section>
      )}
    </>
  );

  const below = (
    <div className="space-y-8">
      <div className="grid gap-6 lg:grid-cols-3">
        <div>
          <h3 className="mb-1 text-[13px] text-ink">{t({ en: "Residuals rᵢ = ŷᵢ − yᵢ", zh: "残差 rᵢ = ŷᵢ − yᵢ" })}</h3>
          <ResidualPlot train={data.train} model={model} />
        </div>
        <div>
          <h3 className="mb-1 text-[13px] text-ink">{t({ en: "Parameter space: SSE(w, b) for ŷ = wx + b", zh: "参数空间：ŷ = wx + b 的 SSE(w, b)" })}</h3>
          <ParamLandscape train={data.train} />
        </div>
        <div>
          <h3 className="mb-1 text-[13px] text-ink">{t({ en: "Error vs. degree (this split)", zh: "误差随次数变化（本次划分）" })}</h3>
          <LineChart
            ariaLabel="Training and test error versus polynomial degree"
            series={[
              { label: "train", values: degreeCurve.map((r) => r.train), xs: degreeCurve.map((r) => r.d), color: "ink", points: true },
              { label: "test", values: degreeCurve.map((r) => r.test), xs: degreeCurve.map((r) => r.d), color: "c2", points: true },
            ]}
            logY
            marker={p.degree}
            xLabel="p"
            height={200}
          />
        </div>
      </div>
      {p.method === "gd" && fit && fit.history.length > 0 && (
        <div>
          <h3 className="mb-1 text-[13px] text-ink">{t({ en: "Gradient descent training error history", zh: "梯度下降训练误差历史" })}</h3>
          <LineChart ariaLabel="GD training MSE per iteration" series={[{ label: "train MSE (GD)", values: fit.history, color: "gold" }, { label: "QR optimum", values: fit.history.map(() => evaluate(fitPolynomial(data.train, p.degree, DOMAIN), data.train)), color: "c4", dash: [4, 4] }]} logY xLabel="iteration" />
        </div>
      )}
      <div>
        <div className="mb-2 flex flex-wrap items-center gap-3">
          <h3 className="text-[13px] text-ink">{t({ en: "Bias–variance study over 200 independent training sets", zh: "基于 200 个独立训练集的偏差-方差研究" })}</h3>
          <Btn variant="outline" onClick={runBV}>
            {bv ? t({ en: "Re-run", zh: "重新运行" }) : t({ en: "Run study", zh: "运行研究" })}
          </Btn>
        </div>
        {bv ? (
          <>
            <LineChart
              ariaLabel="Bias squared, variance and test error versus degree"
              series={[
                { label: "bias²", values: bv.map((r) => r.bias2), xs: bv.map((r) => r.degree), color: "c3", points: true },
                { label: "variance", values: bv.map((r) => r.variance), xs: bv.map((r) => r.degree), color: "c2", points: true },
                { label: "bias²+var+σ²", values: bv.map((r) => r.bias2 + r.variance + r.noise), xs: bv.map((r) => r.degree), color: "ink", dash: [4, 4] },
                { label: "avg test MSE", values: bv.map((r) => r.testMse), xs: bv.map((r) => r.degree), color: "gold", points: true },
              ]}
              logY
              xLabel="p"
              height={220}
            />
            <p className="mt-1 text-[12px] text-ink-dim">
              {t({
                en: `Each degree was fit to the same 200 datasets of n = ${Math.max(p.nTrain, 3)} points with σ = ${p.noise}. Empirical finding for this setting; estimates have Monte-Carlo error, and very high degrees can be dominated by a few extreme fits.`,
                zh: `每个次数都在相同的 200 个数据集（n = ${Math.max(p.nTrain, 3)}，σ = ${p.noise}）上拟合。这是本设定下的经验结果；估计含蒙特卡洛误差，高次数可能被少数极端拟合主导。`,
              })}
            </p>
          </>
        ) : (
          <p className="text-[12.5px] text-ink-dim">{t({ en: "Bias and variance are properties of the procedure over random datasets, not of one fitted curve. Run the study to estimate them.", zh: "偏差与方差是“拟合过程在随机数据集上”的性质，而不是单条曲线的性质。运行研究以估计它们。" })}</p>
        )}
      </div>
    </div>
  );

  return (
    <Workspace
      meta={meta}
      centerRef={centerRef}
      center={
        <canvas
          ref={ref}
          className="h-full w-full touch-none"
          onPointerDown={(e) => onPointer(e, "down")}
          onPointerMove={(e) => onPointer(e, "move")}
          onPointerUp={(e) => onPointer(e, "up")}
          role="img"
          aria-label="Training and test data with the fitted polynomial and residuals"
        />
      }
      right={right}
      controls={
        <ExperimentControls
          experimentId="regression"
          title={t(meta.title)}
          playback={{
            ...pb,
            restart: () => {
              setSquares(0);
              pb.setPlaying(true);
            },
            stepForward: () => setSquares((k) => Math.min(data.train.length, k + 1)),
            stepBack: () => setSquares((k) => Math.max(0, k - 1)),
            canBack: squares > 0,
            clock: `Σr²: ${squares}/${data.train.length}`,
          }}
          onReset={() => regen(DEFAULT)}
          onRandomize={() => regen({ ...p, seed: randomSeed() })}
          seed={[p.seed, (seed) => regen({ ...p, seed })]}
          toggles={{ grid: [showGrid, setShowGrid], equations: [showEq, setShowEq], trails: [showTrails, setShowTrails] }}
          fullscreenRef={centerRef}
          canvasRef={ref}
          getState={() => ({ ...p, train: data.train, test: data.test, result: { coefficients: model?.coef, trainMse: trainErr, testMse: testErr, method: model?.method } })}
        />
      }
      below={below}
      learning={regressionContent}
    />
  );
}

function ResidualPlot({ train, model }: { train: Point2[]; model: PolyModel | null }) {
  const { ref } = useCanvas((ctx, { w, h }) => {
    const pal = readPalette();
    if (!model) return;
    const rs = train.map((q) => predictPoly(model, q.x) - q.y);
    const m = Math.max(0.5, ...rs.map(Math.abs)) * 1.2;
    const v = makeView([-3.3, 3.3, -m, m], w, h, false);
    drawGrid(ctx, v, pal, { labels: true });
    train.forEach((q, i) => {
      polyline(ctx, [v.toPx(q.x, 0), v.toPx(q.x, rs[i])], pal.c3, 1.2);
      drawDot(ctx, v.toPx(q.x, rs[i]), 3, pal.c3);
    });
  });
  return <canvas ref={ref} className="block h-[200px] w-full" role="img" aria-label="Residual plot" />;
}

function ParamLandscape({ train }: { train: Point2[] }) {
  const cache = useRef<FieldImage | null>(null);
  const lin = train.length >= 2 ? simpleLinear(train) : null;
  const { ref } = useCanvas((ctx, { w, h }) => {
    const pal = readPalette();
    if (!lin) return;
    const dom: [number, number, number, number] = [lin.w - 2, lin.w + 2, lin.b - 2, lin.b + 2];
    const v = makeView(dom, w, h, false);
    const key = `${train.map((q) => q.x.toFixed(3) + q.y.toFixed(3)).join()}-${w}-${h}-${pal.bg}`;
    ctx.drawImage(renderField((a, b) => sse(train, a, b), v, pal, key, cache, 12), 0, 0);
    drawGrid(ctx, v, pal, { labels: true, axes: false });
    const P = v.toPx(lin.w, lin.b);
    drawDot(ctx, P, 5, pal.gold, pal.bg);
    label(ctx, `(w*, b*) = (${fmt(lin.w, 2)}, ${fmt(lin.b, 2)})`, [P[0] + 8, P[1] - 8], pal.ink, 11);
    label(ctx, "w →", [w - 30, h - 6], pal.muted, 11);
    label(ctx, "b ↑", [4, 12], pal.muted, 11);
  });
  return <canvas ref={ref} className="block h-[200px] w-full" role="img" aria-label="Contour plot of the sum of squared errors over slope and intercept" />;
}
