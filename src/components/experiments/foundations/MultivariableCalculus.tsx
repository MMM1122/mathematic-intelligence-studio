"use client";
import { useMemo, useRef, useState } from "react";
import { useT } from "@/i18n";
import { getExperiment } from "@/data/experiment-registry";
import { multivarContent } from "@/data/learning/foundations2";
import { Workspace } from "@/components/studio/Workspace";
import { ExperimentControls, loadSavedParams, useSpaceToPlay } from "@/components/studio/ExperimentControls";
import { Note, Readout, Section, Segmented, Select, Slider } from "@/components/controls";
import { Tex } from "@/components/learning/Tex";
import { LineChart } from "@/components/visualizations/LineChart";
import { useCanvas, usePlayback } from "@/components/visualizations/useCanvas";
import { arrow, contourSegments, dot, drawGrid, label, makeView, polyline, readPalette, withAlpha } from "@/lib/renderers/canvas";
import { FIELDS, MAPS, PATHS, chainRuleDerivative, classifyHessian, fdGrad, fdJacobian, quadraticModel, symEig, type V2 } from "@/lib/math/multivariable";
import { fmt, linspace } from "@/lib/math/numeric";

const meta = getExperiment("multivariable-calculus")!;
type Tab = "gradient" | "jacobian" | "chain";
interface Params { tab: Tab; field: string; map: string; path: string; pt: V2; uv: V2; showModel: boolean }
const DEFAULT: Params = { tab: "gradient", field: "quartic", map: "swirl", path: "circle", pt: [0.8, 0.6], uv: [0.6, 0.4], showModel: true };

