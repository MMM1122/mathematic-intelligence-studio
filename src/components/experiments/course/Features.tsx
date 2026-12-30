import { useMemo, useState } from "react";
import { loadSavedParams } from "@/components/studio/ExperimentControls";
import { Lab, bi, useLab, Table, Plot, vec, f } from "./Lab";
import { selection, describe, transform, sample, type Row } from "@/lib/ml/features";
import { Btn } from "@/components/controls";
export function Selection() {
  const lab = useLab("feature-selection", {
    size: [2, 1, 5, 1, bi("Subset size", "子集大小")],
    lambda: [2, 0, 12, 0.1, bi("Penalty λ", "惩罚 λ")],
  });
  const { t, p } = lab,
    r = useMemo(() => selection(p.seed, p.size, p.lambda), [p]);
  return (
    <Lab
      lab={lab}
      formula={"\\mathrm{AIC}=2k-2\\ell,\\quad \\mathrm{BIC}=k\\log n-2\\ell"}
      rule={bi(
        "Gaussian OLS, k counts slopes, intercept and variance. Exhaustive L0 search counts nonzeros, so we cap the search at six features. Forward selection never revisits a choice. The last column deliberately selects outside CV. Optimism varies by seed.",
        "高斯 OLS 的 k 计入斜率、截距和方差。L0 计非零数，穷举限六维。前向贪心不回退，不保证全局最优。最后一列故意在交叉验证外筛选，乐观程度随种子变化。",
      )}
      code={
        "for train, val in folds:\n    cols = select(X[train], y[train])\n    model = fit(X[train][:,cols], y[train])\n    error = mse(model, X[val][:,cols], y[val])"
      }
    >
      <p>{t(bi("x₁ tracks x₀. Which other feature carries signal?", "x₁ 与 x₀ 相关。还有哪个特征带信号？"))}</p>
      {r.map((m, i) => (
        <div key={i}>
          <p>
            {[t(bi("Exhaustive", "穷举")), t(bi("Forward", "前向")), "L1", "L2"][i]} · {m.features.join(", ")}
          </p>
          <div className="grid grid-cols-6 gap-1">
            {Array.from({ length: 6 }, (_, j) => {
              const x = m.w[m.features.indexOf(j)] ?? 0;
              return (
                <div key={j} className="bg-bg2 text-center font-mono text-xs">
                  <div className="h-1 bg-gold" style={{ width: (100 * Math.abs(x)) / Math.max(1, ...m.w.map(Math.abs)) + "%" }} />x{j}
                  <br />
                  {f(x)}
                </div>
              );
            })}
          </div>
        </div>
      ))}
      <Table
        head={["", "AIC", "BIC", "MSE", "CV", t(bi("Leak ⚠", "泄漏 ⚠"))]}
        rows={r.map((m, i) => [
          ["L0", "→", "L1", "L2"][i],
          i < 2 ? m.aic : "–",
          i < 2 ? m.bic : "–",
          m.mse,
          m.cv,
          i < 2 ? m.leak : "–",
        ])}
      />
      <details>
        <summary>{t(bi("Reveal generator", "查看生成机制"))}</summary>y = x₀ + 0.55x₅ + ε
      </details>
    </Lab>
  );
}
const valid = (x: unknown): x is Row =>
  Array.isArray(x) &&
  x.length === 4 &&
  (x[0] === null || (Number.isFinite(x[0]) && Math.abs(x[0]) <= 1e4)) &&
  Number.isFinite(x[1]) &&
  Math.abs(x[1]) <= 1e4 &&
  x.slice(2).every((v) => typeof v === "string" && v.length < 50);
