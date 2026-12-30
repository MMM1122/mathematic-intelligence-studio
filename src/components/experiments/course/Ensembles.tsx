import { useMemo } from "react";
import { loadSavedParams } from "@/components/studio/ExperimentControls";
import { bi, Lab, useLab, Plot, Table, f } from "./Lab";
import { ensemble } from "@/lib/ml/ensembles";
import { makeDataset } from "@/lib/ml/classification";
import { createRng } from "@/lib/math/random";
import { LineChart } from "@/components/visualizations/LineChart";
export default function Ensembles() {
  const preset = loadSavedParams<{ mode: string }>("ensembles");
  const boost = (preset ? preset.mode : new URLSearchParams(location.search).get("mode")) === "boosting";
  const lab = useLab(boost ? "ensembles:boosting" : "ensembles", {
    kind: [
      boost ? 3 : 0,
      [
        bi("Single tree", "单树"),
        bi("Bagging", "装袋"),
        bi("Random forest", "随机森林"),
        bi("AdaBoost", "自适应提升"),
        bi("Gradient boosting", "梯度提升"),
      ],
      bi("Method", "方法"),
    ],
    count: [8, 1, 24, 1, bi("Rounds", "轮数")],
    depth: [3, 1, 5, 1, bi("Depth except AdaBoost", "深度（AdaBoost 除外）")],
    eta: [0.5, 0.05, 1, 0.05, bi("Boosting rate", "提升学习率")],
  });
  const { p, t } = lab;
  const { d, r } = useMemo(() => {
    const d = makeDataset("moons", 48, 0.17, createRng(p.seed));
    return { d, r: ensemble(d, p.kind, p.count, p.depth, p.eta, p.seed) };
  }, [p]);
  const last = r.rounds.at(-1);
  const validation = useMemo(() => makeDataset("moons", 40, 0.17, createRng(p.seed + 771)), [p.seed]);
  const valError = validation.X.filter((x, i) => Number(r.score(x) >= 0) !== validation.y[i]).length / validation.y.length;
  return (
    <Lab
      lab={lab}
      formula={
        p.kind === 3
          ? "w_i'\\propto w_i\\exp(-\\alpha y_i h_i)"
          : p.kind === 4
            ? "-\\partial_f (y-f)^2/2=y-f"
            : "H=\\operatorname{sign}\\sum_t h_t"
      }
      rule={tRule()}
      code={
        p.kind === 4
          ? "residual = y - score\nscore += eta * tree_fit(X,residual).predict(X)"
          : p.kind === 3
            ? "alpha = eta*np.log((1-err)/err)/2\nw *= np.exp(-alpha*y*h)\nw /= w.sum()"
            : "idx = rng.integers(n,size=n)\ncounts = np.bincount(idx,minlength=n)\noob = counts == 0"
      }
    >
      {r.stop && (
        <p>
          {t(
            r.stop === "weak"
              ? bi("No advantage. Stop or change seed.", "弱学习器无优势，停止或更换种子。")
              : bi("Perfect stump. Stop and use its prediction.", "树桩已完全分类，停止并使用其预测。"),
          )}
        </p>
      )}
      <Plot
        X={d.X}
        Y={d.y}
        score={r.models.length ? (x) => Number(r.score(x) >= 0) : undefined}
        label={t(bi("Vote boundary", "投票边界"))}
      />
      {last && (
        <p>
          {t(bi("Training error", "训练错误率"))} ≈ {f(last.error)} · {t(bi("Validation error", "验证错误率"))} ≈ {f(valError)}
        </p>
      )}
      {r.oobError !== null && (
        <p>
          OOB ≈ {f(r.oobError)} · n={r.covered}
        </p>
      )}
      <LineChart
        height={120}
        ariaLabel={t(bi("Training error", "训练错误率"))}
        xLabel="t"
        series={[{ values: r.rounds.map((a) => a.error), color: "gold", points: true, label: t(bi("Training error", "训练错误率")) }]}
      />
      {last && (
        <Table
          head={[
            "i",
            "±1",
            t(p.kind === 3 ? bi("Next weight", "下一轮权重") : p.kind === 4 ? bi("Residual", "残差") : bi("Draws", "抽中次数")),
            "+ / −",
            "OOB n",
          ]}
          rows={d.X.map((x, i) => {
            const pos = r.models.filter((m) => m(x) >= 0).length;
            return [
              i,
              2 * d.y[i] - 1,
              p.kind === 3 ? last.weights[i] : p.kind === 4 ? last.residual[i] : last.counts[i],
              pos + " / " + (r.models.length - pos),
              r.oob[i].length,
            ];
          })}
        />
      )}
    </Lab>
  );
  function tRule() {
    return bi(
      "Last round below. Bags sample with replacement. Forests redraw one feature at every node. OOB votes exclude trees that saw the row. AdaBoost reweights mistakes with signed labels. Gradient boosting fits residuals. Correlated errors can survive voting.",
      "表中为最后一轮。装袋有放回抽样，森林每个节点重抽一个特征。袋外投票排除见过该行的树。AdaBoost 对 ±1 标签的错分点加权，梯度提升拟合残差。相关错误可能在投票后保留。",
    );
  }
}