export default function MultivariableCalculus() {
  const t = useT();
  const [p, setP] = useState<Params>(() => ({ ...DEFAULT, ...loadSavedParams<Params>("multivariable-calculus") }));
  const [time, setTime] = useState(0.6);
  const [showGrid, setShowGrid] = useState(true);
  const [showEq, setShowEq] = useState(true);
  const [showTrails, setShowTrails] = useState(true);
  const centerRef = useRef<HTMLDivElement>(null);
  const set = (q: Partial<Params>) => setP((o) => ({ ...o, ...q }));
  const F = FIELDS[p.field];
  const M = MAPS[p.map];
  const P = PATHS[p.path];
  const pb = usePlayback((n) => setTime((x) => x + n / 60), 60);
  useSpaceToPlay(pb.toggle);
  const T = p.path === "line" ? 6 : 2 * Math.PI;
  const tt = p.path === "line" ? time % T : time % T;

  const levels = useMemo(() => {
    const vals: number[] = [];
    const [x0, x1, y0, y1] = F.domain;
    for (let i = 0; i <= 30; i++) for (let j = 0; j <= 30; j++) vals.push(F.f(x0 + ((x1 - x0) * i) / 30, y0 + ((y1 - y0) * j) / 30));
    vals.sort((a, b) => a - b);
    return Array.from({ length: 14 }, (_, k) => vals[Math.floor(((k + 0.5) / 14) * (vals.length - 1))]);
  }, [F]);
  const contours = useMemo(() => contourSegments(F.f, F.domain, 90, 90, levels), [F, levels]);

  const g = F.grad(p.pt[0], p.pt[1]);
  const gf = fdGrad(F.f, p.pt[0], p.pt[1]);
  const H = F.hess(p.pt[0], p.pt[1]);
  const ev = symEig(H);
  const kind = classifyHessian(H);
  const J = M.J(p.uv[0], p.uv[1]);
  const Jf = fdJacobian(M.g, p.uv[0], p.uv[1]);
  const detJ = J[0][0] * J[1][1] - J[0][1] * J[1][0];

  const chainSeries = useMemo(() => {
    const ts = linspace(0, T, 240);
    const comp = ts.map((s) => F.f(...P.p(s)));
    const chain = ts.map((s) => chainRuleDerivative(F, P, s));
    const h = 1e-5;
    const numeric = ts.map((s) => (F.f(...P.p(s + h)) - F.f(...P.p(s - h))) / (2 * h));
    return { ts, comp, chain, numeric };
  }, [F, P, T]);

  const { ref } = useCanvas((ctx, { w, h }) => {
    const pal = readPalette();
    if (p.tab === "jacobian") {
      const dom = M.domain;
      // image of the (u, v) grid under g
      const imgDom: [number, number, number, number] = p.map === "polar" ? [-2.5, 2.5, -2.5, 2.5] : p.map === "square" ? [-2.2, 2.2, -2.2, 2.2] : [-2.6, 2.6, -2.6, 2.6];
      const vw = makeView(imgDom, w, h, true);
      if (showGrid) drawGrid(ctx, vw, pal, { labels: true });
      const gl = withAlpha(pal.sage.startsWith("#") ? pal.sage : "#A8C3AE", 0.45);
      for (let i = 0; i <= 12; i++) {
        const u = dom[0] + ((dom[1] - dom[0]) * i) / 12;
        const v = dom[2] + ((dom[3] - dom[2]) * i) / 12;
        polyline(ctx, linspace(dom[2], dom[3], 60).map((s) => { const q = M.g(u, s); return vw.toPx(q[0], q[1]); }), gl, 1);
        polyline(ctx, linspace(dom[0], dom[1], 60).map((s) => { const q = M.g(s, v); return vw.toPx(q[0], q[1]); }), gl, 1);
      }
      // a small square at (u, v): true image vs Jacobian prediction
      const e = (dom[1] - dom[0]) / 12;
      const corners: V2[] = [[0, 0], [e, 0], [e, e], [0, e]];
      const trueImg = corners.map(([a, b]) => { const q = M.g(p.uv[0] + a, p.uv[1] + b); return vw.toPx(q[0], q[1]); });
      const base = M.g(p.uv[0], p.uv[1]);
      const lin = corners.map(([a, b]) => vw.toPx(base[0] + J[0][0] * a + J[0][1] * b, base[1] + J[1][0] * a + J[1][1] * b));
      ctx.fillStyle = withAlpha(pal.gold.startsWith("#") ? pal.gold : "#D6B77A", 0.35);
      ctx.beginPath();
      trueImg.forEach((q, i) => (i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1])));
      ctx.closePath();
      ctx.fill();
      polyline(ctx, [...lin, lin[0]], pal.c3, 1.8, [4, 3]);
      arrow(ctx, vw.toPx(base[0], base[1]), vw.toPx(base[0] + J[0][0] * e * 2, base[1] + J[1][0] * e * 2), pal.c2, 2.2);
      arrow(ctx, vw.toPx(base[0], base[1]), vw.toPx(base[0] + J[0][1] * e * 2, base[1] + J[1][1] * e * 2), pal.c3, 2.2);
      if (showEq) {
        label(ctx, `J columns: ∂g/∂u (blue), ∂g/∂v (rose).  det J = ${fmt(detJ, 4)}`, [14, 22], pal.ink, 13);
        label(ctx, t({ en: "gold: true image of a small square   dashed: Jacobian (linear) prediction", zh: "金色：小正方形的真实像   虚线：雅可比（线性）预测" }), [14, 42], pal.inkDim, 12);
      }
      return;
    }
    const vw = makeView(F.domain, w, h, true);
    if (showGrid) drawGrid(ctx, vw, pal, { labels: true });
    contours.forEach((c, k) => {
      ctx.strokeStyle = withAlpha(pal.sage.startsWith("#") ? pal.sage : "#A8C3AE", 0.25 + (0.5 * k) / contours.length);
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (const [a, b, c2, d] of c.segs) {
        const A = vw.toPx(a, b), B = vw.toPx(c2, d);
        ctx.moveTo(A[0], A[1]);
        ctx.lineTo(B[0], B[1]);
      }
      ctx.stroke();
    });
    if (p.tab === "gradient") {
      // gradient field
      if (showTrails)
        for (let i = 0; i <= 14; i++)
          for (let j = 0; j <= 14; j++) {
            const x = F.domain[0] + ((F.domain[1] - F.domain[0]) * i) / 14, y = F.domain[2] + ((F.domain[3] - F.domain[2]) * j) / 14;
            const q = F.grad(x, y), n = Math.hypot(...q) || 1;
            const L = 0.18 * Math.min(1, n);
            arrow(ctx, vw.toPx(x, y), vw.toPx(x + (L * q[0]) / n, y + (L * q[1]) / n), withAlpha(pal.inkDim.startsWith("#") ? pal.inkDim : "#999", 0.5), 1, 4);
          }
      if (p.showModel) {
        const mc = contourSegments((x, y) => quadraticModel(F, p.pt, [x, y]), F.domain, 60, 60, levels);
        ctx.strokeStyle = withAlpha(pal.c3.startsWith("#") ? pal.c3 : "#c98f8f", 0.6);
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        for (const c of mc) for (const [a, b, c2, d] of c.segs) {
          if (Math.hypot(a - p.pt[0], b - p.pt[1]) > 1.4) continue;
          const A = vw.toPx(a, b), B = vw.toPx(c2, d);
          ctx.moveTo(A[0], A[1]);
          ctx.lineTo(B[0], B[1]);
        }
        ctx.stroke();
        ctx.setLineDash([]);
      }
      // Hessian eigen-directions
      const a = (H[0][0] - H[1][1]) / 2, b = H[0][1];
      const th = 0.5 * Math.atan2(2 * b, 2 * a);
      const dirs: V2[] = [[Math.cos(th), Math.sin(th)], [-Math.sin(th), Math.cos(th)]];
      dirs.forEach((d) => polyline(ctx, [vw.toPx(p.pt[0] - 0.7 * d[0], p.pt[1] - 0.7 * d[1]), vw.toPx(p.pt[0] + 0.7 * d[0], p.pt[1] + 0.7 * d[1])], pal.c5, 1.5));
      const n = Math.hypot(...g);
      const s = n > 0 ? Math.min(1.5, 0.5 * n) / n : 0;
      arrow(ctx, vw.toPx(...p.pt), vw.toPx(p.pt[0] + g[0] * s, p.pt[1] + g[1] * s), pal.gold, 3);
      dot(ctx, vw.toPx(...p.pt), 5, pal.ink, pal.bg);
      if (showEq) label(ctx, `∇f = (${fmt(g[0], 3)}, ${fmt(g[1], 3)})   Hessian eigenvalues ${fmt(ev[0], 3)}, ${fmt(ev[1], 3)} → ${kind}`, [14, 22], pal.ink, 13);
      return;
    }
    // chain rule: path over the landscape
    polyline(ctx, linspace(0, T, 300).map((s) => vw.toPx(...P.p(s))), pal.c2, 2);
    const q = P.p(tt), d = P.dp(tt), gg = F.grad(q[0], q[1]);
    arrow(ctx, vw.toPx(...q), vw.toPx(q[0] + 0.4 * d[0], q[1] + 0.4 * d[1]), pal.c2, 2.5);
    const gn = Math.hypot(...gg) || 1;
    arrow(ctx, vw.toPx(...q), vw.toPx(q[0] + (0.8 * gg[0]) / Math.max(1, gn), q[1] + (0.8 * gg[1]) / Math.max(1, gn)), pal.gold, 2.5);
    dot(ctx, vw.toPx(...q), 6, pal.ink, pal.bg);
    if (showEq) label(ctx, `d/dt f(p(t)) = ∇f·p′(t) = ${fmt(chainRuleDerivative(F, P, tt), 4)}   (t = ${tt.toFixed(2)})`, [14, 22], pal.ink, 13);
  });

  const onPointer = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (e.type === "pointermove" && e.buttons !== 1) return;
    const rc = e.currentTarget.getBoundingClientRect();
    if (p.tab === "gradient") {
      const vw = makeView(F.domain, rc.width, rc.height, true);
      const [x, y] = vw.toWorld(e.clientX - rc.left, e.clientY - rc.top);
      set({ pt: [Number(x.toFixed(2)), Number(y.toFixed(2))] });
    }
  };

  const panel = (
    <>
      <Section title={t({ en: "View", zh: "视图" })}>
        <Segmented ariaLabel="Tab" value={p.tab} options={[
          { value: "gradient", label: t({ en: "Gradient & Hessian", zh: "梯度与黑塞" }) },
          { value: "jacobian", label: t({ en: "Jacobian", zh: "雅可比" }) },
          { value: "chain", label: t({ en: "Chain rule", zh: "链式法则" }) },
        ]} onChange={(tab) => set({ tab })} />
      </Section>
      {p.tab !== "jacobian" ? (
        <Section title={t({ en: "Function", zh: "函数" })}>
          <Select label="f" value={p.field} options={Object.keys(FIELDS).map((k) => ({ value: k, label: k }))} onChange={(field) => set({ field })} />
          <div className="text-[13px]"><Tex math={F.tex} /></div>
        </Section>
      ) : (
        <Section title={t({ en: "Map g", zh: "映射 g" })}>
          <Select label="g" value={p.map} options={Object.keys(MAPS).map((k) => ({ value: k, label: k }))} onChange={(map) => set({ map, uv: [(MAPS[map].domain[0] + MAPS[map].domain[1]) / 2 + 0.2, (MAPS[map].domain[2] + MAPS[map].domain[3]) / 2 + 0.2] })} />
          <div className="text-[13px]"><Tex math={M.tex} /></div>
          <Slider label="u" value={p.uv[0]} min={M.domain[0]} max={M.domain[1]} step={0.01} onChange={(u) => set({ uv: [u, p.uv[1]] })} />
          <Slider label="v" value={p.uv[1]} min={M.domain[2]} max={M.domain[3]} step={0.01} onChange={(v) => set({ uv: [p.uv[0], v] })} />
          <div className="overflow-x-auto text-[12.5px]"><Tex math={`J = \\begin{bmatrix} ${fmt(J[0][0], 3)} & ${fmt(J[0][1], 3)} \\\\ ${fmt(J[1][0], 3)} & ${fmt(J[1][1], 3)} \\end{bmatrix}`} /></div>
          <Readout rows={[["det J", fmt(detJ, 5)], [t({ en: "max |J − J_FD|", zh: "max |J − J_FD|" }), fmt(Math.max(...[0, 1].flatMap((i) => [0, 1].map((j) => Math.abs(J[i][j] - Jf[i][j])))), 2)]]} />
          {Math.abs(detJ) < 1e-3 && <Note tone="warn">{t({ en: "det J ≈ 0: the map folds or collapses here and is not locally invertible.", zh: "det J ≈ 0：映射在此处折叠或坍缩，局部不可逆。" })}</Note>}
        </Section>
      )}
      {p.tab === "gradient" && (
        <Section title={t({ en: "At the point (click or drag)", zh: "在该点（点击或拖动）" })}>
          <Readout rows={[
            ["(x, y)", `(${fmt(p.pt[0], 3)}, ${fmt(p.pt[1], 3)})`],
            ["f", fmt(F.f(...p.pt), 5)],
            ["∂f/∂x, ∂f/∂y", `${fmt(g[0], 4)}, ${fmt(g[1], 4)}`],
            [t({ en: "finite-difference check", zh: "有限差分检验" }), fmt(Math.hypot(g[0] - gf[0], g[1] - gf[1]), 2)],
            ["‖∇f‖", fmt(Math.hypot(...g), 4)],
            [t({ en: "Hessian eigenvalues", zh: "黑塞特征值" }), `${fmt(ev[0], 4)}, ${fmt(ev[1], 4)}`],
            [t({ en: "local shape", zh: "局部形状" }), kind],
          ]} />
          <div className="overflow-x-auto text-[12.5px]"><Tex math={`\\nabla^2 f = \\begin{bmatrix} ${fmt(H[0][0], 3)} & ${fmt(H[0][1], 3)} \\\\ ${fmt(H[1][0], 3)} & ${fmt(H[1][1], 3)} \\end{bmatrix}`} /></div>
          <Segmented ariaLabel="Model" value={p.showModel ? "on" : "off"} options={[{ value: "on", label: t({ en: "Quadratic model on", zh: "显示二次模型" }) }, { value: "off", label: t({ en: "off", zh: "关闭" }) }]} onChange={(v) => set({ showModel: v === "on" })} />
          <Note>{t({ en: "Gold: gradient (steepest ascent). Short lines: Hessian eigen-directions. Dashed rose: contours of the second-order Taylor model around the point.", zh: "金色：梯度（最陡上升）。短线：黑塞特征方向。玫瑰色虚线：该点处二阶泰勒模型的等高线。" })}</Note>
        </Section>
      )}
      {p.tab === "chain" && (
        <Section title={t({ en: "Path p(t)", zh: "路径 p(t)" })}>
          <Select label="p" value={p.path} options={Object.keys(PATHS).map((k) => ({ value: k, label: k }))} onChange={(path) => set({ path })} />
          <div className="text-[13px]"><Tex math={`p(t) = ${P.tex}`} /></div>
          <Readout rows={[["f(p(t))", fmt(F.f(...P.p(tt)), 5)], ["∇f·p′(t)", fmt(chainRuleDerivative(F, P, tt), 5)]]} />
        </Section>
      )}
    </>
  );

  return (
    <Workspace
      meta={meta}
      centerRef={centerRef}
      center={<canvas ref={ref} className="h-full w-full touch-none" onPointerDown={onPointer} onPointerMove={onPointer} role="img" aria-label="Contour map with gradient, Hessian directions, Jacobian or chain-rule path" />}
      right={panel}
      controls={
        <ExperimentControls
          experimentId="multivariable-calculus"
          title={t(meta.title)}
          playback={p.tab === "chain" ? { ...pb, restart: () => setTime(0), stepForward: () => setTime((x) => x + 0.05), stepBack: () => setTime((x) => Math.max(0, x - 0.05)), canBack: time > 0, clock: `t = ${tt.toFixed(2)}` } : undefined}
          onReset={() => setP(DEFAULT)}
          toggles={{ grid: [showGrid, setShowGrid], equations: [showEq, setShowEq], trails: [showTrails, setShowTrails] }}
          fullscreenRef={centerRef}
          canvasRef={ref}
          getState={() => ({ ...p, gradient: g, hessian: H, hessianEigenvalues: ev, jacobian: J })}
        />
      }
      below={
        p.tab === "chain" ? (
          <div>
            <h3 className="mb-1 text-[13px] text-ink">{t({ en: "Derivative of f(p(t)): chain rule (gold) vs numerical difference (dashed)", zh: "f(p(t)) 的导数：链式法则（金色）与数值差分（虚线）" })}</h3>
            <LineChart ariaLabel="Chain rule versus numerical derivative" xLabel="t" marker={tt} series={[{ label: "f(p(t))", xs: chainSeries.ts, values: chainSeries.comp, color: "c2" }, { label: "∇f·p′", xs: chainSeries.ts, values: chainSeries.chain, color: "gold" }, { label: "numeric", xs: chainSeries.ts, values: chainSeries.numeric, color: "ink", dash: [4, 4] }]} height={200} />
          </div>
        ) : p.tab === "gradient" ? (
          <div>
            <h3 className="mb-1 text-[13px] text-ink">{t({ en: "Slices through the point: f(x, y₀) and f(x₀, y); their slopes at the point are the partial derivatives", zh: "过该点的切片：f(x, y₀) 与 f(x₀, y)；它们在该点的斜率就是偏导数" })}</h3>
            <LineChart ariaLabel="Slices of f through the point" xLabel="s" marker={0} series={[{ label: "f(x₀+s, y₀)", xs: linspace(-2, 2, 120), values: linspace(-2, 2, 120).map((s) => F.f(p.pt[0] + s, p.pt[1])), color: "c2" }, { label: "f(x₀, y₀+s)", xs: linspace(-2, 2, 120), values: linspace(-2, 2, 120).map((s) => F.f(p.pt[0], p.pt[1] + s)), color: "c3" }]} height={180} />
          </div>
        ) : undefined
      }
      learning={multivarContent}
    />
  );
}