export function Data() {
  const preset = loadSavedParams<{ mode: string }>("data-exploration");
  const features = (preset ? preset.mode : new URLSearchParams(location.search).get("mode")) === "features";
  const lab = useLab(
    features ? "data-exploration:features" : "data-exploration",
    Object.fromEntries(
      [
        bi("Standardize x", "标准化 x"),
        bi("Mean imputation", "均值填补"),
        bi("One-hot", "独热"),
        bi("Interaction", "交互项"),
        bi("Word presence", "单词出现"),
      ].map((l, i) => [i, [features ? 1 : 0, [bi("Off", "关闭"), bi("On", "开启")], l]]),
    ),
    false,
  );
  const { t, p, saved } = lab;
  const [rows, set] = useState<Row[]>(() =>
    Array.isArray(saved?.rows) && saved.rows.length === 8 && saved.rows.every(valid) ? saved.rows : sample,
  );
  const change = (i: number, j: number, v: string | number | null) =>
    set(rows.map((r, k) => (i === k ? (r.map((x, l) => (j === l ? v : x)) as Row) : r)));
  const s = describe(rows),
    out = transform(rows, [p[0], p[1], p[2], p[3], p[4]]);
  const x = (v: number) => (s ? 10 + (280 * (v - s.q[0])) / (s.q[4] - s.q[0] || 1) : 0);
  return (
    <Lab
      lab={lab}
      bar={lab.bar({ rows }, () => set(sample))}
      formula={"z=(x-\\mu_{tr})/s_{tr},\\quad IQR=Q_3-Q_1"}
      rule={bi(
        "Explore all rows. Fit transforms on rows 0–5 only. Last two rows are validation. Unseen categories map to zeros. Outliers stretch the axis and can hide structure. The box uses min and max whiskers.",
        "概览全部行，变换只拟合第 0–5 行，末两行为验证集。未见类别映射全零。极值拉长坐标轴，可能掩盖结构。箱线图须端为最小和最大值。",
      )}
      code={"mu = np.nanmean(train)\ns = np.nanstd(train)\nz = (np.where(np.isnan(x),mu,x)-mu)/s"}
    >
      <div className="flex flex-wrap">
        <Btn onClick={() => change(4, 0, 80)}>{t(bi("Extreme", "极端值"))}</Btn>
        <Btn onClick={() => change(2, 0, null)}>{t(bi("Missing", "缺失"))}</Btn>
        <Btn onClick={() => change(7, 2, "Z")}>{t(bi("Unseen", "未见类别"))}</Btn>
      </div>
      {s && (
        <>
          <div className="grid grid-cols-2 gap-2">
            <svg viewBox="0 0 300 200" aria-label={t(bi("Histogram and box plot", "直方与箱线图"))}>
              {Array.from({ length: 8 }, (_, i) => {
                const count = s.xs.filter((v) => Math.min(7, Math.floor((x(v) - 10) / 35)) === i).length;
                return <rect key={i} x={10 + i * 35} width={32} height={15 * count} y={130 - 15 * count} fill="var(--c2)" />;
              })}
              <path d={`M${x(s.q[0])} 165H${x(s.q[4])}`} stroke="var(--ink)" />
              <rect x={x(s.q[1])} y={150} width={x(s.q[3]) - x(s.q[1])} height={30} fill="var(--gold)" />
              <path d={`M${x(s.q[2])} 150v30`} stroke="var(--bg)" strokeWidth={3} />
            </svg>
            <Plot
              X={rows.flatMap(([v, y]) => (v === null ? [] : [[v, y]]))}
              range={[s.q[0] - 1, s.q[4] + 1, Math.min(...rows.map((r) => r[1])) - 1, Math.max(...rows.map((r) => r[1])) + 1]}
              label={t(bi("Scatter", "散点图"))}
            />
          </div>
          <p>
            {t(bi("Missing x", "x 缺失"))} · {rows.length - s.xs.length} · μ ≈ {f(s.mean)} · σ ≈ {f(s.sd)} · IQR ≈ {f(s.iqr)} · Q = [
            {vec(s.q)}]
          </p>
        </>
      )}
      <Table
        head={["i", "x", "y", t(bi("Group", "类别")), t(bi("Text", "文本"))]}
        rows={rows.map((r, i) => [
          i,
          ...r.map((v, j) => (
            <input
              key={j}
              className="w-16 bg-bg2 p-1"
              aria-label={`[${i},${j}]`}
              type={j < 2 ? "number" : "text"}
              maxLength={40}
              value={v ?? ""}
              onChange={(e) =>
                change(i, j, j < 2 ? (!e.target.value && !j ? null : Math.max(-1e4, Math.min(+e.target.value, 1e4))) : e.target.value)
              }
            />
          )),
        ])}
      />
      {out ? (
        <Table
          head={["i", "x", "y", ...(p[2] ? out.categories : []), ...(p[3] ? ["xy"] : []), ...(p[4] ? out.vocab : [])]}
          rows={out.X.map((r, i) => [i, ...r.map((x) => x ?? "—")])}
        />
      ) : (
        <p>{t(bi("Restore observed training values with nonzero spread.", "请恢复有观测值且方差非零的训练列。"))}</p>
      )}
    </Lab>
  );
}
