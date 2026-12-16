"use client";
import { useMemo, useRef, useState } from "react";
import { useT } from "@/i18n";
import { getExperiment } from "@/data/experiment-registry";
import { bayesContent } from "@/data/learning/foundations2";
import { Workspace } from "@/components/studio/Workspace";
import { ExperimentControls, loadSavedParams, useSpaceToPlay } from "@/components/studio/ExperimentControls";
import { Note, Readout, Section, Segmented, Slider } from "@/components/controls";
import { Tex } from "@/components/learning/Tex";
import { LineChart } from "@/components/visualizations/LineChart";
import { useCanvas, usePlayback } from "@/components/visualizations/useCanvas";
import { drawGrid, label, makeView, polyline, readPalette, withAlpha } from "@/lib/renderers/canvas";
import { bernoulliLogLik, betaInterval, betaPdf, betaPosterior, diagnostic, gaussianLogLik, gaussianMLE } from "@/lib/statistics/bayes";
import { createRng } from "@/lib/math/random";
import { fmt, linspace } from "@/lib/math/numeric";

const meta = getExperiment("bayes-mle")!;
type Tab = "test" | "coin" | "mle";
interface Params { tab: Tab; prevalence: number; sensitivity: number; specificity: number; alpha: number; beta: number; trueP: number; seed: number; mu: number; sigma: number; nData: number }
const DEFAULT: Params = { tab: "test", prevalence: 0.01, sensitivity: 0.9, specificity: 0.91, alpha: 2, beta: 2, trueP: 0.7, seed: 3, mu: 1, sigma: 1.5, nData: 20 };
const MAXF = 500;

