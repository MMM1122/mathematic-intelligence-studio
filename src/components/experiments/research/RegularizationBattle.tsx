"use client";
import { useMemo, useRef, useState } from "react";
import { useT } from "@/i18n";
import { getExperiment } from "@/data/experiment-registry";
import { battleContent } from "@/data/learning/research";
import { Workspace } from "@/components/studio/Workspace";
import { ExperimentControls, loadSavedParams } from "@/components/studio/ExperimentControls";
import { ExportResults, FindingLegend, Findings, ResearchDesign, type Finding } from "@/components/studio/Research";
import { Note, Section, Slider, Toggle } from "@/components/controls";
import { LineChart } from "@/components/visualizations/LineChart";
import { useCanvas } from "@/components/visualizations/useCanvas";
import { label, readPalette } from "@/lib/renderers/canvas";
import { battleRows, ESTIMATORS, lambdaSensitivity, runBattle, type BattleConfig, type Estimator } from "@/lib/research/regularization-battle";
import { randomSeed } from "@/lib/math/random";
import { fmt, logspace } from "@/lib/math/numeric";

const meta = getExperiment("regularization-battle")!;

interface Params extends BattleConfig {
  hypothesis: string;
}

const DEFAULTS: Params = {
  features: 20,
  sparsity: 3,
  nTrain: 30,
  nTest: 200,
  noise: 1,
  correlation: 0.5,
  lambdaRidge: 5,
  lambdaLasso: 5,
  trials: 20,
  seed: 1,
  hypothesis: "",
};

const NAME: Record<Estimator, string> = { ols: "OLS", ridge: "Ridge", lasso: "Lasso" };
const COLOR: Record<Estimator, "c2" | "sage" | "gold"> = { ols: "c2", ridge: "sage", lasso: "gold" };
const TEXT: Record<Estimator, string> = { ols: "text-c2", ridge: "text-sage", lasso: "text-gold" };
const LAMBDAS = logspace(-2, 3, 26);

