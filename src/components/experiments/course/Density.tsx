import { useMemo, useState } from "react";
import { bi, Lab, savedIndex, useLab, Plot, Table, f } from "./Lab";
import { dbscan, densityData, outliers } from "@/lib/ml/density";
import { Btn } from "@/components/controls";
const groups = [
  bi("Moons", "双月"),
  bi("Mixed density", "混合密度"),
  bi("Small group + isolated", "小簇与孤立点"),
  bi("Constant", "常数"),
  bi("Zero MAD", "MAD 为零"),
];
export function Density() {
  const lab = useLab("clustering:dbscan", {
    data: [0, groups.slice(0, 3), bi("Data", "数据")],
    eps: [0.39, 0.1, 1.4, 0.01, bi("Radius ε", "半径 ε")],
    min: [4, 2, 12, 1, bi("minPts incl. self", "minPts 含自身")],
  });
  const { t, p, saved } = lab;
  const X = useMemo(() => densityData(p.seed, p.data), [p.seed, p.data]);
  const r = useMemo(() => dbscan(X, p.eps, p.min), [X, p.eps, p.min]);
  const [i, select] = useState(typeof saved?.i === "number" && Number.isInteger(saved.i) && saved.i >= 0 ? saved.i : 0),
    [state, move] = useState({
      p,
      n: typeof saved?.step === "number" && Number.isInteger(saved.step) && saved.step >= 0 ? saved.step : r.steps.length,
    });
  const n = state.p === p ? Math.min(state.n, r.steps.length) : r.steps.length;
  const [x, y] = X[i] ?? X[0],
    idx = X[i] ? i : 0,
    N = r.neighbours[idx];
  return (
    <Lab
      lab={lab}
      bar={lab.bar({ step: n, i: idx }, () => select(0))}
      formula={"N_i=\\{j:\\|x_i-x_j\\|_2\\le\\epsilon\\}"}
      rule={bi(
        "Core points expand the queue. A border point joins but cannot expand. Noise is unassigned at the end. One radius may merge dense groups before reaching sparse ones.",
        "核心点扩展队列。边界点可加入但不扩展。最终未分配的点为噪声。单一半径可能先合并稠密簇，仍遗漏稀疏簇。",
      )}
      code={"D = np.linalg.norm(X[:,None]-X[None,:],axis=2)\ncore = (D<=eps).sum(1)>=min_pts"}
    >
      <Plot X={X} Y={r.steps[n - 1] ?? X.map(() => -1)} select={select} selected={idx} label="DBSCAN">
        <ellipse
          cx={((x + 3) * 500) / 6}
          cy={170 - 68 * y}
          rx={(p.eps * 500) / 6}
          ry={p.eps * 68}
          stroke="var(--gold)"
          fill="none"
          strokeDasharray="5 3"
        />
      </Plot>
      <div className="flex items-center gap-2">
        <Btn onClick={() => move({ p, n: 0 })}>{t(bi("Start", "起点"))}</Btn>
        <Btn onClick={() => move({ p, n: n - 1 })} disabled={!n}>
          −
        </Btn>
        {n}/{r.steps.length}
        <Btn disabled={n === r.steps.length} onClick={() => move({ p, n: n + 1 })}>
          +
        </Btn>
        <Btn onClick={() => move({ p, n: r.steps.length })}>{t(bi("Finish", "终点"))}</Btn>
      </div>
      <p>
        i={idx} · N ({N.length}) = [{N.join(", ")}]
      </p>
      <p>
        {t(bi("Final status", "最终状态"))} ·{" "}
        {t(r.core[idx] ? bi("Core", "核心点") : r.labels[idx] < 0 ? bi("Noise", "噪声") : bi("Border", "边界点"))} · {r.count}{" "}
        {t(bi("clusters", "簇"))}
      </p>
    </Lab>
  );
}
export function Outliers() {
  const lab = useLab("outlier-detection", {
    data: [2, groups, bi("Data", "数据")],
    k: [5, 1, 5, 1, bi("Neighbour k", "近邻 k")],
    metric: [
      2,
      [bi("|z|", "标准分数"), bi("MAD", "中位绝对偏差"), bi("k-NN", "近邻距离"), bi("Centroid", "质心距离")],
      bi("Score", "分数"),
    ],
  });
  const { p, t } = lab;
  const { X, r } = useMemo(() => {
    const X = densityData(p.seed, p.data);
    return { X, r: outliers(X, p.k, p.seed) };
  }, [p.seed, p.data, p.k]);
  const [selected, select] = useState(savedIndex(lab.saved?.i, X.length));
  const i = selected < X.length ? selected : 0;
  const scores = r.map((a) => a[p.metric]),
    max = Math.max(...scores.map((x) => x ?? 0));
  return (
    <Lab
      lab={lab}
      bar={lab.bar({ i }, () => select(0))}
      formula={"z=(x_1-\\mu)/s,\\quad MAD=\\mathrm{med}|x_1-\\mathrm{med}(x_1)|"}
      rule={bi(
        "First two scores use x₁. The other two use both coordinates. k excludes self. Triangles mark the top score, squares values above half the maximum. These are distances or scores, never class probabilities.",
        "前两项只看 x₁，后两项用双坐标。k 不计自身。三角为最高分，方块高于最高分一半。分数与距离并非分类概率。",
      )}
      code={"m = np.median(x)\nmad = np.median(np.abs(x-m))\nif mad>0: score = .67449*np.abs(x-m)/mad"}
    >
      <Plot
        X={X}
        selected={i}
        select={select}
        Y={scores.map((v) => (!v ? 0 : v === max ? 2 : v > max / 2 ? 1 : 0))}
        label={t(bi("Outlier scores", "异常分数"))}
      />
      {r.some((a) => a.includes(null)) && (
        <p>
          {t(
            bi(
              "Zero spread makes the corresponding score undefined. Change data or metric.",
              "尺度为零，相应分数无定义。请换数据或指标。",
            ),
          )}
        </p>
      )}
      <p>
        {t(bi("Selected score", "所选分数"))} ≈ {scores[i] == null ? "—" : f(scores[i]!)}
      </p>
      <Table
        head={["i", "|z|", "MAD", "k-NN", "K=2"]}
        rows={r.map((a, i) => [i, ...a.map((v) => v ?? "—")])}
        selected={i}
        onSelect={select}
      />
    </Lab>
  );
}
