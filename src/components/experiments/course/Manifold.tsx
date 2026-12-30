import { useEffect, useState } from "react";
import { bi, Lab, useLab, Plot, Table, f } from "./Lab";
import type { manifold } from "@/lib/ml/manifold";
import { Btn } from "@/components/controls";
type Model = ReturnType<typeof manifold>;
const names = ["PCA", "MDS", "Isomap", "t-SNE"];
export default function Manifold() {
  const lab = useLab("manifold-learning", {
    data: [0, [bi("Roll", "卷带"), bi("Groups", "簇")], bi("Data", "数据")],
    k: [4, 1, 12, 1, bi("Neighbours", "近邻数")],
    perp: [6, 2, 20, 1, bi("Perplexity", "困惑度")],
    steps: [180, 10, 300, 10, bi("Iterations", "迭代次数")],
  });
  const { p, t } = lab;
  const index = (v: unknown, n: number) => (typeof v === "number" && Number.isInteger(v) && v >= 0 && v < 36 ? v : n);
  const [[a, b], select] = useState([index(lab.saved?.a, 0), index(lab.saved?.b, 14)]);
  const [result, save] = useState<{ p: typeof p; data?: Model }>(),
    [paused, pause] = useState(false);
  useEffect(() => {
    if (paused) return;
    let live = true;
    const worker = new Worker(new URL("./manifold.worker.ts", import.meta.url));
    worker.onmessage = (e) => {
      if (live) save({ p, data: e.data });
    };
    worker.onerror = () => {
      if (live) save({ p });
    };
    worker.postMessage(p);
    return () => {
      live = false;
      worker.terminate();
    };
  }, [paused, p]);
  const r = result?.p === p ? result.data : null;
  return (
    <Lab
      lab={lab}
      bar={lab.bar({ a, b }, () => {
        pause(false);
        select([0, 14]);
      })}
      rule={bi(
        "Select two points. Use top-k overlap to compare all four projections. Metric MDS uses raw stress. Isomap uses classical scaling of shortest paths on a symmetric union graph. Exact t-SNE minimizes KL(P‖Q). Its gaps do not measure global separation.",
        "选择两个点，比较前 k 个近邻重合率。度量 MDS 使用原始应力。Isomap 在对称并图最短路上做经典尺度分析。精确 t-SNE 最小化 KL(P‖Q)，簇间空白不能表示全局距离。",
      )}
      formula={"S=\\sum_{i<j}(d_{ij}-\\|z_i-z_j\\|)^2"}
      code={"d = np.linalg.norm(Z[:,None]-Z[None,:],axis=2)\nstress = (np.triu(D-d,1)**2).sum()"}
    >
      {!r ? (
        <>
          <p>
            {t(
              paused
                ? bi("Paused", "已暂停")
                : result?.p === p
                  ? bi("Worker unavailable. Reload to retry.", "计算线程不可用，请刷新重试。")
                  : bi("Embedding 36 points…", "正在嵌入 36 个点…"),
            )}
          </p>
          <Btn onClick={() => pause(!paused)}>{t(paused ? bi("Run", "运行") : bi("Cancel", "取消"))}</Btn>
        </>
      ) : (
        <>
          <p>
            ({a},{b}) · d ≈ {f(r.D[a][b])} · {t(bi("Graph", "图距离"))} ≈ {f(r.G[a][b])} · KL ≈ {f(r.kl)}
          </p>
          <div className="grid gap-3 md:grid-cols-2">
            {r.results.map((v, i) => {
              if (!v)
                return (
                  <p key={i} className="text-danger">
                    {t(bi("Isomap disconnected. Increase k.", "Isomap 图断连，请增大 k。"))}
                  </p>
                );
              const s = Math.max(0.01, ...v.Z.flat().map(Math.abs)) * 1.15;
              return (
                <figure key={i}>
                  <figcaption>
                    {names[i]} · d ≈ {f(v.E[a][b])}
                  </figcaption>
                  <Plot
                    label={names[i]}
                    X={v.Z}
                    range={[(-s * 500) / 340, (s * 500) / 340, -s, s]}
                    Y={v.Z.map((_, k) => (k === b ? 2 : v.neighbours[a].includes(k) ? 1 : 0))}
                    selected={a}
                    select={(n) => {
                      if (n !== a) select([n, a]);
                    }}
                  >
                    {i === 2 &&
                      r.A.map((row, j) =>
                        row.map(
                          (d, k) =>
                            j < k &&
                            Number.isFinite(d) && (
                              <line
                                key={j + "-" + k}
                                x1={250 + (170 * v.Z[j][0]) / s}
                                y1={170 - (170 * v.Z[j][1]) / s}
                                x2={250 + (170 * v.Z[k][0]) / s}
                                y2={170 - (170 * v.Z[k][1]) / s}
                                stroke="var(--line-strong)"
                              />
                            ),
                        ),
                      )}
                  </Plot>
                </figure>
              );
            })}
          </div>
          <p>
            N({a}) = {r.N[a].join(", ")} · stress ≈ {f(r.results[1]!.stress!)}
          </p>
          <Table
            head={["", t(bi("Neighbour retention", "邻域保留率")), "N"]}
            rows={r.results.map((m, i) => [names[i], m?.retained ?? "—", m?.neighbours[a].join(", ")])}
          />
        </>
      )}
    </Lab>
  );
}
