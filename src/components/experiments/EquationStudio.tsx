"use client";
import { useMemo, useRef, useState } from "react";
import { useT } from "@/i18n";
import { Btn, Note, Readout, Section, Segmented, Slider, Toggle } from "@/components/controls";
import { ExperimentControls, loadSavedParams, useSpaceToPlay } from "@/components/studio/ExperimentControls";
import { Tex } from "@/components/learning/Tex";
import { useCanvas, usePlayback } from "@/components/visualizations/useCanvas";
import { ALLOWED_FUNCTIONS, compileExpression, ExpressionError, safeEval, type CompiledExpression } from "@/lib/expressions/safe-expression";
import { sampleExplicit, sampleParametric, samplePolar, type SampleResult } from "@/lib/expressions/sampling";
import { dot as drawDot, drawGrid, makeView, readPalette, withAlpha } from "@/lib/renderers/canvas";
import { useLibrary } from "@/stores/library";
import { fmt } from "@/lib/math/numeric";

type Mode = "explicit" | "parametric" | "polar";

interface EqState {
  mode: Mode;
  f: string;
  fx: string;
  fy: string;
  r: string;
  range: [number, number];
  params: Record<string, number>;
  color: string;
  width: number;
  view: number;
}

const PRESETS: { name: { en: string; zh: string }; s: Partial<EqState> }[] = [
  { name: { en: "Lissajous", zh: "李萨如" }, s: { mode: "parametric", fx: "sin(a*t + d + time)", fy: "sin(b*t)", range: [0, 6.2832], params: { a: 3, b: 2, d: 0 }, view: 1.4 } },
  { name: { en: "Rose curve", zh: "玫瑰线" }, s: { mode: "polar", r: "cos(k*theta + time)", range: [0, 6.2832], params: { k: 5 }, view: 1.4 } },
  { name: { en: "Archimedean spiral", zh: "阿基米德螺线" }, s: { mode: "polar", r: "a*theta", range: [0, 25], params: { a: 0.1 }, view: 3 } },
  { name: { en: "Log spiral", zh: "对数螺线" }, s: { mode: "polar", r: "exp(b*theta)", range: [-12, 6], params: { b: 0.18 }, view: 3 } },
  { name: { en: "Cycloid", zh: "摆线" }, s: { mode: "parametric", fx: "r*(t - sin(t))", fy: "r*(1 - cos(t))", range: [0, 18.85], params: { r: 1 }, view: 10 } },
  { name: { en: "Hypocycloid", zh: "内摆线" }, s: { mode: "parametric", fx: "(R - r)*cos(t) + r*cos((R - r)/r*t)", fy: "(R - r)*sin(t) - r*sin((R - r)/r*t)", range: [0, 6.2832], params: { R: 5, r: 1 }, view: 6 } },
  { name: { en: "Fourier square wave", zh: "傅里叶方波" }, s: { mode: "explicit", f: "4/pi*(sin(x) + sin(3x)/3 + sin(5x)/5 + sin(7x)/7 + sin(9x)/9)", range: [-10, 10], params: {}, view: 10 } },
  { name: { en: "Travelling wave", zh: "行波" }, s: { mode: "explicit", f: "A*sin(k*x - w*time)*exp(-x^2/50)", range: [-10, 10], params: { A: 1, k: 2, w: 3 }, view: 10 } },
  { name: { en: "tan(x): discontinuities", zh: "tan(x)：间断点" }, s: { mode: "explicit", f: "tan(x)", range: [-6, 6], params: {}, view: 6 } },
];

const DEFAULT: EqState = { mode: "parametric", f: "sin(x)", fx: "sin(a*t + d + time)", fy: "sin(b*t)", r: "cos(k*theta)", range: [0, 6.2832], params: { a: 3, b: 2, d: 0 }, color: "", width: 2, view: 1.4 };

