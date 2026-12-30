import { useMemo, useState } from "react";
import { bi, Lab, useLab, Table, vec } from "./Lab";
import { trainPair, noiseComparison } from "@/lib/ml/training";
import { LineChart } from "@/components/visualizations/LineChart";
import { Select } from "@/components/controls";
export default function Training() {
  const lab = useLab("neural-networks:training", {
    classes: [2, 2, 3, 1, bi("Classes", "类别数")],
    batch: [6, 1, 48, 1, bi("Batch size", "批量大小")],
    lr: [0.2, 0.01, 2, 0.01, bi("Learning rate", "学习率")],
    sym: [0, [bi("Glorot", "Glorot"), bi("Equal", "相同权重")], bi("Initialization", "初始化")],
    decay: [0, [bi("Constant", "固定"), bi("1/√epoch", "1/√轮数")], bi("Schedule", "调度")],
    early: [1, [bi("Off", "关闭"), bi("Restore best", "恢复最佳")], bi("Early stopping", "早停")],
    epochs: [22, 1, 40, 1, bi("Epochs", "轮数")],
  });
  const { p, t } = lab,
    [axis, change] = useState(typeof lab.saved?.axis === "string" && ["0", "1", "2"].includes(lab.saved.axis) ? lab.saved.axis : "2");
  const models = useMemo(() => trainPair(p.seed, p.classes, p.batch, p.lr, !!p.decay, !!p.sym, !!p.early, p.epochs), [p]);
  const noise = noiseComparison(p.seed),
    axes = [bi("Epoch", "轮数"), bi("Updates", "更新次数"), bi("Examples", "样本处理量")];
  const metric = t(bi("Mean cross-entropy", "平均交叉熵"));
  return (
    <Lab
      lab={lab}
      bar={lab.bar({ axis }, () => change("2"))}
      formula={"W_{t+1}=W_t-\\eta_t\\nabla_B L"}
      rule={bi(
        "Same initialization, 48 training and 24 validation points. Equal weights preserve hidden-unit symmetry. Dashed curves show validation. Stop after four epochs without improvement and restore the best validation weights. Gradients are full training norms at the restored state.",
        "共享初始化，训练 48 点，验证 24 点。等权初始化保持隐藏单元对称。虚线为验证曲线。连续四轮未改善则早停并恢复最佳验证权重。梯度范数来自最终权重的完整训练集。",
      )}
      code={"if val_loss < best_loss:\n    best_loss = val_loss\n    best = [W.copy() for W in weights]"}
    >
      <Select
        label={t(bi("Horizontal axis", "横轴"))}
        value={axis}
        onChange={change}
        options={axes.map((v, i) => ({ value: String(i), label: t(v) }))}
      />
      <LineChart
        ariaLabel={metric}
        height={275}
        xLabel={t(axes[+axis])}
        yLabel="L"
        series={models.flatMap(({ history }, i) =>
          (["train", "val"] as const).map((k) => ({
            xs: history.map((r, j) => [j, r.updates, 48 * j][+axis]),
            values: history.map((r) => r[k]),
            color: i ? ("c2" as const) : ("gold" as const),
            dash: k === "val" ? [4, 4] : undefined,
            label: (i ? "SGD " : "GD ") + t(k === "val" ? bi("validation", "验证") : bi("train", "训练")),
          })),
        )}
      />
      <Table
        head={["", t(bi("Train", "训练")), t(bi("Validation", "验证")), t(bi("Best epoch", "最佳轮数")), "‖∇W‖"]}
        rows={models.map((m, i) => [i ? "SGD" : "GD", m.final.train, m.final.val, m.bestEpoch, vec(m.final.norms)])}
      />
      <p>
        {metric} ·{" "}
        {t(
          bi("48 examples per epoch. Compare the two curves at the same x coordinate.", "每轮 48 个样本。在相同横坐标比较两条曲线。"),
        )}
      </p>
      <p>
        {t(
          bi(
            "Fixed η=0.3 on ½(w−a)². Gold samples a=±1, blue always uses a=0. Only the shared minimum removes gradient noise here.",
            "固定 η=0.3，损失 ½(w−a)²。金色随机取 a=±1，蓝色始终 a=0。本例共享极小点时梯度噪声消失。",
          ),
        )}
      </p>
      <LineChart
        ariaLabel="SGD"
        series={[
          { label: "±1", color: "gold", values: noise.map((a) => a[0]) },
          { label: "0", color: "c2", values: noise.map((a) => a[1]) },
        ]}
      />
    </Lab>
  );
}
