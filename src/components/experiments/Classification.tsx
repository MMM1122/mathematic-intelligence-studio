"use client";
import { Trace } from "./Trace";
import { bi } from "@/data/cpsc340/curriculum";
import { changeQuery } from "@/components/studio/query";
import { useEffect, useMemo, useRef, useState } from "react";
import { useT } from "@/i18n";
import { getExperiment } from "@/data/experiment-registry";
import { classificationContent } from "@/data/learning/classification";
import { Workspace } from "@/components/studio/Workspace";
import { ExperimentControls, loadSavedParams, useSpaceToPlay } from "@/components/studio/ExperimentControls";
import { Note, Readout, Section, Segmented, Select, Slider, Toggle } from "@/components/controls";
import { Tex } from "@/components/learning/Tex";
import { LineChart } from "@/components/visualizations/LineChart";
import { useCanvas, usePlayback } from "@/components/visualizations/useCanvas";
import { drawGrid, label, makeView, readPalette } from "@/lib/renderers/canvas";
import { drawLabelledPoints, drawProbabilityField } from "@/lib/renderers/field2d";
import {
  accuracy,
  fitGaussianNB,
  fitTree,
  hingeLoss,
  hingeSubgrad,
  knnPredictProba,
  logisticGrad,
  logisticLoss,
  makeDataset,
  makeFeatureMap,
  nbProba,
  sigmoid,
  dotv,
  treeDepth,
  treeLeaves,
  treeProba,
  type DatasetId,
  type FeatureMap,
  type Impurity,
} from "@/lib/ml/classification";
import { createRng, randomSeed } from "@/lib/math/random";
import { fmt } from "@/lib/math/numeric";

const meta = getExperiment("classification")!;
type Method = "knn" | "logistic" | "tree" | "nb" | "svm";

interface Params {
  method: Method;
  metric?: string;
  scale?: number;
  dataset: DatasetId;
  n: number;
  noise: number;
  seed: number;
  k: number;
  feature: FeatureMap;
  sigma: number;
  lambda: number;
  lr: number;
  depth: number;
  minLeaf: number;
  impurity: Impurity;
}

const DEFAULT: Params = {
  method: "logistic",
  dataset: "moons",
  n: 200,
  noise: 0.1,
  seed: 3,
  k: 7,
  feature: "quadratic",
  sigma: 0.5,
  lambda: 0.001,
  lr: 0.5,
  depth: 4,
  minLeaf: 3,
  impurity: "gini",
};
const DOMAIN: [number, number, number, number] = [-3, 3, -2.4, 2.4];
const MAX_ITERS = 3000;

