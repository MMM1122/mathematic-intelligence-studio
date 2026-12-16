"use client";
import { useMemo, useRef, useState } from "react";
import { useT } from "@/i18n";
import { getExperiment } from "@/data/experiment-registry";
import { neuralContent } from "@/data/learning/neural-networks";
import { Workspace } from "@/components/studio/Workspace";
import { ExperimentControls, loadSavedParams, useSpaceToPlay } from "@/components/studio/ExperimentControls";
import { Note, Readout, Section, Segmented, Select, Slider } from "@/components/controls";
import { LineChart } from "@/components/visualizations/LineChart";
import { useCanvas, usePlayback } from "@/components/visualizations/useCanvas";
import { drawGrid, label, makeView, readPalette, hexToRgb } from "@/lib/renderers/canvas";
import { drawLabelledPoints, drawProbabilityField } from "@/lib/renderers/field2d";
import { accuracy, makeDataset, type DatasetId } from "@/lib/ml/classification";
import { ACT, backward, batchGrad, forward, initNet, paramCount, predict, sgdStep, type Activation, type Net } from "@/lib/ml/neural-net";
import { createRng, randomSeed } from "@/lib/math/random";
import { fmt } from "@/lib/math/numeric";

const meta = getExperiment("neural-networks")!;
const DOMAIN: [number, number, number, number] = [-3, 3, -2.4, 2.4];

interface Params {
  dataset: DatasetId;
  hidden: number;
  width: number;
  act: Activation;
  lr: number;
  lambda: number;
  seed: number;
}
const DEFAULT: Params = { dataset: "circles", hidden: 2, width: 6, act: "tanh", lr: 0.3, lambda: 0, seed: 1 };

