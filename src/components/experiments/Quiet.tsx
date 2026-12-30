import { useMemo, useState } from "react";
import { Workspace } from "@/components/studio/Workspace";
import { ExperimentControls, loadSavedParams } from "@/components/studio/ExperimentControls";
import { Slider, Segmented, Section } from "@/components/controls";
import { getExperiment } from "@/data/experiment-registry";
import { useT } from "@/i18n";
import { bi } from "@/data/cpsc340/curriculum";
import { pcaContent } from "@/data/learning/pca";
import { quiet } from "@/lib/ml/trace";

const meta = getExperiment("pca")!;
const initial = { a: 1, axis: 1, noise: 0, seed: 7, i: 0 };
function restore() {
  const p = loadSavedParams<typeof initial>("pca");
  return {
    a: bounded(p?.a, 1, 0.5, 14),
    axis: p?.axis === 0 ? 0 : 1,
    noise: bounded(p?.noise, 0, 0, 1),
    seed: Math.round(bounded(p?.seed, 7, -1e10, 1e10)),
    i: Math.round(bounded(p?.i, 0, 0, 3)),
  };
}
export function bounded(x: unknown, fallback: number, min: number, max: number) {
  return typeof x === "number" && Number.isFinite(x) && x >= min && x <= max ? x : fallback;
}
export default function Quiet() {
  const t = useT(),
    [p, set] = useState(restore),
    { a, axis, noise, seed, i } = p;
  const r = useMemo(() => quiet(a, axis, noise, seed), [a, axis, noise, seed]);
  const select = (i: number) => set((s) => ({ ...s, i })),
    f = (x: number) => String(Number(x.toFixed(4)));
  const titles = [bi("Original", "原始点"), bi("PC1 score", "一维得分"), bi("Rebuilt", "重构")];
  return (
    <Workspace
      meta={{
        ...meta,
        tagline: bi(
          "The quiet direction · Keep 99% of variance. Can you still tell the classes apart?",
          "低方差方向 · 保留约 99% 的方差，两类还能分开吗？",
        ),
      }}
      target="pca:quiet"
      centerClassName="px-4 py-4"
      center={
        <>
          <div className="grid grid-cols-3 gap-1 bg-bg2 py-4">
            {[r.X, r.Z, r.R].map((X, k) => (
              <figure key={k}>
                <figcaption className="text-center text-sm text-ink-dim">{t(titles[k])}</figcaption>
                <svg viewBox="-16 -17 32 34" className="w-full" aria-label={t(titles[k])}>
                  <path d="M-15 0H15 M0 -16V16" stroke="var(--line-strong)" strokeWidth=".15" />
                  {k !== 1 && (
                    <path
                      d={`M${-15 * r.direction[0]} ${15 * r.direction[1]}L${15 * r.direction[0]} ${-15 * r.direction[1]}`}
                      stroke="var(--gold)"
                      strokeDasharray=".6 .5"
                      strokeWidth=".15"
                    />
                  )}
                  {X.map(([x, y = 0], n) => (
                    <g
                      key={n}
                      transform={`translate(${x},${-y})`}
                      role="button"
                      tabIndex={0}
                      aria-label={`${n} · ${X[n].map(f)} · y=${r.labels[n]}`}
                      onClick={() =>
                        select(
                          k > 0 && r.conflict[n] && i === n
                            ? r.Z.findIndex(([z], j) => j !== n && Math.abs(z - r.Z[n][0]) < 1e-10)
                            : n,
                        )
                      }
                      onFocus={() => select(n)}
                      onKeyDown={(e) => {
                        if (e.key.startsWith("Arrow")) {
                          e.preventDefault();
                          select((i + (/Left|Up/.test(e.key) ? 3 : 1)) % 4);
                        }
                      }}
                      className="cursor-pointer"
                    >
                      <circle r="1.9" fill="transparent" />
                      {i === n && <circle r="1.65" fill="none" stroke="var(--ink)" strokeWidth=".2" />}
                      {r.labels[n] ? (
                        <path d="M0 -1.3L1.25 1H-1.25Z" stroke="var(--gold)" fill="none" strokeWidth=".3" />
                      ) : (
                        <circle r=".65" fill="var(--c2)" />
                      )}
                    </g>
                  ))}
                </svg>
              </figure>
            ))}
          </div>
          <div className="mt-3 grid grid-cols-3 gap-1 text-center">
            {[
              [bi("Variance kept", "解释方差"), r.ratio],
              [bi("Full input", "完整坐标"), 1],
              [bi("PC1 accuracy", "投影准确率"), r.best],
            ].map(([name, val], k) => (
              <div key={k}>
                <div className="font-serif text-xl sm:text-2xl text-gold">{Number(((val as number) * 100).toFixed(2))}%</div>
                <p className="text-xs text-muted">{t(name as ReturnType<typeof bi>)}</p>
              </div>
            ))}
          </div>
        </>
      }
      right={
        <Section title={t(bi("Four equal masses", "四个等概率点"))}>
          <Slider
            label={t(bi("Vertical amplitude", "竖直幅度"))}
            value={a}
            min={0.5}
            max={14}
            step={0.5}
            onChange={(a) => set({ ...p, a: bounded(a, 1, 0.5, 14) })}
          />
          <Segmented
            ariaLabel={t(bi("Label by sign", "标签方向"))}
            value={String(axis)}
            onChange={(v) => set({ ...p, axis: +v })}
            options={["sign(x₁)", "sign(x₂)"].map((label, i) => ({ value: String(i), label }))}
          />
          <Slider
            label={t(bi("Noise", "噪声"))}
            value={noise}
            min={0}
            max={1}
            step={0.01}
            onChange={(v) => set({ ...p, noise: bounded(v, 0, 0, 1) })}
          />
          <div className="text-xs text-gold">
            i = {i} · z ≈ {f(r.Z[i][0])} ·{" "}
            {r.conflict[i] ? t(bi("Conflicting labels", "标签冲突")) : t(bi("No label conflict", "无标签冲突"))}
          </div>
          <p className="text-sm text-ink-dim">
            {t(
              bi(
                "No standardization. Fit without labels. Circles are class 0, triangles class 1. Accuracy is the exact best deterministic lookup on these four atoms, never a generalization estimate. Noise may separate scores.",
                "不标准化，拟合不使用标签。圆形为 0 类，三角为 1 类。准确率是四点有限分布上的最优确定性查表结果，不能估计泛化。加噪可能使得分分开。",
              ),
            )}
          </p>
          {r.tie && (
            <p className="text-gold">{t(bi("Equal eigenvalues. This direction is one of many.", "特征值相等，主方向不唯一。"))}</p>
          )}
        </Section>
      }
      controls={
        <ExperimentControls
          title={t(meta.title)}
          experimentId="pca"
          seed={[seed, (seed) => set({ ...p, seed })]}
          onReset={() => set(initial)}
          getState={() => ({ ...p, mode: "quiet" })}
        />
      }
      below={
        <div className="lab-scroll">
          <table className="lab-table">
            <thead>
              <tr>
                <th>i</th>
                <th>X</th>
                <th>y</th>
                <th>zᵢ = (xᵢ−μ)ᵀu</th>
                <th>μ + zᵢu</th>
                <th>{t(bi("Conflict", "冲突"))}</th>
              </tr>
            </thead>
            <tbody>
              {r.X.map((x, n) => (
                <tr key={n} onClick={() => select(n)} aria-selected={i === n}>
                  <td>
                    <button onFocus={() => select(n)}>{n}</button>
                  </td>
                  <td>{x.map(f).join(", ")}</td>
                  <td>{r.labels[n]}</td>
                  <td>{f(r.Z[n][0])}</td>
                  <td>{r.R[n].map(f).join(", ")}</td>
                  <td>{r.conflict[n] ? "×" : "–"}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {r.X.map((_, n) => (
            <button
              key={n}
              onFocus={() => select(n)}
              onClick={() => select(n)}
              className={"p-2 font-mono text-xs " + (n === i ? "text-gold" : "text-muted")}
            >
              Z[{n}]=Xc[{n}]@u
            </button>
          ))}
        </div>
      }
      learning={{
        ...pcaContent,
        math: [
          {
            title: bi("Variance and collisions", "方差与重合"),
            tex: "\\rho=\\max(100,a^2)/(100+a^2),\\quad A^*=\\sum_z\\max_c n_{zc}/4",
            text: bi(
              "Without noise the cross terms cancel by symmetry, so the axes diagonalize covariance. At a=1 the ratio is 100/101. A single prediction per score can only choose its majority class. With noise recompute the eigensystem.",
              "无噪声时对称性使交叉项抵消，协方差为对角阵。a=1 时比例为 100/101。每个得分只能预测一个类别，最优选择为多数类。加噪后重新做特征分解。",
            ),
          },
          ...pcaContent.math,
        ],
      }}
    />
  );
}
