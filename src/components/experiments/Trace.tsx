import { useRef, useEffect } from "react";
import { useT } from "@/i18n";
import { bi } from "@/data/cpsc340/curriculum";
import { logisticTrace } from "@/lib/ml/trace";
import { Tex } from "@/components/learning/Tex";
import { fmt } from "@/lib/math/numeric";
export function Trace({
  F,
  y,
  w,
  lambda,
  lr,
  i,
  select,
  column,
  setColumn,
}: {
  F: number[][];
  y: number[];
  w: number[];
  lambda: number;
  lr: number;
  i: number;
  select: (n: number) => void;
  column: number;
  setColumn: (n: number) => void;
}) {
  const t = useT(),
    j = Math.min(column, w.length - 1),
    r = logisticTrace(F, y, w, lambda, lr, j),
    f = (x: number) => fmt(x, 5);
  const list = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const box = list.current,
      row = box?.querySelector<HTMLElement>("tr[aria-selected=true]");
    if (box && row) box.scrollTop = row.offsetTop - box.clientHeight / 2;
  }, [i]);
  return (
    <div className="space-y-3 text-sm text-ink-dim">
      <h2 className="font-serif text-xl text-ink">
        {t(bi("Trace one update", "追踪一次更新"))} · F ∈ ℝ
        <sup>
          {F.length}×{w.length}
        </sup>
      </h2>
      <p>
        {t(
          bi(
            "Which point pushes hardest? Select a point, row or code term. Column 0 is the intercept.",
            "哪个点影响最大？选择点、表格行或代码项。第 0 列对应截距。",
          ),
        )}
      </p>
      <div className="flex flex-wrap gap-4">
        <label>
          j{" "}
          <select className="bg-bg2" value={j} onChange={(e) => setColumn(+e.target.value)}>
            {w.map((_, k) => (
              <option key={k}>{k}</option>
            ))}
          </select>
        </label>
        <span>
          ∇L[{j}] ≈ {f(r.grad[j])}
        </span>
        <span>
          H[{j},{j}] ≈ {f(r.Hjj)}
        </span>
        <span>
          w′[{j}] ≈ {f(r.next[j])}
        </span>
      </div>
      <div className="lab-scroll font-mono text-xs text-gold">
        F[{i},:] ≈ [{F[i].map(f).join(", ")}]
      </div>
      <div ref={list} className="lab-scroll relative max-h-56">
        <table className="lab-table">
          <thead className="sticky top-0 bg-bg2">
            <tr>
              {["i", "F[i,j]", "y", "z", "p", "p−y", "Fᵢⱼ(pᵢ−yᵢ)/n"].map((h) => (
                <th key={h}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {r.rows.map((a, k) => (
              <tr key={k} aria-selected={k === i} onClick={() => select(k)}>
                <td>
                  <button
                    onFocus={() => select(k)}
                    onKeyDown={(e) => {
                      if (["ArrowUp", "ArrowDown"].includes(e.key)) {
                        e.preventDefault();
                        const row = e.currentTarget.closest("tr")!;
                        (e.key === "ArrowUp" ? row.previousElementSibling : row.nextElementSibling)?.querySelector("button")?.focus();
                      }
                    }}
                  >
                    {k}
                  </button>
                </td>
                {[F[k][j], y[k], a.z, a.p, a.r, a.g].map((v, m) => (
                  <td key={m}>{f(v)}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="lab-scroll flex gap-3">
        {r.rows.slice(Math.max(0, i - 2), i + 3).map((_, k) => {
          const n = Math.max(0, i - 2) + k;
          return (
            <button key={n} onFocus={() => select(n)} onClick={() => select(n)} className={n === i ? "text-gold" : "text-ink-dim"}>
              <Tex math={`F_{${n},${j}}(p_{${n}}-y_{${n}})/n`} />
              <code className="block whitespace-nowrap text-xs">
                F[{n},{j}] * r[{n}] / n
              </code>
            </button>
          );
        })}
      </div>
      <details>
        <summary>{t(bi("From logit to update", "从得分到参数更新"))}</summary>
        <ol className="space-y-2 border-l border-line pl-3 py-2">
          <li>
            1 · z = Fw · z[{i}] ≈ {f(r.rows[i].z)} · σ(z) ≈ {f(r.rows[i].p)}
          </li>
          <li>
            2 · {t(bi("Derivative of softplus minus the label", "softplus 导数减标签"))} · pᵢ − yᵢ ≈ {f(r.rows[i].r)}
          </li>
          <li>
            3 · {t(bi("Chain rule through the linear map", "线性映射的链式法则"))} · Fᵢⱼ(pᵢ−yᵢ)/n ≈ {f(r.rows[i].g)}
          </li>
          <li>
            4 · {t(bi("Sum rows and add the slope penalty", "按行汇总再加斜率惩罚"))} · λ(Dw)ⱼ ≈ {f(j ? lambda * w[j] : 0)} · ∇ⱼL ≈{" "}
            {f(r.grad[j])}
          </li>
          <li>
            5 · wⱼ − η∇ⱼL ≈ {f(w[j])} − {lr} × ({f(r.grad[j])}) ≈ {f(r.next[j])}
          </li>
        </ol>
      </details>
      <p>
        {t(bi("Central difference", "中心差分"))} (h=10⁻⁵) ≈ {f(r.central)} · |Δ| ≈ {Math.abs(r.central - r.grad[j]).toExponential(2)}
      </p>
    </div>
  );
}