export default function NeuralNetwork() {
  const t = useT();
  const [p, setP] = useState<Params>(() => ({ ...DEFAULT, ...loadSavedParams<Params>("neural-networks") }));
  const sizes = useMemo(() => [2, ...new Array(p.hidden).fill(p.width), 1], [p.hidden, p.width]);
  const data = useMemo(() => makeDataset(p.dataset, 200, 0.05, createRng(p.seed + 11)), [p.dataset, p.seed]);
  const fresh = (q: Params) => initNet([2, ...new Array(q.hidden).fill(q.width), 1], q.act, createRng(q.seed));
  const [net, setNet] = useState<Net>(() => fresh(p));
  const [loss, setLoss] = useState<number[]>([]);
  const [gradHist, setGradHist] = useState<number[][]>([]);
  const [probe, setProbe] = useState<[number, number]>([0.8, 0.4]);
  const [view, setView] = useState<"forward" | "backward">("forward");
  const [showGrid, setShowGrid] = useState(false);
  const [showEq, setShowEq] = useState(true);
  const centerRef = useRef<HTMLDivElement>(null);

  const set = (q: Partial<Params>) => {
    const np = { ...p, ...q };
    setP(np);
    setNet(fresh(np));
    setLoss([]);
    setGradHist([]);
  };
  const train = (k: number) => {
    let n = net;
    const ls: number[] = [];
    const gs: number[][] = [];
    for (let i = 0; i < k; i++) {
      const g = batchGrad(n, data.X, data.y, p.lambda);
      ls.push(g.loss);
      gs.push(g.layerGradNorm);
      n = sgdStep(n, g, p.lr);
    }
    setNet(n);
    setLoss((l) => [...l, ...ls].slice(-4000));
    setGradHist((h) => [...h, ...gs].slice(-4000));
  };
  const pb = usePlayback((k) => train(k), 30, 4);
  useSpaceToPlay(pb.toggle);

  const acc = accuracy(data.X.map((x) => (predict(net, x) >= 0.5 ? 1 : 0)), data.y);
  const tr = forward(net, probe);
  const bw = backward(net, tr, 1);

  const { ref } = useCanvas((ctx, { w, h }) => {
    const pal = readPalette();
    const v = makeView(DOMAIN, w, h, true);
    drawProbabilityField(ctx, v, pal, (x, y) => predict(net, [x, y]), 7);
    if (showGrid) drawGrid(ctx, v, pal, { labels: true, axes: true });
    drawLabelledPoints(ctx, v, pal, data.X, data.y);
    const [px, py] = v.toPx(probe[0], probe[1]);
    ctx.strokeStyle = pal.ink;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(px - 8, py);
    ctx.lineTo(px + 8, py);
    ctx.moveTo(px, py - 8);
    ctx.lineTo(px, py + 8);
    ctx.stroke();
    if (showEq) {
      label(ctx, `${sizes.join(" → ")} network, ${p.act} hidden units, ${paramCount(net)} parameters, step ${loss.length}`, [14, 22], pal.ink, 13);
      label(ctx, `click to move the probe ✛  —  P(y=1 | probe) = ${fmt(tr.a[tr.a.length - 1][0], 4)}`, [14, 42], pal.inkDim, 12);
    }
  });

  const onClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    const v = makeView(DOMAIN, r.width, r.height, true);
    setProbe(v.toWorld(e.clientX - r.left, e.clientY - r.top));
  };

  // network diagram
  const { ref: diagramRef } = useCanvas((ctx, { w, h }) => {
    const pal = readPalette();
    const L = sizes.length;
    const pos = sizes.map((n, l) => Array.from({ length: n }, (_, j) => [24 + ((w - 48) * l) / (L - 1), n === 1 ? h / 2 : 18 + ((h - 36) * j) / (n - 1)] as [number, number]));
    const maxW = Math.max(1e-6, ...net.layers.flatMap((Ly) => Ly.W.flat().map(Math.abs)));
    net.layers.forEach((Ly, l) =>
      Ly.W.forEach((row, j) =>
        row.forEach((wv, i) => {
          ctx.strokeStyle = wv >= 0 ? pal.gold : pal.c2;
          ctx.globalAlpha = 0.15 + 0.75 * (Math.abs(wv) / maxW);
          ctx.lineWidth = 0.5 + 2.5 * (Math.abs(wv) / maxW);
          ctx.beginPath();
          ctx.moveTo(...pos[l][i]);
          ctx.lineTo(...pos[l + 1][j]);
          ctx.stroke();
        }),
      ),
    );
    ctx.globalAlpha = 1;
    const values = view === "forward" ? tr.a : [probe, ...bw.delta];
    const scale = view === "forward" ? 1 : Math.max(1e-12, ...bw.delta.flat().map(Math.abs));
    sizes.forEach((n, l) =>
      pos[l].forEach(([x, y], j) => {
        const val = values[l]?.[j] ?? 0;
        const s = view === "forward" ? Math.max(-1, Math.min(1, l === L - 1 ? 2 * val - 1 : val)) : val / scale;
        const base = s >= 0 ? pal.gold : pal.c2;
        const rgb = base.startsWith("#") ? hexToRgb(base) : [200, 180, 120];
        ctx.fillStyle = `rgba(${rgb[0]},${rgb[1]},${rgb[2]},${0.15 + 0.85 * Math.min(1, Math.abs(s))})`;
        ctx.strokeStyle = pal.ink;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(x, y, 9, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        if (l === 0 && view === "backward") return;
        ctx.fillStyle = pal.inkDim;
        ctx.font = "9px var(--font-jetbrains)";
        ctx.fillText(fmt(val, 2), x + 11, y + 3);
      }),
    );
  });

  const { ref: tilesRef } = useCanvas((ctx, { w, h }) => {
    const pal = readPalette();
    const units = net.layers[0].W.length;
    const cols = Math.min(units, 6);
    const rows = Math.ceil(units / cols);
    const tw = w / cols;
    const th = Math.min(h / rows, tw * 0.8);
    const g = pal.gold.startsWith("#") ? hexToRgb(pal.gold) : [214, 183, 122];
    const b = pal.c2.startsWith("#") ? hexToRgb(pal.c2) : [143, 184, 201];
    const R = 40;
    for (let u = 0; u < units; u++) {
      const ox = (u % cols) * tw;
      const oy = Math.floor(u / cols) * th;
      const img = ctx.createImageData(R, Math.round(R * 0.8));
      for (let r = 0; r < img.height; r++)
        for (let c = 0; c < R; c++) {
          const x = DOMAIN[0] + ((DOMAIN[1] - DOMAIN[0]) * c) / (R - 1);
          const y = DOMAIN[3] - ((DOMAIN[3] - DOMAIN[2]) * r) / (img.height - 1);
          const L0 = net.layers[0];
          const a = ACT[net.act].f(L0.W[u][0] * x + L0.W[u][1] * y + L0.b[u]);
          const s = net.act === "tanh" ? a : net.act === "sigmoid" ? 2 * a - 1 : Math.min(1, a / 2);
          const col = s >= 0 ? g : b;
          const k = 4 * (r * R + c);
          img.data[k] = col[0];
          img.data[k + 1] = col[1];
          img.data[k + 2] = col[2];
          img.data[k + 3] = Math.round(255 * Math.min(1, Math.abs(s)));
        }
      const off = document.createElement("canvas");
      off.width = R;
      off.height = img.height;
      off.getContext("2d")!.putImageData(img, 0, 0);
      ctx.imageSmoothingEnabled = true;
      ctx.drawImage(off, ox + 3, oy + 3, tw - 6, th - 6);
      ctx.fillStyle = pal.ink;
      ctx.font = "10px var(--font-jetbrains)";
      ctx.fillText(`h${u + 1}`, ox + 6, oy + 14);
    }
  });

  const actPlot = useMemo(() => {
    const xs = Array.from({ length: 121 }, (_, i) => -6 + i * 0.1);
    return { xs, f: xs.map(ACT[p.act].f), df: xs.map(ACT[p.act].df) };
  }, [p.act]);

  const layerSeries = sizes.slice(1).map((_, l) => ({ label: l === sizes.length - 2 ? "output W" : `W${l + 1}`, values: gradHist.map((g) => g[l]), color: (["c2", "sage", "c3", "c5", "gold"] as const)[Math.min(l, 4)] }));

  return (
    <Workspace
      meta={meta}
      centerRef={centerRef}
      center={<canvas ref={ref} onClick={onClick} className="h-full w-full cursor-crosshair" role="img" aria-label="Neural network decision regions; click to move the probe point" />}
      right={
        <>
          <Section title={t({ en: "Architecture", zh: "结构" })}>
            <Select label={t({ en: "Dataset", zh: "数据集" })} value={p.dataset} options={[{ value: "blobs", label: "blobs" }, { value: "moons", label: "moons" }, { value: "circles", label: "circles" }, { value: "xor", label: "XOR" }]} onChange={(dataset) => set({ dataset })} />
            <Slider label={t({ en: "Hidden layers", zh: "隐藏层数" })} value={p.hidden} min={1} max={4} step={1} onChange={(hidden) => set({ hidden })} />
            <Slider label={t({ en: "Units per layer", zh: "每层单元" })} value={p.width} min={2} max={12} step={1} onChange={(width) => set({ width })} />
            <Select label={t({ en: "Activation h", zh: "激活函数 h" })} value={p.act} options={[{ value: "tanh", label: "tanh" }, { value: "relu", label: "ReLU" }, { value: "sigmoid", label: "sigmoid" }]} onChange={(act) => set({ act })} />
          </Section>
          <Section title={t({ en: "Training (full-batch gradient descent)", zh: "训练（全批量梯度下降）" })}>
            <Slider label="\eta" tex value={p.lr} min={0.01} max={2} step={0.01} onChange={(lr) => setP((o) => ({ ...o, lr }))} />
            <Slider label={t({ en: "Weight decay λ", zh: "权重衰减 λ" })} value={p.lambda} min={0} max={0.05} step={0.0005} onChange={(lambda) => setP((o) => ({ ...o, lambda }))} />
            <Readout
              rows={[
                [t({ en: "cross-entropy", zh: "交叉熵" }), loss.length ? fmt(loss[loss.length - 1], 5) : "—"],
                [t({ en: "training accuracy", zh: "训练准确率" }), `${fmt(acc * 100, 4)}%`],
                [t({ en: "parameters", zh: "参数" }), paramCount(net)],
              ]}
            />
            <Note>{t({ en: "Accuracy is on the training points only; see the Generalization Lab for held-out evaluation.", zh: "准确率只在训练点上计算；留出评估见泛化实验室。" })}</Note>
          </Section>
          <Section title={t({ en: "Computational graph at the probe", zh: "探针处的计算图" })} aside={<Segmented ariaLabel="Pass" value={view} options={[{ value: "forward", label: t({ en: "forward a", zh: "前向 a" }) }, { value: "backward", label: t({ en: "backward δ", zh: "反向 δ" }) }]} onChange={setView} />}>
            <canvas ref={diagramRef} className="h-[220px] w-full" role="img" aria-label="Network diagram with activations or backpropagated errors" />
            <Note>
              {view === "forward"
                ? t({ en: "Node colour and number: activation a at the probe. Edge width ∝ |w|; gold positive, blue negative.", zh: "节点颜色与数字：探针处的激活 a。边宽 ∝ |w|；金色为正，蓝色为负。" })
                : t({ en: "δ = ∂L/∂z for the probe if its label were y = 1. Colours are scaled to the largest |δ| shown.", zh: "δ = ∂L/∂z（假设探针标签 y = 1）。颜色按显示的最大 |δ| 缩放。" })}
            </Note>
          </Section>
        </>
      }
      controls={
        <ExperimentControls
          experimentId="neural-networks"
          title={t(meta.title)}
          playback={{ ...pb, restart: () => set({}), stepForward: () => train(1), clock: `step ${loss.length}` }}
          onReset={() => set(DEFAULT)}
          onRandomize={() => set({ seed: randomSeed() })}
          seed={[p.seed, (seed) => set({ seed })]}
          toggles={{ grid: [showGrid, setShowGrid], equations: [showEq, setShowEq] }}
          fullscreenRef={centerRef}
          canvasRef={ref}
          getState={() => ({ ...p, sizes, steps: loss.length, loss: loss[loss.length - 1], trainingAccuracy: acc, weights: net.layers })}
        />
      }
      below={
        <div className="grid gap-6 px-4 py-5 lg:grid-cols-2">
          <div>
            <h3 className="mb-2 font-mono text-[11px] uppercase tracking-[0.12em] text-muted">{t({ en: "Loss per step", zh: "每步损失" })}</h3>
            <LineChart ariaLabel="Cross-entropy loss per step" logY xLabel="step" series={[{ label: "cross-entropy", values: loss, color: "gold" }]} />
            <h3 className="mb-2 mt-5 font-mono text-[11px] uppercase tracking-[0.12em] text-muted">{t({ en: "Gradient norm per layer ‖∂L/∂W‖", zh: "逐层梯度范数 ‖∂L/∂W‖" })}</h3>
            <LineChart ariaLabel="Gradient norm of each layer per step" logY xLabel="step" series={layerSeries} />
          </div>
          <div>
            <h3 className="mb-2 font-mono text-[11px] uppercase tracking-[0.12em] text-muted">{t({ en: "What each first-layer unit computes", zh: "第一层每个单元计算的内容" })}</h3>
            <canvas ref={tilesRef} className="h-[200px] w-full" role="img" aria-label="Activation maps of the first hidden layer units" />
            <h3 className="mb-2 mt-5 font-mono text-[11px] uppercase tracking-[0.12em] text-muted">
              {p.act} {t({ en: "and its derivative", zh: "及其导数" })}
            </h3>
            <LineChart ariaLabel="Activation function and derivative" xLabel="z" series={[{ label: "h(z)", xs: actPlot.xs, values: actPlot.f, color: "gold" }, { label: "h′(z)", xs: actPlot.xs, values: actPlot.df, color: "c2", dash: [4, 3] }]} />
          </div>
        </div>
      }
      learning={neuralContent}
    />
  );
}
