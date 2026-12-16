"use client";
import { useMemo, useRef, useState } from "react";
import { useT } from "@/i18n";
import { getExperiment } from "@/data/experiment-registry";
import { taylorContent } from "@/data/learning/foundations";
import { Workspace } from "@/components/studio/Workspace";
import { ExperimentControls, loadSavedParams, useSpaceToPlay } from "@/components/studio/ExperimentControls";
import { Note, Readout, Section, Select, Slider } from "@/components/controls";
import { Tex } from "@/components/learning/Tex";
import { LineChart } from "@/components/visualizations/LineChart";
import { useCanvas, usePlayback } from "@/components/visualizations/useCanvas";
import { TAYLOR_FUNCTIONS, evalTaylor, taylorCoefficients, type TaylorFn } from "@/lib/math/taylor";
import { dot as drawDot, drawGrid, makeView, polyline, readPalette } from "@/lib/renderers/canvas";
import { fmt } from "@/lib/math/numeric";

const meta = getExperiment("taylor")!;
interface Params {
  fn: TaylorFn;
  a: number;
  n: number;
  x: number;
}
const DEFAULT: Params = { fn: "sin", a: 0, n: 3, x: 2 };

export default function Taylor() {
  const t = useT();
  const [p, setP] = useState<Params>(() => ({ ...DEFAULT, ...loadSavedParams<Params>("taylor") }));
  const [showGrid, setShowGrid] = useState(true);
  const [showEq, setShowEq] = useState(true);
  const [showTrails, setShowTrails] = useState(true);
  const centerRef = useRef<HTMLDivElement>(null);
  const F = TAYLOR_FUNCTIONS[p.fn];
  const coefs = useMemo(() => taylorCoefficients(p.fn, p.a, p.n), [p.fn, p.a, p.n]);
  const R = F.radius(p.a);
  const pb = usePlayback(() => {
    let end = false;
    setP((q) => {
      if (q.n >= 20) {
        end = true;
        return q;
      }
      return { ...q, n: q.n + 1 };
    });
    return !end;
  }, 1.5);
  useSpaceToPlay(pb.toggle);
  const errs = useMemo(() => Array.from({ length: 21 }, (_, k) => Math.abs(evalTaylor(taylorCoefficients(p.fn, p.a, k), p.a, p.x) - F.f(p.x))), [p.fn, p.a, p.x, F]);
  const { ref } = useCanvas((ctx, { w, h }) => {
    const pal = readPalette();
    const [x0, x1] = F.domain;
    const v = makeView([x0, x1, -3, 3], w, h, false);
    if (showGrid) drawGrid(ctx, v, pal, { labels: true });
    if (Number.isFinite(R)) {
      ctx.fillStyle = "rgba(127,127,127,0.06)";
      const A = v.toPx(p.a - R, 3);
      const B = v.toPx(p.a + R, -3);
      ctx.fillRect(A[0], 0, B[0] - A[0], h);
    }
    const sample = (g: (x: number) => number, color: string, width: number, dash?: number[]) => {
      const segs: [number, number][][] = [[]];
      for (let i = 0; i <= 800; i++) {
        const x = x0 + ((x1 - x0) * i) / 800;
        const y = g(x);
        if (!Number.isFinite(y) || Math.abs(y) > 50) {
          if (segs[segs.length - 1].length) segs.push([]);
          continue;
        }
        segs[segs.length - 1].push(v.toPx(x, y));
      }
      segs.forEach((s) => polyline(ctx, s, color, width, dash));
    };
    if (showTrails) for (let k = 0; k < p.n; k++) sample((x) => evalTaylor(coefs.slice(0, k + 1), p.a, x), "rgba(127,127,127,0.25)", 1);
    sample(F.f, pal.ink, 2);
    sample((x) => evalTaylor(coefs, p.a, x), pal.gold, 2.2);
    drawDot(ctx, v.toPx(p.a, F.f(p.a)), 5, pal.c3, pal.bg);
    const tx = evalTaylor(coefs, p.a, p.x);
    polyline(ctx, [v.toPx(p.x, F.f(p.x)), v.toPx(p.x, Math.max(-3, Math.min(3, tx)))], pal.c2, 2);
    drawDot(ctx, v.toPx(p.x, F.f(p.x)), 4, pal.c2);
    if (showEq) {
      ctx.fillStyle = pal.ink;
      ctx.font = "13px var(--font-inter)";
      ctx.fillText(`f(x) = ${F.label}, a = ${p.a}, order n = ${p.n}`, 14, 22);
    }
  });
  const terms = coefs
    .map((c, k) => (Math.abs(c) < 1e-14 ? null : `${fmt(c, 3).replace("−", "-")}${k === 0 ? "" : k === 1 ? `(x${p.a === 0 ? "" : `-${p.a}`})` : `(x${p.a === 0 ? "" : `-${p.a}`})^{${k}}`}`))
    .filter(Boolean)
    .slice(0, 6)
    .join(" + ")
    .replace(/\+ -/g, "- ");
  return (
    <Workspace
      meta={meta}
      centerRef={centerRef}
      center={<canvas ref={ref} className="h-full w-full" role="img" aria-label="Function and its Taylor polynomial" />}
      right={
        <>
          <Section title={t({ en: "Function", zh: "函数" })}>
            <Select label="f(x)" value={p.fn} options={(Object.keys(TAYLOR_FUNCTIONS) as TaylorFn[]).map((k) => ({ value: k, label: TAYLOR_FUNCTIONS[k].label }))} onChange={(fn) => setP({ ...p, fn, a: 0 })} />
            <Slider label={t({ en: "Expansion point a", zh: "展开点 a" })} value={p.a} min={F.domain[0] + 0.5} max={F.domain[1] - 0.5} step={0.05} onChange={(a) => setP({ ...p, a })} />
            <Slider label={t({ en: "Order n", zh: "阶数 n" })} value={p.n} min={0} max={20} step={1} onChange={(n) => setP({ ...p, n })} />
            <Slider label={t({ en: "Evaluate at x", zh: "在 x 处求值" })} value={p.x} min={F.domain[0]} max={F.domain[1]} step={0.05} onChange={(x) => setP({ ...p, x })} />
          </Section>
          <Section title={t({ en: "Result", zh: "结果" })}>
            <div className="overflow-x-auto text-[12px]">
              <Tex display math={`T_{${p.n}}(x) = ${terms || "0"}${coefs.length > 6 ? " + \\cdots" : ""}`} />
            </div>
            <Readout
              rows={[
                ["f(x)", fmt(F.f(p.x), 6)],
                ["Tₙ(x)", fmt(evalTaylor(coefs, p.a, p.x), 6)],
                ["|f − Tₙ|", fmt(Math.abs(F.f(p.x) - evalTaylor(coefs, p.a, p.x)), 3)],
                [t({ en: "radius of convergence", zh: "收敛半径" }), Number.isFinite(R) ? fmt(R, 3) : "∞"],
              ]}
            />
            {Number.isFinite(R) && Math.abs(p.x - p.a) >= R && <Note tone="warn">{t({ en: "x is outside the radius of convergence: more terms will not help.", zh: "x 在收敛半径之外：增加项数无济于事。" })}</Note>}
          </Section>
        </>
      }
      controls={
        <ExperimentControls
          experimentId="taylor"
          title={t(meta.title)}
          playback={{ ...pb, restart: () => { setP({ ...p, n: 0 }); pb.setPlaying(true); }, stepForward: () => setP({ ...p, n: Math.min(20, p.n + 1) }), stepBack: () => setP({ ...p, n: Math.max(0, p.n - 1) }), canBack: p.n > 0, clock: `n = ${p.n}` }}
          onReset={() => setP(DEFAULT)}
          onRandomize={() => setP({ ...p, a: Number((Math.random() * 2 - 1).toFixed(2)), x: Number((Math.random() * 4 - 2).toFixed(2)) })}
          toggles={{ grid: [showGrid, setShowGrid], equations: [showEq, setShowEq], trails: [showTrails, setShowTrails] }}
          fullscreenRef={centerRef}
          canvasRef={ref}
          getState={() => ({ ...p, coefficients: coefs })}
        />
      }
      below={
        <div>
          <h3 className="mb-1 text-[13px] text-ink">{t({ en: "Error |f(x) − Tₙ(x)| at the chosen x versus order n", zh: "所选 x 处误差 |f(x) − Tₙ(x)| 随阶数 n 的变化" })}</h3>
          <LineChart ariaLabel="Approximation error versus order" series={[{ label: "|f − Tₙ|", values: errs, color: "c2", points: true }]} logY marker={p.n} xLabel="n" />
        </div>
      }
      learning={taylorContent}
    />
  );
}