const VARS: Record<Mode, string[]> = { explicit: ["x", "time"], parametric: ["t", "time"], polar: ["theta", "time"] };
const SWATCHES = ["", "#A8C3AE", "#8FB8C9", "#C98F8F", "#B9A3D1", "#E6E9DD"];

function tryCompile(src: string, vars: string[]): { c?: CompiledExpression; err?: string } {
  try {
    return { c: compileExpression(src, vars) };
  } catch (e) {
    return { err: e instanceof ExpressionError ? e.message : "Invalid expression." };
  }
}

export default function EquationStudio() {
  const t = useT();
  const add = useLibrary((s) => s.add);
  const [st, setSt] = useState<EqState>(() => ({ ...DEFAULT, ...loadSavedParams<EqState>("equation-studio") }));
  const [time, setTime] = useState(0);
  const [showGrid, setShowGrid] = useState(true);
  const [showEq, setShowEq] = useState(true);
  const [trails, setTrails] = useState(true);
  const [bg, setBg] = useState<"theme" | "plain" | "paper">("theme");
  const [savedMsg, setSavedMsg] = useState(false);
  const centerRef = useRef<HTMLDivElement>(null);

  const vars = VARS[st.mode];
  const compiled = useMemo(() => {
    if (st.mode === "explicit") return [tryCompile(st.f, vars)];
    if (st.mode === "parametric") return [tryCompile(st.fx, vars), tryCompile(st.fy, vars)];
    return [tryCompile(st.r, vars)];
  }, [st.mode, st.f, st.fx, st.fy, st.r, vars]);
  const errors = compiled.map((c) => c.err).filter(Boolean) as string[];
  const ok = errors.length === 0;
  const paramNames = useMemo(() => Array.from(new Set(compiled.flatMap((c) => c.c?.parameters ?? []))).sort(), [compiled]);
  const usesTime = compiled.some((c) => c.c?.variables.includes("time"));
  const scope = useMemo(() => {
    const s: Record<string, number> = { time };
    for (const n of paramNames) s[n] = st.params[n] ?? 1;
    return s;
  }, [paramNames, st.params, time]);

  const sample: SampleResult | null = useMemo(() => {
    if (!ok) return null;
    const N = 1500;
    const span = st.view * 2;
    if (st.mode === "explicit") return sampleExplicit(compiled[0].c!.evaluate, scope, st.range[0], st.range[1], N, span);
    if (st.mode === "parametric") return sampleParametric(compiled[0].c!.evaluate, compiled[1].c!.evaluate, scope, st.range[0], st.range[1], N, span);
    return samplePolar(compiled[0].c!.evaluate, scope, st.range[0], st.range[1], N, span);
  }, [ok, compiled, scope, st.mode, st.range, st.view]);

  const pb = usePlayback((n) => {
    setTime((x) => x + n / 60);
  }, 60);
  useSpaceToPlay(pb.toggle);

  const { ref } = useCanvas((ctx, { w, h }) => {
    const pal = readPalette();
    if (bg === "plain") {
      ctx.fillStyle = pal.bg;
      ctx.fillRect(0, 0, w, h);
    } else if (bg === "paper") {
      ctx.fillStyle = "#f3f1e8";
      ctx.fillRect(0, 0, w, h);
    }
    const v = makeView([-st.view, st.view, -st.view, st.view], w, h, true);
    if (showGrid) drawGrid(ctx, v, pal, { labels: true });
    if (!sample) return;
    const color = st.color || pal.gold;
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = st.width;
    ctx.lineJoin = "round";
    ctx.lineCap = "round";
    for (const seg of sample.segments) {
      ctx.beginPath();
      seg.forEach(([x, y], i) => {
        const P = v.toPx(x, Math.max(-1e4, Math.min(1e4, y)));
        if (i === 0) ctx.moveTo(P[0], P[1]);
        else ctx.lineTo(P[0], P[1]);
      });
      ctx.stroke();
    }
    ctx.restore();
    // particle with fading trail moving along the parameter
    if (trails) {
      const all = sample.segments.flat();
      if (all.length > 2) {
        const head = Math.floor(((time * 0.15) % 1) * all.length);
        for (let k = 0; k < 60; k++) {
          const q = all[(head - k + all.length) % all.length];
          drawDot(ctx, v.toPx(q[0], q[1]), Math.max(0.6, 4 - k * 0.06), withAlpha(pal.ink.startsWith("#") ? pal.ink : "#e6e9dd", 1 - k / 60));
        }
      }
    }
  });

  const setParam = (n: string, val: number) => setSt({ ...st, params: { ...st.params, [n]: val } });
  const texOf = (i: number) => compiled[i]?.c?.tex ?? "";

  const notation =
    st.mode === "explicit" ? `y = ${texOf(0)}` : st.mode === "parametric" ? `\\begin{cases} x(t) = ${texOf(0)} \\\\ y(t) = ${texOf(1)} \\end{cases}` : `r(\\theta) = ${texOf(0)}`;

  const field = (label: string, value: string, key: "f" | "fx" | "fy" | "r") => (
    <label className="block text-[12.5px] text-ink-dim">
      <span className="font-mono">{label}</span>
      <input
        value={value}
        spellCheck={false}
        onChange={(e) => setSt({ ...st, [key]: e.target.value })}
        className="mt-1 w-full border border-line bg-bg2 px-2 py-1.5 font-mono text-[13px] text-ink"
        aria-invalid={!ok}
      />
    </label>
  );

  return (
    <div className="mx-auto grid max-w-[1800px] grid-cols-1 lg:grid-cols-[minmax(0,1fr)_360px]">
      <main className="min-w-0">
        <header className="flex flex-wrap items-baseline gap-x-4 px-4 pb-3 pt-5">
          <h1 className="font-serif text-[28px] text-ink">{t({ en: "Equation Studio", zh: "方程工作室 Equation Studio" })}</h1>
          <p className="text-[13.5px] text-ink-dim">{t({ en: "Type mathematics. Watch it move.", zh: "输入数学，看它运动。" })}</p>
        </header>
        <div ref={centerRef} className="relative aspect-[4/3] w-full bg-bg lg:aspect-auto lg:h-[min(70vh,760px)]">
          <canvas ref={ref} className="h-full w-full" role="img" aria-label="Plot of the user-defined curve" />
          {showEq && ok && (
            <div className="pointer-events-none absolute left-3 top-3 max-w-[90%] overflow-hidden bg-bg/70 px-3 py-2 text-ink">
              <Tex math={notation} display />
            </div>
          )}
        </div>
        <ExperimentControls
          experimentId="equation-studio"
          title="Equation Studio"
          saveKind="equation"
          playback={{
            ...pb,
            restart: () => setTime(0),
            stepForward: () => setTime((x) => x + 0.1),
            stepBack: () => setTime((x) => Math.max(0, x - 0.1)),
            canBack: time > 0,
            clock: `time = ${time.toFixed(2)}${usesTime ? "" : " (unused)"}`,
          }}
          onReset={() => {
            setSt(DEFAULT);
            setTime(0);
          }}
          onRandomize={() => setSt({ ...st, params: Object.fromEntries(paramNames.map((n) => [n, Number((Math.random() * 6 - 1).toFixed(2))])) })}
          toggles={{ grid: [showGrid, setShowGrid], equations: [showEq, setShowEq], trails: [trails, setTrails] }}
          fullscreenRef={centerRef}
          canvasRef={ref}
          getState={() => ({ ...st, time })}
        />
        <div className="grid gap-6 px-4 py-6 text-[13.5px] leading-relaxed text-ink-dim md:grid-cols-2">
          <div>
            <h2 className="mb-2 font-serif text-[18px] text-ink">{t({ en: "The expression language", zh: "表达式语言" })}</h2>
            <p>
              {t({
                en: "Expressions are parsed into a syntax tree and every node is checked against a whitelist before being compiled by our own evaluator. No JavaScript is ever executed: assignment, property access, function definitions, matrices, strings and conditionals are rejected.",
                zh: "表达式被解析为语法树，每个节点都要通过白名单检查，再由我们自己的求值器编译。绝不执行任何 JavaScript：赋值、属性访问、函数定义、矩阵、字符串和条件表达式都会被拒绝。",
              })}
            </p>
            <p className="mt-2 font-mono text-[11.5px]">
              {t({ en: "functions", zh: "函数" })}: {ALLOWED_FUNCTIONS.join(", ")}
              <br />
              {t({ en: "constants", zh: "常数" })}: pi, e, tau, phi · {t({ en: "operators", zh: "运算符" })}: + − * / ^ %
              <br />
              {t({ en: "variables", zh: "变量" })}: x / t / theta, time · {t({ en: "any other name becomes a slider", zh: "其他名称自动成为滑块参数" })}
            </p>
          </div>
          <div>
            <h2 className="mb-2 font-serif text-[18px] text-ink">{t({ en: "How undefined values are handled", zh: "如何处理未定义值" })}</h2>
            <p>
              {t({
                en: "Each curve is sampled at 1,500 points. Points that are undefined (log of a negative, division by zero), non-finite or larger than 10⁶ are dropped, and the curve is split there. A jump larger than the visible window is treated as a discontinuity rather than connected by a vertical line.",
                zh: "每条曲线采样 1,500 个点。未定义（负数取对数、除以零）、非有限或超过 10⁶ 的点被丢弃，曲线在此断开。大于可视窗口的跳变视为间断点，而不用竖线连接。",
              })}
            </p>
          </div>
        </div>
      </main>
      <aside className="border-line lg:sticky lg:top-14 lg:max-h-[calc(100vh-56px)] lg:self-start lg:overflow-y-auto lg:border-l">
        <Section title={t({ en: "Curve type", zh: "曲线类型" })}>
          <Segmented
            ariaLabel="Curve type"
            value={st.mode}
            onChange={(mode) => setSt({ ...st, mode, range: mode === "explicit" ? [-st.view, st.view] : [0, 6.2832] })}
            options={[
              { value: "explicit", label: "y = f(x)" },
              { value: "parametric", label: "x(t), y(t)" },
              { value: "polar", label: "r(θ)" },
            ]}
          />
          {st.mode === "explicit" && field("y =", st.f, "f")}
          {st.mode === "parametric" && (
            <>
              {field("x(t) =", st.fx, "fx")}
              {field("y(t) =", st.fy, "fy")}
            </>
          )}
          {st.mode === "polar" && field("r(theta) =", st.r, "r")}
          {errors.map((e, i) => (
            <Note key={i} tone="warn">
              {e}
            </Note>
          ))}
          {sample && sample.undefinedCount > 0 && (
            <Note>
              {t({ en: `${sample.undefinedCount} of ${sample.total} samples were undefined or out of range and were skipped.`, zh: `${sample.total} 个采样点中有 ${sample.undefinedCount} 个未定义或超出范围，已跳过。` })}
            </Note>
          )}
        </Section>
        <Section title={t({ en: "Parameters (auto-detected)", zh: "参数（自动识别）" })}>
          {paramNames.length === 0 && <p className="text-[12px] text-muted">{t({ en: "Use any name, e.g. a, k, omega, to create a slider.", zh: "使用任意名称（如 a、k、omega）即可生成滑块。" })}</p>}
          {paramNames.map((n) => (
            <Slider key={n} label={n} value={st.params[n] ?? 1} min={-10} max={10} step={0.01} onChange={(v) => setParam(n, v)} />
          ))}
          <div className="grid grid-cols-2 gap-x-3">
            <Slider label={st.mode === "explicit" ? "x min" : st.mode === "polar" ? "θ min" : "t min"} value={st.range[0]} min={-50} max={50} step={0.01} onChange={(v) => setSt({ ...st, range: [v, st.range[1]] })} />
            <Slider label={st.mode === "explicit" ? "x max" : st.mode === "polar" ? "θ max" : "t max"} value={st.range[1]} min={-50} max={50} step={0.01} onChange={(v) => setSt({ ...st, range: [st.range[0], v] })} />
          </div>
          <Slider label={t({ en: "View half-width", zh: "视窗半宽" })} value={st.view} min={0.2} max={50} step={0.1} onChange={(view) => setSt({ ...st, view })} />
        </Section>
        <Section title={t({ en: "Style", zh: "样式" })}>
          <div className="flex items-center gap-2" role="radiogroup" aria-label="Line colour">
            {SWATCHES.map((c) => (
              <button key={c || "theme"} role="radio" aria-checked={st.color === c} aria-label={c || "theme gold"} onClick={() => setSt({ ...st, color: c })} className={`h-5 w-5 rounded-full border ${st.color === c ? "border-ink" : "border-line"}`} style={{ background: c || "var(--gold)" }} />
            ))}
            <input type="color" aria-label="Custom colour" value={st.color || "#d6b77a"} onChange={(e) => setSt({ ...st, color: e.target.value })} className="h-6 w-8 bg-transparent" />
          </div>
          <Slider label={t({ en: "Line thickness", zh: "线宽" })} value={st.width} min={0.5} max={8} step={0.5} onChange={(width) => setSt({ ...st, width })} />
          <Segmented
            ariaLabel="Background"
            value={bg}
            onChange={setBg}
            options={[
              { value: "theme", label: t({ en: "Theme", zh: "主题" }) },
              { value: "plain", label: t({ en: "Plain", zh: "纯色" }) },
              { value: "paper", label: t({ en: "Paper", zh: "纸张" }) },
            ]}
          />
          <Toggle label={t({ en: "Moving particle trail", zh: "运动粒子轨迹" })} checked={trails} onChange={setTrails} />
        </Section>
        <Section title={t({ en: "Presets", zh: "预设" })}>
          <div className="flex flex-wrap gap-1">
            {PRESETS.map((p) => (
              <Btn
                key={p.name.en}
                variant="outline"
                onClick={() => {
                  setSt({ ...st, ...p.s, params: { ...(p.s.params ?? {}) } } as EqState);
                  setTime(0);
                }}
              >
                {t(p.name)}
              </Btn>
            ))}
          </div>
          <Btn
            variant="solid"
            disabled={!ok}
            onClick={() => {
              add({ kind: "equation", title: st.mode === "explicit" ? `y = ${st.f}` : st.mode === "parametric" ? `(${st.fx}, ${st.fy})` : `r = ${st.r}`, experimentId: "equation-studio", params: { ...st } });
              setSavedMsg(true);
              setTimeout(() => setSavedMsg(false), 1500);
            }}
          >
            {savedMsg ? t({ en: "Saved to library ✓", zh: "已保存到个人库 ✓" }) : t({ en: "Save as preset", zh: "保存为预设" })}
          </Btn>
        </Section>
        {ok && sample && (
          <Section title={t({ en: "Numbers", zh: "数值" })}>
            <Readout
              rows={[
                [t({ en: "segments", zh: "曲线段" }), sample.segments.length],
                [t({ en: "samples", zh: "采样点" }), sample.total],
                ...paramNames.map((n) => [n, fmt(scope[n], 3)] as [string, string]),
                ["time", fmt(time, 3)],
                ...(st.mode === "explicit" ? ([["f(0)", fmt(safeEval(compiled[0].c!.evaluate, { ...scope, x: 0 }), 4)]] as [string, string][]) : []),
              ]}
            />
          </Section>
        )}
      </aside>
    </div>
  );
}