export default function RegularizationBattle() {
  const t = useT();
  const [p, setP] = useState<Params>(() => ({ ...DEFAULTS, ...loadSavedParams<Params>("regularization-battle") }));
  const [trial, setTrial] = useState(0);
  const [showGrid, setShowGrid] = useState(true);
  const [showEq, setShowEq] = useState(true);
  const [showTrue, setShowTrue] = useState(true);
  const centerRef = useRef<HTMLDivElement>(null);
  const { hypothesis: _h, ...cfg } = p;
  const key = JSON.stringify(cfg);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const result = useMemo(() => runBattle(cfg), [key]);
  const { lambdaRidge: _r, lambdaLasso: _l, trials: _t, ...dataCfg } = cfg;
  const sensKey = JSON.stringify(dataCfg) + cfg.trials;
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const sens = useMemo(() => lambdaSensitivity(cfg, LAMBDAS, Math.min(cfg.trials, 10)), [sensKey]);
  const sel = Math.min(trial, p.trials - 1);
  const trio = result.runs.slice(3 * sel, 3 * sel + 3);
  const set = (q: Partial<Params>) => setP((o) => ({ ...o, ...q }));

  const { ref } = useCanvas((ctx, { w, h }) => {
    const pal = readPalette();
    const padL = 44;
    const padR = 12;
    const padT = showEq ? 64 : 16;
    const padB = 28;
    const P = p.features;
    const all = [...trio.flatMap((r) => r.w), ...result.trueW].filter(Number.isFinite);
    const M = Math.max(0.5, ...all.map(Math.abs)) * 1.1;
    const Y = (v: number) => padT + ((M - v) / (2 * M)) * (h - padT - padB);
    const slot = (w - padL - padR) / P;
    const bw = Math.max(2, (slot * 0.8) / 3);
    if (showGrid) {
      ctx.strokeStyle = pal.grid;
      ctx.fillStyle = pal.muted;
      ctx.font = "10px var(--font-jetbrains)";
      for (const v of [-M / 1.1, -M / 2.2, 0, M / 2.2, M / 1.1]) {
        ctx.beginPath();
        ctx.moveTo(padL, Y(v));
        ctx.lineTo(w - padR, Y(v));
        ctx.stroke();
        ctx.fillText(fmt(v, 2), 4, Y(v) + 3);
      }
    }
    ctx.strokeStyle = pal.lineStrong;
    ctx.beginPath();
    ctx.moveTo(padL, Y(0));
    ctx.lineTo(w - padR, Y(0));
    ctx.stroke();
    for (let j = 0; j < P; j++) {
      const x0 = padL + j * slot + slot * 0.1;
      trio.forEach((r, k) => {
        const v = r.w[j];
        if (!Number.isFinite(v)) return;
        ctx.fillStyle = pal[COLOR[r.estimator]];
        const top = Math.min(Y(v), Y(0));
        ctx.fillRect(x0 + k * bw, top, bw - 1, Math.max(1, Math.abs(Y(v) - Y(0))));
      });
      if (showTrue) {
        ctx.strokeStyle = pal.ink;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(x0 - 1, Y(result.trueW[j]));
        ctx.lineTo(x0 + 3 * bw, Y(result.trueW[j]));
        ctx.stroke();
        ctx.lineWidth = 1;
      }
      if (P <= 30 || j % 2 === 0) {
        ctx.fillStyle = pal.muted;
        ctx.font = "10px var(--font-jetbrains)";
        ctx.fillText(String(j + 1), x0 + bw, h - padB + 14);
      }
    }
    if (showEq) {
      label(ctx, `trial ${sel + 1}: coefficients ŵⱼ for each estimator (same split)`, [14, 20], pal.ink, 13);
      let x = 14;
      for (const r of trio) {
        const s = `${NAME[r.estimator]}  test ${fmt(r.testMse, 3)}  nnz ${r.nonzero}`;
        label(ctx, s, [x, 42], pal[COLOR[r.estimator]], 12);
        x += ctx.measureText(s).width + 24;
      }
      if (showTrue) label(ctx, "— true w*", [x, 42], pal.ink, 12);
    }
  });

  const S = result.summary;
  const best = ESTIMATORS.reduce((a, b) => (S[b].meanTestMse < S[a].meanTestMse ? b : a));
  const ridgeBest = LAMBDAS[sens.ridge.indexOf(Math.min(...sens.ridge))];
  const lassoBest = LAMBDAS[sens.lasso.indexOf(Math.min(...sens.lasso))];
  const findings: Finding[] = [
    {
      kind: "observation",
      text: `${t({ en: "Trial", zh: "试验" })} ${sel + 1}: ${trio.map((r) => `${NAME[r.estimator]} test MSE ${fmt(r.testMse, 4)}, ${r.nonzero} nonzero`).join("; ")}.`,
    },
    {
      kind: "guarantee",
      text: t({
        en: `OLS has the lowest training MSE by construction (here: OLS ${fmt(S.ols.meanTrainMse, 3)}, ridge ${fmt(S.ridge.meanTrainMse, 3)}, lasso ${fmt(S.lasso.meanTrainMse, 3)}, averaged). Lasso with λ ≥ λmax = max|Xᵀy| (centred) returns w = 0. Ridge with λ > 0 has a unique solution even when n < p. No estimator is guaranteed to have the lowest test error.`,
        zh: `OLS 按构造具有最低训练 MSE（平均：OLS ${fmt(S.ols.meanTrainMse, 3)}、Ridge ${fmt(S.ridge.meanTrainMse, 3)}、Lasso ${fmt(S.lasso.meanTrainMse, 3)}）。λ ≥ λmax = max|Xᵀy|（中心化后）时 Lasso 给出 w = 0。λ > 0 时 Ridge 即使 n < p 也有唯一解。没有任何估计器保证测试误差最低。`,
      }),
    },
    {
      kind: "empirical",
      text: t({
        en: `Over ${p.trials} splits (seed ${p.seed}): mean test MSE OLS ${fmt(S.ols.meanTestMse, 4)} ± ${fmt(S.ols.sdTestMse, 3)}, ridge ${fmt(S.ridge.meanTestMse, 4)} ± ${fmt(S.ridge.sdTestMse, 3)}, lasso ${fmt(S.lasso.meanTestMse, 4)} ± ${fmt(S.lasso.sdTestMse, 3)} (± is the sd across splits). Lowest mean: ${NAME[best]}. Wins per split: OLS ${S.ols.wins}, ridge ${S.ridge.wins}, lasso ${S.lasso.wins}. On the λ grid, test MSE was lowest near λ ≈ ${fmt(ridgeBest, 3)} for ridge and λ ≈ ${fmt(lassoBest, 3)} for lasso. Holds for this data-generating process only.`,
        zh: `在 ${p.trials} 个划分上（种子 ${p.seed}）：平均测试 MSE OLS ${fmt(S.ols.meanTestMse, 4)} ± ${fmt(S.ols.sdTestMse, 3)}，Ridge ${fmt(S.ridge.meanTestMse, 4)} ± ${fmt(S.ridge.sdTestMse, 3)}，Lasso ${fmt(S.lasso.meanTestMse, 4)} ± ${fmt(S.lasso.sdTestMse, 3)}（± 为划分间标准差）。均值最低：${NAME[best]}。逐次获胜：OLS ${S.ols.wins}、Ridge ${S.ridge.wins}、Lasso ${S.lasso.wins}。λ 网格上 Ridge 在 λ ≈ ${fmt(ridgeBest, 3)}、Lasso 在 λ ≈ ${fmt(lassoBest, 3)} 附近测试 MSE 最低。仅对该数据生成过程成立。`,
      }),
    },
    { kind: "hypothesis", text: p.hypothesis.trim() || t({ en: "(none written yet)", zh: "（尚未填写）" }) },
    {
      kind: "explanation",
      text: t({
        en: "When n is small relative to p, OLS fits noise and its coefficients have high variance. Penalties trade a little bias for a large drop in variance. Lasso additionally matches a sparse truth by zeroing irrelevant features; with strongly correlated features it may pick one of a correlated group somewhat arbitrarily.",
        zh: "当 n 相对 p 较小时，OLS 会拟合噪声，系数方差很大；惩罚以少量偏差换取方差的大幅下降。Lasso 还能通过置零无关特征匹配稀疏的真实模型；特征高度相关时它可能较随意地只选其中之一。",
      }),
    },
  ];

  const below = (
    <div className="grid gap-6 px-4 py-5 lg:grid-cols-2">
      <div>
        <h3 className="mb-2 font-mono text-[11px] uppercase tracking-[0.12em] text-muted">{t({ en: "Sensitivity to λ (mean test MSE)", zh: "对 λ 的敏感性（平均测试 MSE）" })}</h3>
        <LineChart
          ariaLabel="Mean test MSE as a function of lambda for ridge and lasso, with OLS as a flat reference"
          logX
          logY
          xLabel="λ"
          series={[
            { label: "Ridge", xs: LAMBDAS, values: sens.ridge, color: "sage" },
            { label: "Lasso", xs: LAMBDAS, values: sens.lasso, color: "gold" },
            { label: "OLS", xs: LAMBDAS, values: LAMBDAS.map(() => sens.ols), color: "c2", dash: [4, 4] },
          ]}
          height={190}
        />
        <p className="mt-1 text-[11px] text-muted">
          {t({ en: `Averaged over the first ${Math.min(p.trials, 10)} splits; the same splits are used for every λ and both penalties.`, zh: `对前 ${Math.min(p.trials, 10)} 个划分取平均；每个 λ 和两种惩罚都使用相同划分。` })}
        </p>
        <h3 className="mb-2 mt-6 font-mono text-[11px] uppercase tracking-[0.12em] text-muted">{t({ en: "Findings", zh: "结论" })}</h3>
        <Findings items={findings} />
      </div>
      <div>
        <div className="mb-2 flex items-center justify-between">
          <h3 className="font-mono text-[11px] uppercase tracking-[0.12em] text-muted">{t({ en: "Results", zh: "结果" })}</h3>
          <ExportResults name={`regularization-battle-seed${p.seed}`} rows={() => battleRows(result)} json={() => ({ experiment: "regularization-battle", params: p, trueW: result.trueW, summary: result.summary, sensitivity: sens, rows: battleRows(result) })} />
        </div>
        <table className="w-full border border-line text-left font-mono text-[11.5px] tabular-nums">
          <thead className="bg-surface text-muted">
            <tr>
              <th className="px-2 py-1"></th>
              <th className="px-2 py-1">train MSE</th>
              <th className="px-2 py-1">test MSE (sd)</th>
              <th className="px-2 py-1">nnz</th>
              <th className="px-2 py-1">‖ŵ−w*‖</th>
              <th className="px-2 py-1">wins</th>
            </tr>
          </thead>
          <tbody>
            {ESTIMATORS.map((e) => (
              <tr key={e} className="border-t border-line">
                <td className={`px-2 py-1 ${TEXT[e]}`}>{NAME[e]}</td>
                <td className="px-2 py-1">{fmt(S[e].meanTrainMse, 4)}</td>
                <td className="px-2 py-1">
                  {fmt(S[e].meanTestMse, 4)} ({fmt(S[e].sdTestMse, 3)})
                </td>
                <td className="px-2 py-1">{fmt(S[e].meanNonzero, 3)}</td>
                <td className="px-2 py-1">{fmt(S[e].meanCoefError, 3)}</td>
                <td className="px-2 py-1">{S[e].wins}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="mt-1 text-[11px] text-muted">{t({ en: "Means over all trials. nnz counts |ŵⱼ| > 10⁻⁸.", zh: "所有试验的均值。nnz 统计 |ŵⱼ| > 10⁻⁸ 的个数。" })}</p>
        <div className="mt-4">
          <Slider label={t({ en: "Show trial", zh: "显示试验" })} value={sel + 1} min={1} max={p.trials} step={1} onChange={(v) => setTrial(Math.round(v) - 1)} />
        </div>
        <div className="mt-5">
          <FindingLegend />
        </div>
      </div>
    </div>
  );

  return (
    <Workspace
      meta={meta}
      centerRef={centerRef}
      center={<canvas ref={ref} className="h-full w-full" role="img" aria-label="Coefficient bars for OLS, ridge and lasso on the same split, with the true weights" />}
      right={
        <>
          <ResearchDesign
            question={{ en: "On identical train/test splits, which of OLS, ridge and lasso predicts best, and how much does the answer depend on λ?", zh: "在相同的训练/测试划分上，OLS、Ridge、Lasso 谁预测最好？答案在多大程度上依赖 λ？" }}
            hypothesis={p.hypothesis}
            setHypothesis={(hypothesis) => set({ hypothesis })}
            independent={{ en: "Estimator (OLS, ridge λ_R, lasso λ_L)", zh: "估计器（OLS、Ridge λ_R、Lasso λ_L）" }}
            dependent={{ en: "Test MSE, train MSE, number of nonzero weights, ‖ŵ − w*‖", zh: "测试 MSE、训练 MSE、非零权重数、‖ŵ − w*‖" }}
            placeholder={{ en: "e.g. With n close to p and a sparse truth, lasso has the lowest test error.", zh: "例如：当 n 接近 p 且真实模型稀疏时，Lasso 的测试误差最低。" }}
            controlled={{ en: "The split in each trial, features p, true w*, noise σ, correlation ρ, n_train, n_test, seed", zh: "每次试验的划分、特征数 p、真实 w*、噪声 σ、相关性 ρ、训练/测试样本数、种子" }}
          />
          <Section title={t({ en: "Data-generating process", zh: "数据生成过程" })}>
            <Slider label={t({ en: "Features p", zh: "特征数 p" })} value={p.features} min={2} max={40} step={1} onChange={(features) => set({ features, sparsity: Math.min(p.sparsity, features) })} />
            <Slider label={t({ en: "Nonzero true weights", zh: "真实非零权重数" })} value={p.sparsity} min={0} max={p.features} step={1} onChange={(sparsity) => set({ sparsity })} />
            <Slider label={t({ en: "Training samples n", zh: "训练样本 n" })} value={p.nTrain} min={5} max={300} step={1} onChange={(nTrain) => set({ nTrain })} />
            <Slider label={t({ en: "Noise σ", zh: "噪声 σ" })} value={p.noise} min={0} max={5} step={0.05} onChange={(noise) => set({ noise })} />
            <Slider label={t({ en: "Feature correlation ρ", zh: "特征相关性 ρ" })} value={p.correlation} min={0} max={0.95} step={0.05} onChange={(correlation) => set({ correlation })} />
            <Slider label={t({ en: "Trials", zh: "试验次数" })} value={p.trials} min={1} max={60} step={1} onChange={(trials) => set({ trials })} />
            <Note>{t({ en: "x ~ N(0, Σ) with Σᵢⱼ = ρ^|i−j|, y = xᵀw* + ε, ε ~ N(0, σ²). Test set: 200 fresh points per trial.", zh: "x ~ N(0, Σ)，Σᵢⱼ = ρ^|i−j|，y = xᵀw* + ε，ε ~ N(0, σ²)。每次试验测试集为 200 个新样本。" })}</Note>
          </Section>
          <Section title={t({ en: "Penalties", zh: "惩罚" })}>
            <Slider label="\lambda_{\text{ridge}}" tex value={p.lambdaRidge} min={0} max={200} step={0.1} onChange={(lambdaRidge) => set({ lambdaRidge })} />
            <Slider label="\lambda_{\text{lasso}}" tex value={p.lambdaLasso} min={0} max={200} step={0.1} onChange={(lambdaLasso) => set({ lambdaLasso })} />
            <Note>{t({ en: "Penalties use the sum-of-squares scale ½‖y − Xw‖², so λ grows with n. λ is a penalty weight, not a constraint radius. The intercept is not penalised.", zh: "惩罚基于平方和尺度 ½‖y − Xw‖²，所以 λ 随 n 增大。λ 是惩罚权重，不是约束半径。截距不受惩罚。" })}</Note>
            <Toggle label={t({ en: "Show true weights w*", zh: "显示真实权重 w*" })} checked={showTrue} onChange={setShowTrue} />
            {p.nTrain <= p.features && <Note tone="warn">{t({ en: "n ≤ p: OLS is not unique; the minimum-norm solution (SVD pseudo-inverse) is used.", zh: "n ≤ p：OLS 解不唯一，使用最小范数解（SVD 伪逆）。" })}</Note>}
          </Section>
        </>
      }
      controls={
        <ExperimentControls
          experimentId="regularization-battle"
          title={t(meta.title)}
          onReset={() => { setP(DEFAULTS); setTrial(0); }}
          onRandomize={() => set({ seed: randomSeed() })}
          seed={[p.seed, (seed) => set({ seed })]}
          toggles={{ grid: [showGrid, setShowGrid], equations: [showEq, setShowEq] }}
          fullscreenRef={centerRef}
          canvasRef={ref}
          saveKind="result"
          getState={() => ({ ...p, summary: result.summary })}
        />
      }
      below={below}
      learning={battleContent}
    />
  );
}
