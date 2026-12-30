import { useMemo, useState } from "react";
import { bi, Lab, savedIndex, useLab, Plot, Table, vec, f, Heat } from "./Lab";
import { multiFit, perceptron } from "@/lib/ml/scores";
import { createRng } from "@/lib/math/random";
const corners = [
  [-1, -1],
  [1, -1],
  [-1, 1],
  [1, 1],
];
export function Perceptron() {
  const lab = useLab(
    "classification:perceptron",
    {
      data: [0, [bi("Separable", "线性可分"), bi("XOR", "异或")], bi("Data", "数据")],
      step: [1, 0, 25, 1, bi("Updates", "更新次数")],
    },
    false,
  );
  const { p, t, set } = lab,
    y = p.data ? [1, -1, -1, 1] : [-1, 1, -1, 1],
    { w, next, history } = perceptron(corners, y, p.step);
  return (
    <Lab
      lab={lab}
      formula={"y_i w^T x_i\\le0\\Rightarrow w'=w+y_ix_i"}
      rule={bi(
        "Augment x with 1. Update the first mistake including a tie. XOR admits no separating line.",
        "将 1 加到输入开头。找第一个错分或平局点更新。异或没有线性分界。",
      )}
      code={"if y[i]*(X[i]@w)<=0: w += y[i]*X[i]"}
    >
      <Plot
        X={corners}
        Y={y.map((x) => +(x > 0))}
        selected={next}
        score={([x, y]) => +(w[0] + w[1] * x + w[2] * y >= 0)}
        label={t(bi("Perceptron", "感知机"))}
      />
      <button className="text-gold" disabled={next < 0 || p.step === 25} onClick={() => set({ step: p.step + 1 })}>
        {next < 0 ? t(bi("Separated", "已分开")) : t(bi("Update mistake", "更新错分点")) + " · i=" + next}
      </button>
      <Table head={["t", "b", "w₁", "w₂"]} rows={history.map((r, i) => [i, ...r])} />
    </Lab>
  );
}
export default function Multi() {
  const lab = useLab("multiclass", {
    ovr: [0, [bi("Softmax", "Softmax"), bi("One vs rest", "一对其余")], bi("Method", "方法")],
    steps: [20, 0, 100, 1, bi("Steps", "步数")],
  });
  const { p, t } = lab,
    [i, select] = useState(savedIndex(lab.saved?.i, 36));
  const { X, y, r } = useMemo(() => {
    const rng = createRng(p.seed),
      y = Array.from({ length: 36 }, (_, i) => i % 3),
      X = y.map((c) => [rng.normal(c - 1, 0.56), rng.normal(c === 1 ? 1 : -0.65, 0.65)]);
    return { X, y, r: multiFit(X, y, !!p.ovr, p.steps) };
  }, [p]);
  return (
    <Lab
      lab={lab}
      bar={lab.bar({ i }, () => select(0))}
      rule={bi(
        "X is n×d, W is d×C, Z=XW+1bᵀ. Subtract each row maximum before exponentiating. Independent OvR sigmoids need not sum to one. Both gradients use the mean over samples without penalties.",
        "X 为 n×d，W 为 d×C，Z=XW+1bᵀ。指数前减行最大值。独立 OvR 概率无需和为 1。两者均用无惩罚样本平均梯度。",
      )}
      formula={"R=(P-Y)/n,\\quad G_W=X^TR,\\quad g_b=R^T\\mathbf1"}
      code={"Z = X @ W + b\nE = np.exp(Z-Z.max(1,keepdims=True))\nP = E / E.sum(1,keepdims=True)\ndW = X.T @ (P-Y)/len(X)"}
    >
      <Plot
        label={t(bi("Three classes", "三类样本"))}
        X={X}
        Y={y}
        selected={i}
        select={select}
        score={([x, y]) => {
          const z = r.b.map((v, k) => v + x * r.W[0][k] + y * r.W[1][k]);
          return z.indexOf(Math.max(...z));
        }}
      />
      <p>
        i={i} · L ≈ {f(r.loss)}
      </p>
      <Table
        head={["", "0", "1", "2"]}
        rows={[
          ["Zᵢ", ...r.Z[i]],
          ["Pᵢ", ...r.P[i]],
          ["Yᵢ", ...r.Y[i]],
          ["∂Zᵢ", ...r.R[i]],
          ["∂b", ...r.db],
          ...r.dW.map((r, i) => ["∂W" + i, ...r]),
        ]}
      />
      <div className="max-w-52">
        <Heat M={r.confusion} label={t(bi("True × predicted", "真实 × 预测"))} />
      </div>
      <p>∑Pᵢ ≈ {vec([r.P[i].reduce((a, b) => a + b, 0)])}</p>
    </Lab>
  );
}