export default function BayesMLE() {
  const t = useT();
  const [p, setP] = useState<Params>(() => ({ ...DEFAULT, ...loadSavedParams<Params>("bayes-mle") }));
  const [flips, setFlips] = useState(10);
  const [showGrid, setShowGrid] = useState(true);
  const [showEq, setShowEq] = useState(true);
  const centerRef = useRef<HTMLDivElement>(null);
  const set = (q: Partial<Params>) => setP((o) => ({ ...o, ...q }));
  const seq = useMemo(() => {
    const rng = createRng(p.seed);
    return Array.from({ length: MAXF }, () => (rng.next() < p.trueP ? 1 : 0));
  }, [p.seed, p.trueP]);
  const k = seq.slice(0, flips).reduce((a: number, b) => a + b, 0);
  const post = betaPosterior(p.alpha, p.beta, k, flips);
  const ci = useMemo(() => betaInterval(post.a, post.b), [post.a, post.b]);
  const dx = diagnostic(p.prevalence, p.sensitivity, p.specificity, 1000);
  const data = useMemo(() => {
    const rng = createRng(p.seed + 1000);
    return Array.from({ length: p.nData }, () => rng.normal(p.mu, p.sigma));
  }, [p.seed, p.nData, p.mu, p.sigma]);
  const mle = gaussianMLE(data);
  const pb = usePlayback(() => {
    let end = false;
    setFlips((f) => {
      if (f >= MAXF) { end = true; return f; }
      return f + 1;
    });
    return !end;
  }, 6);
  useSpaceToPlay(pb.toggle);

  const { ref } = useCanvas((ctx, { w, h }) => {
    const pal = readPalette();
    if (p.tab === "test") {
      // 1000 people as a 40×25 grid, sorted by group
      const cols = 40, rows = 25;
      const cell = Math.min((w - 40) / cols, (h - 90) / rows);
      const ox = (w - cell * cols) / 2, oy = 60;
      const groups = [
        { n: Math.round(dx.tp), col: pal.danger, name: t({ en: "sick, test +", zh: "患病，阳性" }) },
        { n: Math.round(dx.fn), col: withAlpha(pal.danger.startsWith("#") ? pal.danger : "#c66", 0.35), name: t({ en: "sick, test −", zh: "患病，阴性" }) },
        { n: Math.round(dx.fp), col: pal.gold, name: t({ en: "healthy, test +", zh: "健康，阳性" }) },
        { n: 0, col: withAlpha(pal.sage.startsWith("#") ? pal.sage : "#A8C3AE", 0.35), name: t({ en: "healthy, test −", zh: "健康，阴性" }) },
      ];
      groups[3].n = 1000 - groups[0].n - groups[1].n - groups[2].n;
      let i = 0;
      for (const g of groups)
        for (let j = 0; j < g.n; j++, i++) {
          const r = Math.floor(i / cols), c = i % cols;
          ctx.fillStyle = g.col;
          ctx.fillRect(ox + c * cell + 1, oy + r * cell + 1, cell - 2, cell - 2);
        }
      let lx = 14;
      groups.forEach((g) => {
        ctx.fillStyle = g.col;
        ctx.fillRect(lx, 34, 10, 10);
        label(ctx, `${g.name}: ${g.n}`, [lx + 14, 43], pal.ink, 12);
        lx += 190;
      });
      if (showEq) label(ctx, `P(sick | +) = TP / (TP + FP) = ${fmt(dx.tp, 3)} / ${fmt(dx.tp + dx.fp, 4)} = ${fmt(dx.ppv * 100, 3)}%`, [14, 22], pal.ink, 13);
      return;
    }
    if (p.tab === "coin") {
      const xs = linspace(0.001, 0.999, 400);
      const prior = xs.map((x) => betaPdf(x, p.alpha, p.beta));
      const postD = xs.map((x) => betaPdf(x, post.a, post.b));
      const ll = xs.map((x) => bernoulliLogLik(x, k, flips));
      const llMax = Math.max(...ll);
      const like = xs.map((_, i) => Math.exp(ll[i] - llMax)); // scaled to max 1
      const ymax = Math.min(40, Math.max(3, ...postD, ...prior) * 1.1);
      const vw = makeView([0, 1, -0.03 * ymax, ymax], w, h, false);
      if (showGrid) drawGrid(ctx, vw, pal, { labels: true });
      const lo = vw.toPx(ci[0], 0), hi = vw.toPx(ci[1], 0);
      ctx.fillStyle = withAlpha(pal.gold.startsWith("#") ? pal.gold : "#D6B77A", 0.12);
      ctx.fillRect(lo[0], 0, hi[0] - lo[0], h);
      polyline(ctx, xs.map((x, i) => vw.toPx(x, prior[i])), pal.inkDim, 1.6, [5, 4]);
      polyline(ctx, xs.map((x, i) => vw.toPx(x, like[i] * ymax * 0.6)), pal.c2, 1.6);
      polyline(ctx, xs.map((x, i) => vw.toPx(x, Math.min(postD[i], ymax))), pal.gold, 2.6);
      const mark = (x: number, col: string, txt: string, row: number) => {
        if (!Number.isFinite(x)) return;
        const q = vw.toPx(x, 0);
        polyline(ctx, [[q[0], 0], [q[0], h]], col, 1.2, [3, 3]);
        label(ctx, txt, [q[0] + 4, 46 + row * 16], col, 11);
      };
      mark(post.mle, pal.c2, "MLE", 0);
      mark(post.map, pal.gold, "MAP", 1);
      mark(p.trueP, pal.ok, t({ en: "true p", zh: "真实 p" }), 2);
      if (showEq) label(ctx, `${k} heads in ${flips} flips → Beta(${fmt(post.a, 3)}, ${fmt(post.b, 3)})   dashed: prior, blue: likelihood (scaled), gold: posterior`, [14, 22], pal.ink, 12.5);
      return;
    }
    // MLE tab: data on a line + fitted Gaussian
    const lo = p.mu - 4 * p.sigma, hi = p.mu + 4 * p.sigma;
    const xs = linspace(lo, hi, 300);
    const pdf = (m: number, s: number) => xs.map((x) => Math.exp(-((x - m) ** 2) / (2 * s * s)) / (s * Math.sqrt(2 * Math.PI)));
    const fit = pdf(mle.mu, mle.sigma), truth = pdf(p.mu, p.sigma);
    const ymax = Math.max(...fit, ...truth) * 1.2;
    const vw = makeView([lo, hi, -0.15 * ymax, ymax], w, h, false);
    if (showGrid) drawGrid(ctx, vw, pal, { labels: true });
    polyline(ctx, xs.map((x, i) => vw.toPx(x, truth[i])), pal.inkDim, 1.6, [5, 4]);
    polyline(ctx, xs.map((x, i) => vw.toPx(x, fit[i])), pal.gold, 2.4);
    for (const x of data) {
      const q = vw.toPx(x, -0.07 * ymax);
      ctx.fillStyle = pal.c2;
      ctx.fillRect(q[0] - 1, q[1] - 8, 2, 16);
    }
    if (showEq) label(ctx, `MLE: μ̂ = ${fmt(mle.mu, 4)}, σ̂ = ${fmt(mle.sigma, 4)}   (dashed: true N(${p.mu}, ${p.sigma}²))`, [14, 22], pal.ink, 13);
  });

  const llMu = useMemo(() => {
    const ms = linspace(mle.mu - 2, mle.mu + 2, 120);
    return { ms, ll: ms.map((m) => gaussianLogLik(data, m, mle.sigma)) };
  }, [data, mle.mu, mle.sigma]);
  const llS = useMemo(() => {
    const ss = linspace(Math.max(0.2, mle.sigma * 0.4), mle.sigma * 2.2, 120);
    return { ss, ll: ss.map((s) => gaussianLogLik(data, mle.mu, s)) };
  }, [data, mle.mu, mle.sigma]);

  return (
    <Workspace
      meta={meta}
      centerRef={centerRef}
      center={<canvas ref={ref} className="h-full w-full" role="img" aria-label="Bayes' rule with natural frequencies, Beta posterior for a coin, or Gaussian maximum likelihood" />}
      right={
        <>
          <Section title={t({ en: "View", zh: "视图" })}>
            <Segmented ariaLabel="Tab" value={p.tab} options={[
              { value: "test", label: t({ en: "Medical test", zh: "医学检测" }) },
              { value: "coin", label: t({ en: "Coin: prior → posterior", zh: "硬币：先验 → 后验" }) },
              { value: "mle", label: "MLE" },
            ]} onChange={(tab) => set({ tab })} />
          </Section>
          {p.tab === "test" && (
            <Section title={t({ en: "Conditional probability", zh: "条件概率" })}>
              <Slider label={t({ en: "Prevalence P(sick)", zh: "患病率 P(患病)" })} value={p.prevalence} min={0.001} max={0.5} step={0.001} onChange={(prevalence) => set({ prevalence })} />
              <Slider label={t({ en: "Sensitivity P(+ | sick)", zh: "灵敏度 P(+ | 患病)" })} value={p.sensitivity} min={0.5} max={1} step={0.005} onChange={(sensitivity) => set({ sensitivity })} />
              <Slider label={t({ en: "Specificity P(− | healthy)", zh: "特异度 P(− | 健康)" })} value={p.specificity} min={0.5} max={1} step={0.005} onChange={(specificity) => set({ specificity })} />
              <div className="overflow-x-auto text-[12px]"><Tex math={`P(D\\mid +) = \\frac{${fmt(p.sensitivity, 3)}\\cdot ${fmt(p.prevalence, 3)}}{${fmt(p.sensitivity, 3)}\\cdot ${fmt(p.prevalence, 3)} + ${fmt(1 - p.specificity, 3)}\\cdot ${fmt(1 - p.prevalence, 3)}} = ${fmt(dx.ppv, 4)}`} /></div>
              <Readout rows={[["P(+)", fmt(dx.pPos, 4)], ["P(sick | +)", `${fmt(dx.ppv * 100, 4)}%`], ["P(healthy | −)", `${fmt(dx.npv * 100, 5)}%`]]} />
              <Note>{t({ en: "Counts are expected values per 1000 people, rounded for the picture; the formula uses exact values.", zh: "图中计数是每 1000 人的期望值（为作图取整）；公式使用精确值。" })}</Note>
            </Section>
          )}
          {p.tab === "coin" && (
            <Section title={t({ en: "Beta–Bernoulli model", zh: "Beta–伯努利模型" })}>
              <Slider label={t({ en: "Prior α (pseudo-heads + 1)", zh: "先验 α（伪正面数 + 1）" })} value={p.alpha} min={0.5} max={30} step={0.5} onChange={(alpha) => set({ alpha })} />
              <Slider label={t({ en: "Prior β (pseudo-tails + 1)", zh: "先验 β（伪反面数 + 1）" })} value={p.beta} min={0.5} max={30} step={0.5} onChange={(beta) => set({ beta })} />
              <Slider label={t({ en: "True p (hidden from the model)", zh: "真实 p（模型不知道）" })} value={p.trueP} min={0.01} max={0.99} step={0.01} onChange={(trueP) => set({ trueP })} />
              <Slider label={t({ en: "Flips observed", zh: "观测次数" })} value={flips} min={0} max={MAXF} step={1} onChange={setFlips} />
              <p className="break-all font-mono text-[11px] leading-snug text-ink-dim">{seq.slice(Math.max(0, flips - 60), flips).map((b) => (b ? "H" : "T")).join("")}{flips > 60 ? " (last 60)" : ""}</p>
              <Readout rows={[
                [t({ en: "heads k / flips n", zh: "正面 k / 次数 n" }), `${k} / ${flips}`],
                ["MLE k/n", fmt(post.mle, 4)],
                ["MAP", fmt(post.map, 4)],
                [t({ en: "posterior mean", zh: "后验均值" }), fmt(post.mean, 4)],
                [t({ en: "95% credible interval", zh: "95% 可信区间" }), `[${fmt(ci[0], 3)}, ${fmt(ci[1], 3)}]`],
              ]} />
            </Section>
          )}
          {p.tab === "mle" && (
            <Section title={t({ en: "Gaussian maximum likelihood", zh: "高斯最大似然" })}>
              <Slider label={t({ en: "True μ", zh: "真实 μ" })} value={p.mu} min={-3} max={3} step={0.1} onChange={(mu) => set({ mu })} />
              <Slider label={t({ en: "True σ", zh: "真实 σ" })} value={p.sigma} min={0.3} max={3} step={0.05} onChange={(sigma) => set({ sigma })} />
              <Slider label={t({ en: "Data points n", zh: "数据点 n" })} value={p.nData} min={2} max={500} step={1} onChange={(nData) => set({ nData })} />
              <Readout rows={[
                ["μ̂ (MLE = sample mean)", fmt(mle.mu, 5)],
                ["σ̂ (MLE, divide by n)", fmt(mle.sigma, 5)],
                [t({ en: "unbiased s (divide by n−1)", zh: "无偏 s（除以 n−1）" }), fmt(mle.sigma * Math.sqrt(p.nData / Math.max(1, p.nData - 1)), 5)],
                [t({ en: "max log-likelihood", zh: "最大对数似然" }), fmt(gaussianLogLik(data, mle.mu, mle.sigma), 5)],
              ]} />
            </Section>
          )}
        </>
      }
      controls={
        <ExperimentControls
          experimentId="bayes-mle"
          title={t(meta.title)}
          playback={p.tab === "coin" ? { ...pb, restart: () => { setFlips(0); pb.setPlaying(true); }, stepForward: () => setFlips((f) => Math.min(MAXF, f + 1)), stepBack: () => setFlips((f) => Math.max(0, f - 1)), canBack: flips > 0, clock: `n = ${flips}` } : undefined}
          onReset={() => { setP(DEFAULT); setFlips(10); }}
          onRandomize={() => set({ seed: Math.floor(Math.random() * 1e6) })}
          seed={[p.seed, (seed) => set({ seed })]}
          toggles={{ grid: [showGrid, setShowGrid], equations: [showEq, setShowEq] }}
          fullscreenRef={centerRef}
          canvasRef={ref}
          getState={() => ({ ...p, flips, heads: k, posterior: post, credibleInterval: ci, diagnostic: dx, mle })}
        />
      }
      below={
        p.tab === "mle" ? (
          <div className="grid gap-6 lg:grid-cols-2">
            <div>
              <h3 className="mb-1 text-[13px] text-ink">{t({ en: "Log-likelihood as a function of μ (σ at its MLE)", zh: "对数似然关于 μ 的函数（σ 取 MLE）" })}</h3>
              <LineChart ariaLabel="Log-likelihood versus mu" xLabel="μ" marker={mle.mu} series={[{ label: "ℓ(μ)", xs: llMu.ms, values: llMu.ll, color: "gold" }]} height={170} />
            </div>
            <div>
              <h3 className="mb-1 text-[13px] text-ink">{t({ en: "Log-likelihood as a function of σ (μ at its MLE)", zh: "对数似然关于 σ 的函数（μ 取 MLE）" })}</h3>
              <LineChart ariaLabel="Log-likelihood versus sigma" xLabel="σ" marker={mle.sigma} series={[{ label: "ℓ(σ)", xs: llS.ss, values: llS.ll, color: "c2" }]} height={170} />
            </div>
          </div>
        ) : undefined
      }
      learning={bayesContent}
    />
  );
}
