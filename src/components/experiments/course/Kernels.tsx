import { useMemo, useState } from "react";
import { bi, Lab, savedIndex, useLab, Plot, Table, Heat, f, vec } from "./Lab";
import { gram, kernelFit } from "@/lib/ml/scores";
import { createRng } from "@/lib/math/random";
import { makeDataset, dotv } from "@/lib/ml/classification";
import { Btn } from "@/components/controls";
function phi([x, y]: number[]) {
  return [x * x, Math.SQRT2 * x * y, y * y];
}
export default function Kernels() {
  const lab = useLab("kernels", {
    kind: [2, [bi("Linear", "线性"), bi("Polynomial", "多项式"), bi("Gaussian", "高斯")], bi("Kernel", "核函数")],
    sigma: [0.7, 0.1, 2, 0.1, bi("Width σ", "宽度 σ")],
    degree: [2, 1, 4, 1, bi("Degree", "次数")],
    lambda: [0.01, 0, 0.3, 0.005, bi("Penalty λ", "惩罚 λ")],
  });
  const { p, t, set } = lab;
  const [[i, j], pick] = useState([savedIndex(lab.saved?.i, 20), savedIndex(lab.saved?.j, 20, 1)]),
    [search, run] = useState(lab.saved?.search === true),
    [confirm, lock] = useState<typeof p>();
  const data = useMemo(() => [20, 14, 30].map((n, k) => makeDataset("circles", n, 0.19, createRng(p.seed + 71 * k))), [p.seed]);
  const [{ X, y }, val, test] = data;
  const model = useMemo(() => kernelFit(X, y, p.kind, p.sigma, p.degree, p.lambda), [X, y, p]);
  const grid = useMemo(
    () =>
      !search
        ? []
        : [0.25, 0.7, 2].flatMap((s) =>
            [0, 0.025, 0.15].map((l) => {
              const m = kernelFit(X, y, 2, s, 2, l);
              return [s, l, m.error(X, y), m.error(val.X, val.y)];
            }),
          ),
    [search, X, y, val],
  );
  const a = X[i],
    b = X[j],
    cross = gram(val.X, X, p.kind, p.sigma, p.degree);
  const choose = (i: number, j: number) => pick([i, j]);
  return (
    <Lab
      lab={lab}
      bar={lab.bar({ i, j, search }, () => {
        pick([0, 1]);
        run(false);
        lock(undefined);
      })}
      formula={"\\nabla_\\alpha L=K(p-y)/n+\\lambda K\\alpha"}
      rule={bi(
        "f=Kα+b, p=σ(f). Mean cross-entropy plus λαᵀKα/2. Symmetry gives Kᵀ=K. The intercept is free. Euclidean L2 on explicit RBF weights is different. Tiny σ isolates each point. Choose by validation, then confirm.",
        "f=Kα+b，p=σ(f)。平均交叉熵加 λαᵀKα/2。由对称性 Kᵀ=K。截距不惩罚。显式 RBF 系数的欧氏 L2 惩罚不同。σ 太小会孤立样本。只用验证集选择，再确认。",
      )}
      code={
        "K = kernel(X,X)\nr = sigmoid(K @ alpha+b)-y\ndalpha = K @ r/len(y) + lam*K@alpha\ndb = r.mean()\nfnew = kernel(Xnew,X) @ alpha + b"
      }
    >
      <div className="grid items-center gap-4 xl:grid-cols-[1.15fr_1fr]">
        <Plot
          X={X}
          Y={y}
          select={(n) => choose(n, j)}
          selected={i}
          score={model.predict}
          label={t(bi("Kernel decision regions", "核分类边界"))}
        />
        <Heat M={model.K} label="K" i={i} j={j} choose={choose} />
      </div>
      <p>
        {p.kind === 2 ? "k(x,z) = exp(−‖x−z‖² / 2σ²)" : p.kind === 1 ? "k(x,z) = (xᵀz) ^ " + p.degree : "k(x,z) = xᵀz"} ·{" "}
        {t(bi("160 full-batch steps", "160 次全批量更新"))}
      </p>
      <div className="flex flex-wrap gap-x-5 font-mono text-gold">
        <span>
          {t(bi("Train error", "训练错误率"))} ≈ {f(model.error(X, y))}
        </span>
        <span>
          {t(bi("Validation error", "验证错误率"))} ≈ {f(model.error(val.X, val.y))}
        </span>
      </div>
      <p>
        {t(bi("Select a Gram cell or point. Rows and columns are training examples.", "选择 Gram 单元格或样本点，行列均为训练样本。"))}
      </p>
      <div className="lab-scroll">
        <code className="block text-xs">
          Z[{i}] = K[{i},:] @ alpha + b · α[{j}] ≈ {f(model.alpha[j])} · b ≈ {f(model.b)}
        </code>
        {[i, (i + 1) % X.length].map((k) => (
          <button
            className={"mr-4 font-mono " + (k === i ? "text-gold" : "")}
            key={k}
            onClick={() => choose(k, j)}
            onFocus={() => choose(k, j)}
          >
            K[{k},{j}] = k(X[{k}],X[{j}]) ≈ {f(model.K[k][j])}
          </button>
        ))}
      </div>
      <p className="font-mono text-xs">
        {t(bi("Degree-two identity", "二次核恒等式"))} · φᵢ ≈ [{vec(phi(a))}] · φⱼ ≈ [{vec(phi(b))}]
      </p>
      <p>
        φ(x) = (x₁², √2 x₁x₂, x₂²) · φᵢᵀφⱼ ≈ {f(dotv(phi(a), phi(b)))} · (xᵢᵀxⱼ)² ≈ {f(dotv(a, b) ** 2)}
      </p>
      <details>
        <summary>
          K(new, train) · {val.X.length} × {X.length}
        </summary>
        <p className="font-mono break-words">K[0,:] ≈ {vec(cross[0])}</p>
      </details>
      <div className="flex flex-wrap gap-2">
        <Btn variant="outline" onClick={() => run(!search)}>
          {t(bi("RBF grid search", "RBF 网格搜索"))}
        </Btn>
        <Btn onClick={() => lock(p)}>{t(bi("Confirm and evaluate on test", "确认并查看测试集"))}</Btn>
        {p === confirm && (
          <span>
            {t(bi("Test error", "测试错误率"))} ≈ {f(model.error(test.X, test.y))}
          </span>
        )}
      </div>
      {search && (
        <p className="text-xs">
          {t(bi("First minima (σ, λ) · training", "首个最优组合 (σ, λ) · 训练"))}{" "}
          {grid
            .find((row) => row[2] === Math.min(...grid.map((r) => r[2])))
            ?.slice(0, 2)
            .join(", ")}{" "}
          · {t(bi("validation", "验证"))}{" "}
          {grid
            .find((row) => row[3] === Math.min(...grid.map((r) => r[3])))
            ?.slice(0, 2)
            .join(", ")}
        </p>
      )}
      {search && (
        <Table
          head={["σ", "λ", t(bi("Train", "训练")), t(bi("Validation", "验证"))]}
          rows={grid.map(([s, l, a, b]) => [
            <button key={s} onClick={() => set({ kind: 2, sigma: s, lambda: l })}>
              {s} ↗
            </button>,
            l,
            a,
            b,
          ])}
          selected={grid.findIndex((r) => r[3] === Math.min(...grid.map((a) => a[3])))}
        />
      )}
    </Lab>
  );
}