export default function Classification() {
  const t = useT();
  const [saved] = useState(() => loadSavedParams<Params & { mode: string; w: number[]; iterations: number; row: number; column: number }>("classification"));
  const requested = saved ? (saved.mode ?? saved.method) : new URLSearchParams(location.search).get("mode");
  const [tracing, trace] = useState(requested === "trace");
  const [column, setColumn] = useState(Number.isInteger(saved?.column) && saved!.column! >= 0 ? saved!.column! : 1);
  const [row, select] = useState(Number.isInteger(saved?.row) ? saved!.row! : 0);
  const [p, setP] = useState<Params>(() => {
    const s = saved ?? {};
    const pick = <T extends string>(x: unknown, options: T[], fallback: T) => (options.includes(x as T) ? (x as T) : fallback);
    const value = (x: unknown, a: number, b: number, d: number) => (typeof x === "number" && Number.isFinite(x) && x >= a && x <= b ? x : d);
    return {
      ...DEFAULT,
      metric: pick(s.metric, ["L2", "L1", "L∞"], "L2"),
      scale: value(s.scale, 0.1, 5, 1),
      method: pick(requested, ["tree", "knn", "nb", "svm", "logistic"], "logistic"),
      dataset: pick(s.dataset, ["blobs", "xor", "circles", "moons"], DEFAULT.dataset),
      feature: pick(s.feature, ["linear", "quadratic", "rbf"], tracing ? "linear" : DEFAULT.feature),
      impurity: s.impurity === "entropy" ? "entropy" : "gini",
      n: Math.round(value(s.n, 20, 400, tracing ? 30 : 200)),
      k: Math.round(value(s.k, 1, 400, 7)),
      seed: value(s.seed, -1e12, 1e12, 3),
      sigma: value(s.sigma, 0.1, 2, 0.5),
      noise: value(s.noise, 0, 0.8, 0.1),
      lambda: value(s.lambda, 0, 0.5, 0.001),
      lr: value(s.lr, 0.01, 3, 0.5),
      depth: Math.round(value(s.depth, 1, 12, 4)),
      minLeaf: Math.round(value(s.minLeaf, 1, 30, 3)),
    };
  });
  const [showGrid, setShowGrid] = useState(true);
  const [showEq, setShowEq] = useState(true);
  const [showTest, setShowTest] = useState(true);
  const centerRef = useRef<HTMLDivElement>(null);

  const data = useMemo(() => {
    const all = makeDataset(p.dataset, p.n, p.noise, createRng(p.seed));
    const nTr = Math.round(p.n * 0.7);
    // shuffle deterministically, then split 70 / 30
    const rng = createRng(p.seed + 999);
    const idx = all.y.map((_, i) => i);
    for (let i = idx.length - 1; i > 0; i--) {
      const j = Math.floor(rng.next() * (i + 1));
      [idx[i], idx[j]] = [idx[j], idx[i]];
    }
    const pick = (ids: number[]) => ({ X: ids.map((i) => all.X[i]), y: ids.map((i) => all.y[i]) });
    return { train: pick(idx.slice(0, nTr)), test: pick(idx.slice(nTr)) };
  }, [p.dataset, p.n, p.noise, p.seed]);

  const iterative = p.method === "logistic" || p.method === "svm";
  const phi = useMemo(() => makeFeatureMap(p.feature, data.train.X, p.sigma), [p.feature, data, p.sigma]);
  const F = useMemo(() => data.train.X.map(phi), [phi, data]);
  const i = Math.max(0, Math.min(row, F.length - 1));
  const [w, setW] = useState<number[]>(() =>
    Array.isArray(saved?.w) && saved.w.length === F[0].length && saved.w.every((x) => Number.isFinite(x) && Math.abs(x) < 1e6)
      ? saved.w
      : new Array(F.length ? F[0].length : 3).fill(0),
  );
  const [hist, setHist] = useState<number[]>(() => {
    const n = saved?.iterations;
    if (!Number.isInteger(n) || !n || n < 1 || n > MAX_ITERS || !iterative) return [];
    let v = w.map(() => 0);
    return Array.from({ length: n }, (_, k) => {
      const svm = p.method === "svm",
        g = (svm ? hingeSubgrad : logisticGrad)(v, F, data.train.y, p.lambda);
      v = v.map((x, j) => x - (p.lr * g[j]) / (svm ? Math.sqrt(1 + k / 50) : 1));
      return (svm ? hingeLoss : logisticLoss)(v, F, data.train.y, p.lambda);
    });
  });
  useEffect(() => {
    const pop = () => {
      const mode = new URLSearchParams(location.search).get("mode") || "logistic";
      const method = mode === "trace" ? "logistic" : mode;
      if (["logistic", "tree", "knn", "svm", "nb"].includes(method) && !saved) {
        trace(mode === "trace");
        if (method !== p.method) {
          setP((o) => ({ ...o, method: method as Method }));
          setHist([]);
          setW([]);
        }
      }
    };
    window.addEventListener("popstate", pop);
    return () => window.removeEventListener("popstate", pop);
  }, [p.method, saved]);
  const lossFn = (v: number[]) => (p.method === "svm" ? hingeLoss(v, F, data.train.y, p.lambda) : logisticLoss(v, F, data.train.y, p.lambda));
  const resetW = () => {
    setW([]);
    setHist([]);
  };
  // keep w's dimension in sync with the feature map
  const wCur = w.length === (F[0]?.length ?? 3) ? w : new Array(F[0]?.length ?? 3).fill(0);

  const step = (n: number) => {
    if (!iterative || hist.length >= MAX_ITERS) return false;
    n = Math.min(n, MAX_ITERS - hist.length);
    let v = wCur;
    const losses: number[] = [];
    for (let i = 0; i < n; i++) {
      const g = p.method === "svm" ? hingeSubgrad(v, F, data.train.y, p.lambda) : logisticGrad(v, F, data.train.y, p.lambda);
      const eta = p.method === "svm" ? p.lr / Math.sqrt(1 + (hist.length + i) / 50) : p.lr;
      v = v.map((x, j) => x - eta * g[j]);
      losses.push(lossFn(v));
    }
    setW(v);
    setHist((h) => [...h, ...losses].slice(-MAX_ITERS));
    return hist.length + n < MAX_ITERS;
  };
  const pb = usePlayback((n) => (step(n) === false ? false : undefined), 60, 10);
  useSpaceToPlay(iterative ? pb.toggle : undefined);

  const set = (q: Partial<Params>) => {
    pb.setPlaying(false);
    setP((o) => {
      const next = { ...o, ...q };
      next.n = Math.round(Math.min(400, Math.max(20, next.n)));
      next.k = Math.round(Math.min(Math.round(0.7 * next.n), Math.max(1, next.k)));
      next.sigma = Math.max(0.1, Math.min(2, next.sigma));
      next.lr = Math.max(0.01, Math.min(3, next.lr));
      next.lambda = Math.max(0, Math.min(0.5, next.lambda));
      return next;
    });
    setW([]);
    setHist([]);
  };

  const tree = useMemo(
    () => (p.method === "tree" ? fitTree(data.train, p.depth, p.minLeaf, p.impurity) : null),
    [p.method, data, p.depth, p.minLeaf, p.impurity],
  );
  const nb = useMemo(() => (p.method === "nb" ? fitGaussianNB(data.train) : null), [p.method, data]);

  const proba = (x: [number, number]): number => {
    switch (p.method) {
      case "knn":
        return knnPredictProba(data.train, p.k, x, [p.scale ?? 1, 1], p.metric);
      case "tree":
        return treeProba(tree!, x);
      case "nb":
        return nbProba(nb!, x);
      case "logistic":
        return sigmoid(dotv(wCur, phi(x)));
      case "svm":
        // not a probability: map the score through a step for display only
        return dotv(wCur, phi(x)) >= 0 ? 1 : 0;
    }
  };
  const score = (d: { X: [number, number][]; y: number[] }) =>
    accuracy(
      d.X.map((x) => (proba(x) >= 0.5 ? 1 : 0)),
      d.y,
    );
  const trainAcc = score(data.train);
  const testAcc = score(data.test);
  const svmMarginCount = p.method === "svm" ? F.filter((f, i) => (2 * data.train.y[i] - 1) * dotv(wCur, f) < 1).length : 0;

  const { ref } = useCanvas((ctx, { w: W, h: H }) => {
    const pal = readPalette();
    const v = makeView(DOMAIN, W, H, true);
    drawProbabilityField(ctx, v, pal, (x, y) => proba([x, y]), p.method === "knn" ? 8 : 6);
    if (showGrid) drawGrid(ctx, v, pal, { labels: true, axes: true });
    if (p.method === "svm") {
      // margin lines wᵀφ(x) = ±1, traced on a grid
      ctx.fillStyle = pal.ink;
      for (let px = 0; px < W; px += 3)
        for (let py = 0; py < H; py += 3) {
          const [x, y] = v.toWorld(px, py);
          const s = dotv(wCur, phi([x, y]));
          if (Math.abs(Math.abs(s) - 1) < 0.04) ctx.fillRect(px, py, 1.2, 1.2);
        }
    }
    if (p.method === "nb" && nb) {
      for (const c of [0, 1] as const) {
        const [cx, cy] = v.toPx(nb.mean[c][0], nb.mean[c][1]);
        ctx.strokeStyle = c ? pal.gold : pal.c2;
        ctx.setLineDash([4, 4]);
        for (const k of [1, 2]) {
          ctx.beginPath();
          ctx.ellipse(cx, cy, k * Math.sqrt(nb.var[c][0]) * v.sx, k * Math.sqrt(nb.var[c][1]) * v.sy, 0, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.setLineDash([]);
      }
    }
    drawLabelledPoints(ctx, v, pal, data.train.X, data.train.y);
    if (showTest) drawLabelledPoints(ctx, v, pal, data.test.X, data.test.y, true);
    if (tracing) {
      data.train.X.forEach(([x, y], k) => {
        const [a, b] = v.toPx(x, y);
        ctx.strokeStyle = k === i ? pal.ink : pal.inkDim;
        ctx.lineWidth = k === i ? 2 : 1;
        ctx.beginPath();
        const r = 5 + 7 * Math.abs(proba([x, y]) - data.train.y[k]);
        if (data.train.y[k]) ctx.rect(a - r, b - r, 2 * r, 2 * r);
        else ctx.arc(a, b, r, 0, Math.PI * 2);
        ctx.stroke();
      });
    }
    if (showEq) {
      const names: Record<Method, string> = {
        knn: `k-NN, k = ${p.k}`,
        logistic: `logistic regression, φ = ${p.feature}, iteration ${hist.length}`,
        tree: `decision tree (${p.impurity}), depth ≤ ${p.depth}`,
        nb: "Gaussian naive Bayes",
        svm: `linear SVM on φ = ${p.feature}, iteration ${hist.length}`,
      };
      label(ctx, names[p.method], [14, 22], pal.ink, 13);
      label(ctx, `train ${fmt(trainAcc * 100, 3)}%   test ${fmt(testAcc * 100, 3)}%   (filled = train, hollow = test)`, [14, 42], pal.inkDim, 12);
    }
  });

  return (
    <Workspace
      meta={meta}
      target={"classification:" + (tracing ? "trace" : p.method)}
      centerRef={centerRef}
      center={
        <canvas
          ref={ref}
          tabIndex={tracing ? 0 : undefined}
          onKeyDown={(e) => {
            if (tracing && e.key.startsWith("Arrow")) {
              e.preventDefault();
              select((i + (/Left|Up/.test(e.key) ? F.length - 1 : 1)) % F.length);
            }
          }}
          onClick={(e) => {
            if (!tracing) return;
            const box = e.currentTarget.getBoundingClientRect(),
              v = makeView(DOMAIN, box.width, box.height, true);
            const d = data.train.X.map((x) => {
              const [a, b] = v.toPx(...x);
              return Math.hypot(a - e.clientX + box.left, b - e.clientY + box.top);
            });
            select(d.indexOf(Math.min(...d)));
          }}
          className="h-full w-full"
          role="img"
          aria-label={t(bi("Decision regions with training and test points", "分类区域与训练、测试点"))}
        />
      }
      right={
        <>
          <Section title={t({ en: "Method", zh: "方法" })}>
            <Segmented
              ariaLabel="Classifier"
              value={p.method}
              options={[
                { value: "knn", label: "k-NN" },
                { value: "logistic", label: t({ en: "Logistic", zh: "逻辑回归" }) },
                { value: "tree", label: t({ en: "Tree", zh: "决策树" }) },
                { value: "nb", label: "Naive Bayes" },
                { value: "svm", label: "SVM" },
              ]}
              onChange={(method) => {
                trace(false);
                changeQuery({ mode: method, load: "" });
                set({ method, lr: method === "svm" ? 0.3 : 0.5 });
              }}
            />
          </Section>
          {p.method === "logistic" && (
            <Section title={t(bi("Matrix calculus", "矩阵求导"))}>
              <Toggle
                label={t(bi("Trace one update", "追踪一次更新"))}
                checked={tracing}
                onChange={(v) => {
                  trace(v);
                  changeQuery({ mode: v ? "trace" : "logistic", load: "" });
                }}
              />
              {tracing && (
                <>
                  <Slider label="i" min={0} max={F.length - 1} step={1} value={i} onChange={(n) => select(Math.round(n))} />
                  <Note>
                    {t(bi("Larger outlines indicate larger absolute residuals. Squares mark class 1.", "轮廓越大，残差绝对值越大。方框表示类别 1。"))}
                  </Note>
                  <p className="font-mono text-xs">
                    z ≈ {fmt(dotv(F[i], wCur), 4)} · p ≈ {fmt(sigmoid(dotv(F[i], wCur)), 4)} · y = {data.train.y[i]}
                  </p>
                </>
              )}
            </Section>
          )}
          <Section title={t({ en: "Data", zh: "数据" })}>
            <Select
              label={t({ en: "Dataset", zh: "数据集" })}
              value={p.dataset}
              options={[
                { value: "blobs", label: "blobs" },
                { value: "moons", label: "moons" },
                { value: "circles", label: "circles" },
                { value: "xor", label: "XOR" },
              ]}
              onChange={(dataset) => set({ dataset })}
            />
            <Slider
              label={t({ en: "Points (70% train / 30% test)", zh: "点数（70% 训练 / 30% 测试）" })}
              value={p.n}
              min={20}
              max={400}
              step={10}
              onChange={(n) => set({ n })}
            />
            <Slider label={t({ en: "Extra noise", zh: "额外噪声" })} value={p.noise} min={0} max={0.8} step={0.01} onChange={(noise) => set({ noise })} />
            <Toggle label={t({ en: "Show test points (hollow)", zh: "显示测试点（空心）" })} checked={showTest} onChange={setShowTest} />
          </Section>
          <Section title={t({ en: "Hyperparameters", zh: "超参数" })}>
            {p.method === "knn" && (
              <>
                <Select
                  label={t(bi("Distance", "距离"))}
                  value={p.metric ?? "L2"}
                  options={["L1", "L2", "L∞"].map((value) => ({ value, label: value }))}
                  onChange={(metric) => set({ metric })}
                />
                <Slider label="x₁ ×" min={0.1} max={5} step={0.1} value={p.scale ?? 1} onChange={(scale) => set({ scale })} />
                <Note>{t(bi("Distance ties keep training order. A tied vote selects 1.", "等距时保留训练顺序，平票选 1。"))}</Note>
              </>
            )}
            {p.method === "knn" && <Slider label="k" value={p.k} min={1} max={Math.max(1, data.train.X.length)} step={1} onChange={(k) => set({ k })} />}
            {iterative && (
              <>
                <Select
                  label={t({ en: "Feature map φ", zh: "特征映射 φ" })}
                  value={p.feature}
                  options={[
                    { value: "linear", label: "linear (1, x₁, x₂)" },
                    { value: "quadratic", label: "quadratic (+ x₁², x₁x₂, x₂²)" },
                    { value: "rbf", label: "RBF bumps at training points" },
                  ]}
                  onChange={(feature) => set({ feature })}
                />
                {p.feature === "rbf" && <Slider label="\sigma" tex value={p.sigma} min={0.1} max={2} step={0.05} onChange={(sigma) => set({ sigma })} />}
                <Slider label="\lambda" tex value={p.lambda} min={0} max={0.5} step={0.001} onChange={(lambda) => set({ lambda })} />
                <Slider label="\eta" tex value={p.lr} min={0.01} max={3} step={0.01} onChange={(lr) => set({ lr })} />
                {p.method === "svm" && (
                  <Note>
                    {t({
                      en: "Subgradient step uses η/√(1 + t/50). Dots mark the margin lines wᵀφ(x) = ±1.",
                      zh: "次梯度步长为 η/√(1 + t/50)。点线标出间隔 wᵀφ(x) = ±1。",
                    })}
                  </Note>
                )}
              </>
            )}
            {p.method === "tree" && (
              <>
                <Slider label={t({ en: "Max depth", zh: "最大深度" })} value={p.depth} min={1} max={12} step={1} onChange={(depth) => set({ depth })} />
                <Slider
                  label={t({ en: "Min points per leaf", zh: "叶子最少样本" })}
                  value={p.minLeaf}
                  min={1}
                  max={30}
                  step={1}
                  onChange={(minLeaf) => set({ minLeaf })}
                />
                <Select
                  label={t({ en: "Impurity", zh: "不纯度" })}
                  value={p.impurity}
                  options={[
                    { value: "gini", label: "Gini" },
                    { value: "entropy", label: "entropy" },
                  ]}
                  onChange={(impurity) => set({ impurity })}
                />
              </>
            )}
            {p.method === "nb" && (
              <Note>
                {t({
                  en: "No hyperparameters. Dashed ellipses show 1σ and 2σ of each class's axis-aligned Gaussian.",
                  zh: "没有超参数。虚线椭圆是每类轴对齐高斯的 1σ 与 2σ。",
                })}
              </Note>
            )}
          </Section>
          {new Set(data.train.y).size === 1 && (
            <Note tone="warn">
              {t(
                bi(
                  "Training includes one class. Increase n or change seed before interpreting a boundary.",
                  "训练集只有一类，请增加样本或换种子后再解释边界。",
                ),
              )}
            </Note>
          )}
          <Section title={t({ en: "Numbers", zh: "数值" })}>
            <Readout
              rows={[
                [t({ en: "train accuracy", zh: "训练准确率" }), `${fmt(trainAcc * 100, 4)}%`],
                [t({ en: "test accuracy", zh: "测试准确率" }), `${fmt(testAcc * 100, 4)}%`],
                ...(iterative
                  ? ([
                      [t({ en: "objective", zh: "目标值" }), hist.length ? fmt(hist[hist.length - 1], 5) : fmt(lossFn(wCur), 5)],
                      [t({ en: "parameters", zh: "参数个数" }), wCur.length],
                    ] as [string, string | number][])
                  : []),
                ...(p.method === "svm" ? ([[t({ en: "points on/inside margin", zh: "间隔内的点" }), svmMarginCount]] as [string, number][]) : []),
                ...(tree ? ([[t({ en: "depth / leaves", zh: "深度 / 叶子" }), `${treeDepth(tree)} / ${treeLeaves(tree)}`]] as [string, string][]) : []),
              ]}
            />
            {p.method === "svm" && (
              <Note>
                {t({ en: "SVM scores are not probabilities; the shading only shows the predicted side.", zh: "SVM 分数不是概率；着色只表示预测的一侧。" })}
              </Note>
            )}
            {!iterative && (
              <Note>
                {t({
                  en: "This model is fitted in closed form or greedily; there is nothing to animate.",
                  zh: "该模型以闭式或贪心方式拟合，没有迭代过程可播放。",
                })}
              </Note>
            )}
          </Section>
        </>
      }
      controls={
        <ExperimentControls
          experimentId="classification"
          title={t(meta.title)}
          playback={iterative ? { ...pb, restart: () => resetW(), stepForward: () => step(1), clock: `t = ${hist.length}` } : undefined}
          onReset={() => {
            pb.setPlaying(false);
            setP({ ...DEFAULT, method: p.method, ...(tracing ? { feature: "linear", n: 30 } : {}) });
            select(0);
            setColumn(1);
            resetW();
          }}
          onRandomize={() => set({ seed: randomSeed() })}
          seed={[p.seed, (seed) => set({ seed })]}
          toggles={{ grid: [showGrid, setShowGrid], equations: [showEq, setShowEq] }}
          fullscreenRef={centerRef}
          canvasRef={ref}
          getState={() => ({
            ...p,
            mode: tracing ? "trace" : p.method,
            row: i,
            column: Math.min(column, F[0].length - 1),
            w: wCur,
            iterations: hist.length,
            trainAccuracy: trainAcc,
            testAccuracy: testAcc,
          })}
        />
      }
      below={
        iterative ? (
          <div className="lab-scroll py-2">
            {tracing && <Trace column={column} setColumn={setColumn} F={F} y={data.train.y} w={wCur} lambda={p.lambda} lr={p.lr} i={i} select={select} />}
            <h3 className="mb-2 font-mono text-[11px] uppercase tracking-[0.12em] text-muted">
              {t({ en: "Training objective per iteration", zh: "每次迭代的训练目标" })}
            </h3>
            <LineChart
              ariaLabel="Training objective per iteration"
              logY
              xLabel="t"
              series={[{ label: p.method === "svm" ? "hinge + L2" : "NLL + L2", values: hist, color: "gold" }]}
            />
            <div className="mt-2 text-[12px] text-ink-dim">
              <Tex
                math={
                  p.method === "svm"
                    ? "\\frac1n\\sum_i\\max(0, 1-\\tilde y_i w^\\top\\phi(x_i)) + \\tfrac\\lambda2w^\\top Dw"
                    : "\\frac1n\\sum_i[\\log(1+e^{z_i}) - y_iz_i] + \\tfrac\\lambda2w^\\top Dw"
                }
              />
            </div>
          </div>
        ) : tree && !tree.leaf ? (
          <p className="text-sm">
            {t(bi("Root gain", "根节点增益"))} · x{tree.feature + 1} ≤ {fmt(tree.threshold, 4)} · {tree.left.n}/{tree.n} + {tree.right.n}/{tree.n} · Δ ≈{" "}
            {fmt(tree.gain, 5)}
          </p>
        ) : undefined
      }
      learning={
        tree
          ? {
              ...classificationContent,
              math: [classificationContent.math[2], ...classificationContent.math.filter((_, k) => k !== 2)],
              code: [
                {
                  title: bi("Scan a sorted feature", "扫描已排序特征"),
                  python: `idx = np.argsort(x)
best = (0, None)
for i in range(min_leaf, len(x)-min_leaf+1):
    if x[idx[i-1]] == x[idx[i]]: continue
    left, right = y[idx[:i]], y[idx[i:]]
    gain = H(y) - (i*H(left)+(len(x)-i)*H(right))/len(x)
    if gain > best[0]:
        best = gain, (x[idx[i-1]]+x[idx[i]])/2`,
                },
                ...classificationContent.code,
              ],
            }
          : classificationContent
      }
    />
  );
}
