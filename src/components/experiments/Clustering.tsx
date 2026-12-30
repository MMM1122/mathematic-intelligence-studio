"use client";
import { changeQuery, useQuery } from "@/components/studio/query";
import { useMemo, useRef, useState } from "react";
import { useT } from "@/i18n";
import { getExperiment } from "@/data/experiment-registry";
import { clusteringContent } from "@/data/learning/clustering";
import { Workspace } from "@/components/studio/Workspace";
import { ExperimentControls, loadSavedParams, useSpaceToPlay } from "@/components/studio/ExperimentControls";
import { Btn, Note, Readout, Section, Segmented, Select, Slider } from "@/components/controls";
import { LineChart } from "@/components/visualizations/LineChart";
import { useCanvas, usePlayback } from "@/components/visualizations/useCanvas";
import { drawGrid, hexToRgb, label, makeView, readPalette, type Palette } from "@/lib/renderers/canvas";
import {
  agglomerative,
  assign,
  cutTree,
  inertia,
  initCentroids,
  kmeans,
  leafOrder,
  makeBlobs,
  randIndex,
  update,
  type InitMethod,
  type Linkage,
  type P2,
} from "@/lib/ml/clustering";
import { createRng, randomSeed } from "@/lib/math/random";
import { fmt } from "@/lib/math/numeric";

const meta = getExperiment("clustering")!;
const DOMAIN: [number, number, number, number] = [-3.4, 3.4, -2.6, 2.6];
const colorOf = (pal: Palette, j: number) => [pal.c2, pal.gold, pal.sage, pal.c3, pal.c5, pal.ink, pal.c4, pal.c1][j % 8];

interface Params {
  mode: "kmeans" | "hierarchical";
  n: number;
  blobs: number;
  spread: number;
  k: number;
  init: InitMethod;
  linkage: Linkage;
  seed: number;
}
const DEFAULT: Params = { mode: "kmeans", n: 150, blobs: 4, spread: 0.35, k: 4, init: "random-points", linkage: "average", seed: 2 };

interface KState {
  C: P2[];
  z: number[];
  phase: "assign" | "update";
  iter: number;
  trail: P2[][];
  history: number[];
  done: boolean;
  empty: number[];
}

