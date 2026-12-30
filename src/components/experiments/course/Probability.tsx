import { useState } from "react";
import { bi, Lab, useLab, Heat, Table, f, vec } from "./Lab";
import { bernoulli, corpus, mapCost } from "@/lib/ml/features";
import { LineChart } from "@/components/visualizations/LineChart";
export function Bernoulli() {
  const lab = useLab("classification:bernoulli", { a: [0, 0, 3, 0.1, bi("Smoothing a", "平滑系数 a")] }, false);
  const { p, t } = lab,
    [query, set] = useState(typeof lab.saved?.query === "string" ? lab.saved.query.slice(0, 100) : "sun star");
  const r = bernoulli(corpus, [0, 0, 0, 1, 1, 1], query, p.a);
  return (
    <Lab
      lab={lab}
      bar={lab.bar({ query }, () => set("sun star"))}
      formula={"\\theta_{cj}=(N_{cj}+a)/(n_c+2a)"}
      rule={bi(
        "Documents 0–2 belong to class 0. Vocabulary comes from training only. Conditional independence lets us add log θ for presence and log(1−θ) for absence. Repeats count once.",
        "文档 0–2 属于第 0 类。仅用训练集建词表。条件独立时，出现加 log θ，未出现加 log(1−θ)，重复只算一次。",
      )}
      code={"theta=(X[y==c].sum(0)+a)/((y==c).sum()+2*a)\nscore=np.log(prior)+np.log(np.where(x,theta,1-theta)).sum()"}
    >
      <label>
        {t(bi("Test words", "待分类单词"))}
        <input
          className="ml-2 max-w-full border border-line p-2"
          maxLength={100}
          value={query}
          onChange={(e) => set(e.target.value)}
        />
      </label>
      <Table
        head={["i", t(bi("Text", "文本")), ...r.vocab]}
        rows={[...corpus.map((s, i) => [i, s, ...r.X[i]]), ["?", query, ...r.x]]}
      />
      <Heat M={r.classes.map((c) => c.theta)} label="θ" />
      <Table
        head={["c", "P(c)", "log P(xⱼ|c)", "log P(c,x)", "P(c|x)"]}
        rows={r.classes.map((c, i) => [i, c.prior, vec(c.terms), f(c.log), r.posterior?.[i] ?? "—"])}
      />
      {!r.posterior && (
        <p className="text-danger">
          {t(bi("Both classes assign zero probability. Increase a to normalize.", "两类均为零概率，无法归一化。请增大 a。"))}
        </p>
      )}
    </Lab>
  );
}
export function MapEstimate() {
  const g = bi("Gaussian", "高斯"),
    l = bi("Laplace", "拉普拉斯");
  const lab = useLab(
    "bayes-mle:map",
    {
      noise: [0, [g, l], bi("Noise", "噪声")],
      prior: [1, [bi("None", "无"), g, l], bi("Prior", "先验")],
      s: [1, 0.1, 3, 0.1, bi("Noise scale s", "噪声尺度 s")],
      t: [1, 0.1, 4, 0.1, bi("Prior scale τ", "先验尺度 τ")],
      w: [1, -3, 6, 0.1, bi("Coefficient w", "系数 w")],
    },
    false,
  );
  const { p } = lab,
    y = [1, 2, 2, 2, 9],
    cost = (w: number) => mapCost(y, w, p.noise, p.prior, p.s, p.t),
    r = cost(p.w),
    xs = Array.from({ length: 91 }, (_, i) => i / 10 - 3),
    a = xs.map(cost);
  return (
    <Lab
      lab={lab}
      formula={"L=-\\log p(y|w)-\\log p(w)"}
      rule={bi(
        "Unit inputs, no intercept. Each Gaussian costs r²/(2s²)+log(s√(2π)), Laplace costs |r|/s+log(2s). Apply the same formula to w with scale τ for the prior. Multiply the sum by s² or s to read off λ for ridge or lasso. Laplace noise gives robust absolute residuals.",
        "单位输入，无截距。高斯每项 r²/(2s²)+log(s√(2π))，拉普拉斯每项 |r|/s+log(2s)。先验将 r 换成 w，尺度换成 τ。总和乘 s² 或 s 后读出岭或 Lasso 的 λ。拉普拉斯噪声对应稳健绝对残差。",
      )}
      code={
        "nll = ((y-w)**2/(2*s**2)+np.log(s*np.sqrt(2*np.pi))).sum()\nmap_cost = nll + w**2/(2*tau**2) + np.log(tau*np.sqrt(2*np.pi))"
      }
    >
      <p>
        y = [{vec(y)}] · λ ≈ {f(r.lambda)}
      </p>
      <LineChart
        ariaLabel="MLE / MAP"
        xLabel="w"
        marker={p.w}
        height={300}
        series={[
          { label: "MLE", values: a.map((x) => x.nll), xs, color: "c2" },
          { label: "MAP", values: a.map((x) => x.total), xs, color: "gold", dash: [4, 3] },
        ]}
      />
      <Table head={["w", "−log p(y|w)", "−log p(w)", "Σ"]} rows={[[p.w, r.nll, r.penalty, r.total]]} />
    </Lab>
  );
}
