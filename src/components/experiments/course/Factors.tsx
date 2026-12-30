import { useMemo, useState } from "react";
import { useT } from "@/i18n";
import { bi, Lab, savedIndex, useLab, Heat, Table, Plot, vec, f } from "./Lab";
import { ratings, ratingMask, recommend, comparePCA, lowRank } from "@/lib/ml/factors";
import { createRng } from "@/lib/math/random";
import { transpose } from "@/lib/linear-algebra/matrix";
export function SVD() {
  const lab = useLab("pca:svd", { k: [1, 1, 2, 1, bi("Rank", "秩")], z: [8, 0, 16, 0.5, bi("Outlier height", "异常点高度")] });
  const { p, t } = lab;
  const { X, r } = useMemo(() => {
    const rng = createRng(p.seed),
      X = Array.from({ length: 20 }, (_, i) => [(i - 10) / 2, (i - 10) / 4 + rng.normal(0, 0.2)]);
    X.push([0, p.z]);
    return { X, r: comparePCA(X, p.k, p.seed) };
  }, [p]);
  return (
    <Lab
      lab={lab}
      formula={"X_c=U\\Sigma V^T,\\quad S=V\\Sigma^2V^T/(n-1)"}
      rule={bi(
        "PCA keeps the top right singular directions. The robust fit minimizes Σ log cosh of entry errors on the same centred matrix by alternating gradient steps. The mean itself remains sensitive. Compare the same metric across fits.",
        "PCA 取前几个右奇异方向。稳健近似在相同中心化矩阵上交替梯度更新，最小化逐元素 log cosh 误差之和。均值本身仍敏感。请用相同指标比较。",
      )}
      code={"U,s,Vt = np.linalg.svd(X-X.mean(0),full_matrices=False)\nR = (U[:,:k]*s[:k])@Vt[:k]+X.mean(0)"}
    >
      <p>
        σ ≈ [{vec(r.S)}] · {t(bi("Retained variance", "解释方差"))} ≈ {f(r.ratio)}
      </p>
      {[r.recon, r.robust.recon.map((row) => row.map((v, i) => v + r.center[i]))].map((a, k) => (
        <div key={k}>
          <p>{k ? t(bi("Smooth low rank", "平滑低秩")) : "SVD / PCA"}</p>
          <Plot label="X → R" range={[-6, 6, -5, 17]} X={[...X, ...a]} Y={[...X.map(() => 0), ...a.map(() => 1)]} />
        </div>
      ))}
      <Table
        head={["", "MSE", "Σ log cosh"]}
        rows={[
          ["SVD", r.error, r.loss],
          [t(bi("Robust", "稳健")), r.robust.error, r.robustLoss],
        ]}
      />
    </Lab>
  );
}
const tiles = Array.from({ length: 8 }, (_, i) =>
  Array.from({ length: 9 }, (_, j) => Number(j % 3 === i % 3) + Number(Math.floor(j / 3) === Math.floor(i / 3))),
);
const tile = (r: number[]) => [r.slice(0, 3), r.slice(3, 6), r.slice(6)];
export function Factors() {
  const lab = useLab("factorization", {
    kind: [0, [bi("PCA", "主成分"), bi("Sparse coding", "稀疏编码"), bi("NMF", "非负分解")], bi("Constraint", "约束")],
    k: [2, 1, 4, 1, bi("Rank", "秩")],
    lambda: [0.15, 0, 1, 0.05, bi("Sparse λ", "稀疏 λ")],
  });
  const { p } = lab,
    [i, pick] = useState(savedIndex(lab.saved?.i, tiles.length));
  const r = useMemo(() => lowRank(tiles, p.k, p.kind, p.seed, p.lambda), [p]);
  return (
    <Lab
      lab={lab}
      bar={lab.bar({ i }, () => pick(0))}
      formula={"X\\approx HB^T,\\quad \\|B_j\\|_2\\le1"}
      rule={bi(
        "PCA centres and uses orthogonal bases. Sparse coding adds λ‖H‖₁ to half squared error. NMF projects both factors onto nonnegative values. Unit-ball columns prevent arbitrary rescaling. Alternating optimization can settle at local solutions.",
        "PCA 中心化并使用正交基。稀疏编码给半平方误差添加 λ‖H‖₁。NMF 将两个因子投影至非负区域。字典列限于单位球，防止任意缩放。交替优化可能停在局部解。",
      )}
      code={"R = H @ B.T\nerr = ((X-R)**2).sum()/len(X)\nB /= np.maximum(1,np.linalg.norm(B,axis=0))"}
    >
      <div className="grid grid-cols-2 gap-5">
        <Heat M={tile(tiles[i])} label="X" />
        <Heat M={tile(r.recon[i])} label="R" />
      </div>
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        {transpose(r.B).map((b, j) => (
          <Heat key={j} M={tile(b)} label={"B" + j} />
        ))}
      </div>
      <p>MSE ≈ {f(r.error)}</p>
      <Table head={["i", "H"]} rows={r.H.map((row, i) => [i, vec(row)])} selected={i} onSelect={pick} />
    </Lab>
  );
}
function valid(x: unknown): x is number[][] {
  return (
    Array.isArray(x) &&
    x.length === 5 &&
    x.every((r) => Array.isArray(r) && r.length === 4 && r.every((n) => Number.isFinite(n) && n >= 0 && n <= 5))
  );
}
export function Recommendations() {
  const lab = useLab("factorization:recommendations", {
    rank: [2, 1, 4, 1, bi("Latent dimensions", "潜在维度")],
    missing: [0.15, 0, 1, 0.05, bi("Missing fraction target", "目标缺失比例")],
    lambda: [0.1, 0, 4, 0.05, bi("Penalty λ", "惩罚 λ")],
    steps: [40, 1, 100, 1, bi("Passes", "轮数")],
  });
  const { p, saved } = lab,
    t = useT();
  const [R, edit] = useState(valid(saved?.R) ? saved.R : ratings);
  const [roles, mark] = useState<number[][]>(valid(saved?.roles) ? saved.roles : ratings.map((r) => r.map(() => 3)));
  const { mask, r } = useMemo(() => {
    const mask = ratingMask(roles, p.missing, p.seed);
    return { mask, r: recommend(R, mask, p.rank, p.lambda, p.seed, p.steps) };
  }, [p, R, roles]);
  const change = (a: number[][], i: number, j: number, x: number) =>
    a.map((row, k) => row.map((v, l) => (k === i && l === j ? x : v)));
  return (
    <Lab
      lab={lab}
      bar={lab.bar({ R, roles }, () => {
        edit(ratings);
        mark(ratings.map((r) => r.map(() => 3)));
      })}
      formula={"\\tfrac12\\sum_{(i,j)\\in T}(u_i^Tv_j-r_{ij})^2+\\tfrac\\lambda2(\\|U\\|_F^2+\\|V\\|_F^2)"}
      rule={bi(
        "Click T (train), H (held out) or · (missing) to cycle roles. Manual overrides survive resampling. Zero is a rating. Cold rows or columns have no training support and are excluded. Each update uses both old vectors, η=.035 and penalties divided by observation counts.",
        "点击 T（训练）、H（留出）或 ·（缺失）切换角色。手动设置优先。零也是评分。冷启动行列无训练依据，不计入评估。同步用两个旧向量更新，η=.035，惩罚除以相应观测次数。",
      )}
      code={"e = u @ v - rating\nu,v = u-eta*(e*v+lam*u/nu), v-eta*(e*u+lam*v/nv)"}
    >
      <div className="grid grid-cols-4 gap-1">
        {R.map((row, i) =>
          row.map((v, j) => (
            <div key={i + "-" + j} className={"bg-bg2 p-1 text-center " + (mask[i][j] === 2 ? "text-gold" : "")}>
              <input
                type="number"
                min={0}
                max={5}
                className="w-10"
                aria-label={`R[${i},${j}]`}
                value={v}
                onChange={(e) => edit(change(R, i, j, Math.max(0, Math.min(5, +e.target.value))))}
              />
              <button
                className="p-2"
                aria-label={`M[${i},${j}] = ${["·", "T", "H"][mask[i][j]]}`}
                onClick={() => mark(change(roles, i, j, (mask[i][j] + 1) % 3))}
              >
                {["·", "T", "H"][mask[i][j]]}
              </button>
              <p>→ {r.cold(i, j) ? "—" : f(r.prediction[i][j])}</p>
            </div>
          )),
        )}
      </div>
      <p>
        {r.rmse === null
          ? t(bi("No supported holdout. Add train and holdout cells.", "无可评估留出项，请增加训练和留出评分。"))
          : `RMSE ≈ ${f(r.rmse)} · ${t(bi("Mean", "均值"))} ≈ ${f(r.baseline!)} · n=${r.used}`}
      </p>
      {r.skipped > 0 && (
        <p>
          {t(bi("Cold starts skipped", "跳过冷启动"))} · {r.skipped}
        </p>
      )}
      {r.pair && (
        <Table head={["[i,j] = " + r.pair.join(","), ""]} rows={r.first.map((v, i) => [["u", "v", "u′", "v′"][i], vec(v)])} />
      )}
    </Lab>
  );
}