export default function Clustering() {
  const t = useT();
  const query = useQuery();
  const [saved] = useState(() => loadSavedParams<Params & { steps: number }>("clustering"));
  const [params, setP] = useState<Params>(() => ({
    ...DEFAULT,
    seed: Number.isInteger(saved?.seed) ? saved!.seed! : 2,
    n: Number.isInteger(saved?.n) ? Math.max(20, Math.min(400, saved!.n!)) : 150,
    k: Number.isInteger(saved?.k) ? Math.max(1, Math.min(saved!.k!, 8)) : 4,
    blobs: Number.isInteger(saved?.blobs) ? Math.max(1, Math.min(saved!.blobs!, 8)) : 4,
    spread: typeof saved?.spread === "number" ? Math.max(0.05, Math.min(1.2, saved.spread)) : 0.35,
    init: saved?.init === "kmeans++" ? "kmeans++" : "random-points",
    linkage: saved?.linkage === "single" || saved?.linkage === "complete" ? saved.linkage : "average",
  }));
  const mode = saved ? saved.mode : query.get("mode");
  const p: Params = { ...params, mode: mode === "hierarchical" ? "hierarchical" : "kmeans" };
  const [showGrid, setShowGrid] = useState(false);
  const [showEq, setShowEq] = useState(true);
  const [showTrails, setShowTrails] = useState(true);
  const centerRef = useRef<HTMLDivElement>(null);
  const data = useMemo(() => makeBlobs(createRng(p.seed), p.n, p.blobs, p.spread), [p.seed, p.n, p.blobs, p.spread]);
  const start = (q: Params, X: P2[]): KState => {
    const C = initCentroids(X, q.k, q.init, createRng(q.seed * 7 + 1));
    const z = assign(X, C);
    return { C, z, phase: "update", iter: 0, trail: C.map((c) => [c]), history: [inertia(X, z, C)], done: false, empty: [] };
  };
  const [ks, setKs] = useState<KState>(() => {
    let s = start(p, data.X);
    const count = Number.isInteger(saved?.steps) ? Math.min(1000, saved!.steps!) : 0;
    for (let k = 0; k < count && !s.done; k++) s = advance(s);
    return s;
  });
  const [restarts, setRestarts] = useState<{ random: number[]; pp: number[] } | null>(null);
  const setAll = (q: Partial<Params>) => {
    if (q.mode) changeQuery({ mode: q.mode, load: "" });
    const np = { ...p, ...q };
    np.n = Math.round(Math.max(20, Math.min(np.n, np.mode === "hierarchical" ? 150 : 400)));
    np.k = Math.round(Math.max(1, Math.min(8, np.k)));
    np.blobs = Math.round(Math.max(1, Math.min(8, np.blobs)));
    setP(np);
    const nd =
      q.seed !== undefined || q.n !== undefined || q.blobs !== undefined || q.spread !== undefined
        ? makeBlobs(createRng(np.seed), np.n, np.blobs, np.spread)
        : data;
    setKs(start(np, nd.X));
    setRestarts(null);
  };

  function advance(s: KState): KState {
    if (s.done) return s;
    if (s.phase === "update") {
      const { C, empty } = update(data.X, s.z, s.C);
      return { ...s, C, empty, phase: "assign", trail: s.trail.map((tr, j) => [...tr, C[j]]), history: [...s.history, inertia(data.X, s.z, C)] };
    }
    const z = assign(data.X, s.C);
    const same = z.every((v, i) => v === s.z[i]);
    return { ...s, z, phase: "update", iter: s.iter + 1, done: same, history: [...s.history, inertia(data.X, z, s.C)] };
  }
  const stepK = () => setKs(advance);
  const pb = usePlayback(() => {
    if (ks.done || p.mode !== "kmeans") return false;
    stepK();
  }, 2);
  useSpaceToPlay(p.mode === "kmeans" ? pb.toggle : undefined);

  const merges = useMemo(() => (p.mode === "hierarchical" ? agglomerative(data.X, p.linkage) : []), [p.mode, data, p.linkage]);
  const hz = useMemo(() => (p.mode === "hierarchical" ? cutTree(data.X.length, merges, p.k) : []), [p.mode, merges, data, p.k]);
  const labels = p.mode === "kmeans" ? ks.z : hz;
  const ri = randIndex(labels, data.truth);

  const runRestarts = () => {
    const go = (m: InitMethod) => Array.from({ length: 50 }, (_, r) => kmeans(data.X, p.k, m, createRng(p.seed * 1000 + r)).inertia);
    setRestarts({ random: go("random-points"), pp: go("kmeans++") });
  };

  const { ref } = useCanvas((ctx, { w, h }) => {
    const pal = readPalette();
    const v = makeView(DOMAIN, w, h, true);
    if (p.mode === "kmeans") {
      // Voronoi regions of the current centres
      const cell = 6;
      const cols = Math.ceil(w / cell);
      const rows = Math.ceil(h / cell);
      const img = ctx.createImageData(cols, rows);
      const rgb = ks.C.map((_, j) => {
        const c = colorOf(pal, j);
        return c.startsWith("#") ? hexToRgb(c) : [128, 128, 128];
      });
      for (let r = 0; r < rows; r++)
        for (let c = 0; c < cols; c++) {
          const [x, y] = v.toWorld((c + 0.5) * cell, (r + 0.5) * cell);
          const j = assign([[x, y]], ks.C)[0];
          const k = 4 * (r * cols + c);
          img.data[k] = rgb[j][0];
          img.data[k + 1] = rgb[j][1];
          img.data[k + 2] = rgb[j][2];
          img.data[k + 3] = 34;
        }
      const off = document.createElement("canvas");
      off.width = cols;
      off.height = rows;
      off.getContext("2d")!.putImageData(img, 0, 0);
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(off, 0, 0, cols * cell, rows * cell);
    }
    if (showGrid) drawGrid(ctx, v, pal, { labels: true, axes: true });
    data.X.forEach((x, i) => {
      const [px, py] = v.toPx(x[0], x[1]);
      ctx.beginPath();
      ctx.arc(px, py, 3.6, 0, Math.PI * 2);
      ctx.fillStyle = colorOf(pal, labels[i] ?? 0);
      ctx.fill();
    });
    if (p.mode === "kmeans") {
      ks.C.forEach((c, j) => {
        if (showTrails && ks.trail[j].length > 1) {
          ctx.strokeStyle = pal.ink;
          ctx.lineWidth = 1;
          ctx.beginPath();
          ks.trail[j].forEach((q, i) => {
            const [px, py] = v.toPx(q[0], q[1]);
            if (i) ctx.lineTo(px, py);
            else ctx.moveTo(px, py);
          });
          ctx.stroke();
        }
        const [px, py] = v.toPx(c[0], c[1]);
        ctx.fillStyle = colorOf(pal, j);
        ctx.strokeStyle = pal.bg;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(px, py - 9);
        ctx.lineTo(px + 8, py + 6);
        ctx.lineTo(px - 8, py + 6);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      });
    }
    if (showEq) {
      if (p.mode === "kmeans")
        label(
          ctx,
          ks.done
            ? `converged after ${ks.iter} assignment steps   f = ${fmt(ks.history[ks.history.length - 1], 5)}`
            : `next: ${ks.phase === "update" ? "update step (move centres to means)" : "assignment step (nearest centre)"}   f = ${fmt(ks.history[ks.history.length - 1], 5)}`,
          [14, 22],
          pal.ink,
          13,
        );
      else label(ctx, `${p.linkage} linkage, dendrogram cut into k = ${p.k} clusters`, [14, 22], pal.ink, 13);
    }
  });

  const { ref: dendroRef } = useCanvas((ctx, { w, h }) => {
    if (p.mode !== "hierarchical" || !merges.length) return;
    const pal = readPalette();
    const n = data.X.length;
    const order = leafOrder(n, merges);
    const xOf = new Map<number, number>();
    order.forEach((leaf, i) => xOf.set(leaf, 20 + ((w - 40) * (i + 0.5)) / n));
    const H = merges[merges.length - 1].height || 1;
    const Y = (hh: number) => h - 20 - ((h - 34) * hh) / H;
    const yOf = new Map<number, number>();
    for (let i = 0; i < n; i++) yOf.set(i, Y(0));
    const cut = n - p.k - 1 >= 0 ? (merges[n - p.k - 1].height + (merges[n - p.k]?.height ?? H)) / 2 : 0;
    ctx.lineWidth = 1;
    merges.forEach((m, i) => {
      const node = n + i;
      const xa = xOf.get(m.a)!;
      const xb = xOf.get(m.b)!;
      const y = Y(m.height);
      ctx.strokeStyle = m.height <= cut ? colorOf(pal, hz[leafUnder(m.a, n, merges)] ?? 0) : pal.inkDim;
      ctx.beginPath();
      ctx.moveTo(xa, yOf.get(m.a)!);
      ctx.lineTo(xa, y);
      ctx.lineTo(xb, y);
      ctx.lineTo(xb, yOf.get(m.b)!);
      ctx.stroke();
      xOf.set(node, (xa + xb) / 2);
      yOf.set(node, y);
    });
    ctx.strokeStyle = pal.gold;
    ctx.setLineDash([5, 4]);
    ctx.beginPath();
    ctx.moveTo(10, Y(cut));
    ctx.lineTo(w - 10, Y(cut));
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = pal.muted;
    ctx.font = "10px var(--font-jetbrains)";
    ctx.fillText(`merge height (${p.linkage} linkage); dashed line = cut for k = ${p.k}`, 20, 12);
  });

  return (
    <Workspace
      meta={meta}
      target={"clustering:" + p.mode}
      centerRef={centerRef}
      center={<canvas ref={ref} className="h-full w-full" role="img" aria-label="Clustered points with centres and regions" />}
      right={
        <>
          <Section title={t({ en: "Algorithm", zh: "算法" })}>
            <Segmented
              ariaLabel="Algorithm"
              value={p.mode}
              options={[
                { value: "kmeans", label: "k-means" },
                { value: "hierarchical", label: t({ en: "Hierarchical", zh: "层次聚类" }) },
              ]}
              onChange={(mode) => setAll({ mode })}
            />
            <Slider label="k" value={p.k} min={1} max={8} step={1} onChange={(k) => setAll({ k })} />
            {p.mode === "kmeans" ? (
              <Select
                label={t({ en: "Initialisation", zh: "初始化" })}
                value={p.init}
                options={[
                  { value: "random-points", label: t({ en: "k random data points", zh: "随机选 k 个数据点" }) },
                  { value: "kmeans++", label: "k-means++" },
                ]}
                onChange={(init) => setAll({ init })}
              />
            ) : (
              <Select
                label={t({ en: "Linkage", zh: "链接" })}
                value={p.linkage}
                options={[
                  { value: "single", label: "single" },
                  { value: "complete", label: "complete" },
                  { value: "average", label: "average" },
                ]}
                onChange={(linkage) => setAll({ linkage })}
              />
            )}
          </Section>
          <Section title={t({ en: "Data", zh: "数据" })}>
            <Slider
              label={t({ en: "Points", zh: "点数" })}
              value={p.n}
              min={20}
              max={p.mode === "hierarchical" ? 150 : 400}
              step={10}
              onChange={(n) => setAll({ n })}
            />
            <Slider label={t({ en: "True blobs", zh: "真实团块数" })} value={p.blobs} min={1} max={8} step={1} onChange={(blobs) => setAll({ blobs })} />
            <Slider
              label={t({ en: "Spread", zh: "离散度" })}
              value={p.spread}
              min={0.05}
              max={1.2}
              step={0.01}
              onChange={(spread) => setAll({ spread })}
            />
          </Section>
          <Section title={t({ en: "Numbers", zh: "数值" })}>
            <Readout
              rows={[
                [t({ en: "objective Σ‖x − c‖²", zh: "目标 Σ‖x − c‖²" }), p.mode === "kmeans" ? fmt(ks.history[ks.history.length - 1], 5) : "—"],
                [t({ en: "assignment steps", zh: "分配步数" }), p.mode === "kmeans" ? ks.iter : "—"],
                [t({ en: "Rand index vs generating blobs", zh: "与生成团块的 Rand 指数" }), fmt(ri, 4)],
              ]}
            />
            {ks.empty.length > 0 && p.mode === "kmeans" && (
              <Note tone="warn">
                {t({
                  en: `Empty cluster(s): ${ks.empty.join(", ")}. Their centres were left where they were.`,
                  zh: `空簇：${ks.empty.join(", ")}，其中心保持不动。`,
                })}
              </Note>
            )}
            <Note>
              {t({
                en: "The Rand index uses the labels that generated the data, which a real clustering problem would not have.",
                zh: "Rand 指数使用生成数据的标签，而真实聚类问题中没有这些标签。",
              })}
            </Note>
          </Section>
          {p.mode === "kmeans" && (
            <Section title={t({ en: "Local optima", zh: "局部最优" })}>
              <Btn variant="outline" onClick={runRestarts}>
                {t({ en: "Run 50 restarts of each initialisation", zh: "每种初始化各运行 50 次" })}
              </Btn>
              {restarts && (
                <Readout
                  rows={[
                    [t({ en: "best objective found", zh: "找到的最优目标" }), fmt(Math.min(...restarts.random, ...restarts.pp), 5)],
                    [
                      t({ en: "random: runs within 1% of best", zh: "随机：距最优 1% 内的次数" }),
                      restarts.random.filter((v) => v <= 1.01 * Math.min(...restarts.random, ...restarts.pp)).length + " / 50",
                    ],
                    [
                      "k-means++: " + t({ en: "runs within 1% of best", zh: "距最优 1% 内的次数" }),
                      restarts.pp.filter((v) => v <= 1.01 * Math.min(...restarts.random, ...restarts.pp)).length + " / 50",
                    ],
                  ]}
                />
              )}
              {restarts && (
                <Note>{t({ en: "The best value found is not proven to be the global minimum.", zh: "找到的最优值并未被证明是全局最小。" })}</Note>
              )}
            </Section>
          )}
        </>
      }
      controls={
        <ExperimentControls
          experimentId="clustering"
          title={t(meta.title)}
          playback={
            p.mode === "kmeans"
              ? { ...pb, restart: () => setKs(start(p, data.X)), stepForward: stepK, clock: ks.done ? "converged" : `step ${ks.history.length - 1}` }
              : undefined
          }
          onReset={() => setAll(DEFAULT)}
          onRandomize={() => setAll({ seed: randomSeed() })}
          seed={[p.seed, (seed) => setAll({ seed })]}
          toggles={{
            grid: [showGrid, setShowGrid],
            equations: [showEq, setShowEq],
            ...(p.mode === "kmeans" ? { trails: [showTrails, setShowTrails] as [boolean, (v: boolean) => void] } : {}),
          }}
          fullscreenRef={centerRef}
          canvasRef={ref}
          getState={() => ({
            ...p,
            steps: ks.history.length - 1,
            labels,
            objective: p.mode === "kmeans" ? ks.history[ks.history.length - 1] : undefined,
            restarts,
          })}
        />
      }
      below={
        <div className="grid gap-6 px-4 py-5 lg:grid-cols-2">
          {p.mode === "kmeans" ? (
            <div>
              <h3 className="mb-2 font-mono text-[11px] uppercase tracking-[0.12em] text-muted">
                {t({ en: "Objective after each half-step", zh: "每个半步后的目标值" })}
              </h3>
              <LineChart
                ariaLabel="k-means objective per half-step"
                xLabel={t({ en: "half-step", zh: "半步" })}
                series={[{ label: "f(z, C)", values: ks.history, color: "gold", points: true }]}
              />
            </div>
          ) : (
            <div className="lg:col-span-2">
              <h3 className="mb-2 font-mono text-[11px] uppercase tracking-[0.12em] text-muted">{t({ en: "Dendrogram", zh: "树状图" })}</h3>
              <canvas ref={dendroRef} className="h-[240px] w-full" role="img" aria-label="Dendrogram of merges" />
            </div>
          )}
          {p.mode === "kmeans" && restarts && (
            <div>
              <h3 className="mb-2 font-mono text-[11px] uppercase tracking-[0.12em] text-muted">
                {t({ en: "Final objective of 50 restarts (sorted)", zh: "50 次重启的最终目标（排序）" })}
              </h3>
              <LineChart
                ariaLabel="Sorted final objectives for random and k-means++ initialisation"
                xLabel={t({ en: "run (sorted)", zh: "运行（排序）" })}
                series={[
                  { label: "random", values: [...restarts.random].sort((a, b) => a - b), color: "c2", points: true },
                  { label: "k-means++", values: [...restarts.pp].sort((a, b) => a - b), color: "gold", points: true },
                ]}
              />
            </div>
          )}
        </div>
      }
      learning={clusteringContent}
    />
  );
}

/** Any leaf under a dendrogram node (used to colour a sub-tree by its cluster). */
function leafUnder(node: number, n: number, merges: { a: number; b: number }[]): number {
  let x = node;
  while (x >= n) x = merges[x - n].a;
  return x;
}
