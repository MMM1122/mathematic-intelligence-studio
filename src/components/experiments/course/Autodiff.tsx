import Link from "next/link";
import { useState } from "react";
import { Lab, bi, savedIndex, useLab, Table, f } from "./Lab";
import { autodiff } from "@/lib/ml/autodiff";
import { usePlayback } from "@/components/visualizations/useCanvas";
import { useSpaceToPlay } from "@/components/studio/ExperimentControls";
const names = ["x", "y", "u", "v", "f"],
  coords = [
    [70, 55],
    [70, 195],
    [212, 125],
    [355, 55],
    [447, 165],
  ];
export default function Autodiff() {
  const lab = useLab(
    "autodiff",
    {
      x: [2, -10, 10, 0.1, bi("Input x", "输入 x")],
      y: [3, -10, 10, 0.1, bi("Input y", "输入 y")],
      direction: [0, [bi("x", "x"), bi("y", "y")], bi("Seed tangent", "种子切向量")],
      step: [0, 0, 7, 1, bi("Step", "步骤")],
      power: [5, 1, 14, 1, bi("h = 10⁻ᵏ · k", "h = 10⁻ᵏ · k")],
    },
    false,
  );
  const { p, set, t } = lab;
  const [i, select] = useState(savedIndex(lab.saved?.i, names.length, 2));
  const advance = (n: number) => {
    set({ step: p.step + n });
    return p.step + n < 7;
  };
  const pb = usePlayback(advance, 1);
  useSpaceToPlay(pb.toggle);
  const r = autodiff(p.x, p.y, p.direction, p.step, 10 ** -p.power);
  const lines = ["dx = " + Number(!p.direction), "dy = " + p.direction, "u = x*y", "v = u*u", "f = v+u"];
  const active = [p.direction, 2, 3, 4, 4, 4, 3, 2][p.step];
  const rules = [
    bi("Choose an input basis vector.", "选一个输入基向量。"),
    bi("Product rule", "乘积法则"),
    bi("Square rule", "平方求导"),
    bi("Add tangents", "切向量相加"),
    bi("Seed the output adjoint with 1.", "输出伴随量置 1。"),
    bi("Copy the sum adjoint down both edges.", "加法的伴随量传给两条边。"),
    bi("Add the second path to u.", "把第二条路径累加到 u。"),
    bi("Multiply by the other factor.", "乘以另一个因子。"),
  ];
  return (
    <Lab
      lab={lab}
      bar={lab.bar(
        { i },
        () => {
          pb.setPlaying(false);
          select(2);
        },
        {
          ...pb,
          clock: p.step + "/7",
          restart: () => set({ step: 0 }),
          stepForward: () => advance(1),
          stepBack: () => advance(-1),
          canBack: p.step > 0,
        },
      )}
      formula={"u=xy,\\quad v=u^2,\\quad f=v+u"}
      rule={bi(
        "Forward mode propagates a directional derivative. Reverse mode accumulates contributions from every child. Overwriting u’s adjoint loses the direct path. Tiny h can cause cancellation.",
        "正向模式传递方向导数，反向模式累加每个子节点的贡献。覆盖 u 的伴随量会漏掉直接路径。h 过小可能造成相消。",
      )}
      code={"u = x*y\nbar_u = 1\nbar_u += 2*u\nbar_x,bar_y = y*bar_u,x*bar_u"}
    >
      <p className="text-gold">
        {p.step} · {t(rules[p.step])}
      </p>
      <svg viewBox="0 0 530 260" className="w-full">
        <defs>
          <marker id="flow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto">
            <path d="M0 0L10 5L0 10Z" fill="var(--gold)" />
          </marker>
        </defs>
        {[
          [0, 2],
          [1, 2],
          [2, 3],
          [2, 4],
          [3, 4],
        ].map((pair) => {
          const [a, b] = p.step < 4 ? pair : [pair[1], pair[0]],
            dx = coords[b][0] - coords[a][0],
            dy = coords[b][1] - coords[a][1],
            scale = 44 / Math.hypot(dx, dy);
          return (
            <line
              key={a + "-" + b}
              markerEnd="url(#flow)"
              x1={coords[a][0]}
              x2={coords[b][0] - scale * dx}
              y1={coords[a][1]}
              y2={coords[b][1] - scale * dy}
              stroke={a === i || b === i ? "var(--gold)" : "var(--line-strong)"}
              strokeWidth="2"
              strokeDasharray={p.step >= 4 ? "6 4" : undefined}
            />
          );
        })}
        {coords.map(([x, y], j) => (
          <g
            key={j}
            role="button"
            tabIndex={0}
            aria-label={names[j]}
            transform={`translate(${x},${y})`}
            onClick={() => select(j)}
            onFocus={() => select(j)}
            onKeyDown={(e) => {
              if (e.key.startsWith("Arrow")) {
                e.preventDefault();
                select((i + (/Left|Up/.test(e.key) ? 4 : 1)) % 5);
              }
            }}
            className="cursor-pointer"
          >
            <circle
              r="42"
              fill={active === j ? "var(--surface2)" : "var(--bg2)"}
              stroke={i === j ? "var(--gold)" : "var(--line-strong)"}
              strokeWidth="2"
            />
            <text textAnchor="middle" fill="var(--ink)" fontSize="22">
              {names[j]}
            </text>
            <text y="20" textAnchor="middle" fill="var(--gold)" fontSize="13">
              {j <= p.step + 1 ? f(r.values[j]) : "?"}
            </text>
          </g>
        ))}
      </svg>
      <Table
        head={["", t(bi("Value", "前向值")), t(bi("Tangent", "切向量")), t(bi("Adjoint", "伴随量"))]}
        selected={i}
        onSelect={select}
        rows={names.map((n, k) => [
          n,
          k <= p.step + 1 ? r.values[k] : "—",
          k <= p.step + 1 ? r.tangent[k] : "—",
          p.step >= 4 ? r.adj[k] : "—",
        ])}
      />
      <div className="flex flex-wrap gap-4">
        {lines.map((x, j) => (
          <button key={x} className={"font-mono " + (j === i ? "text-gold" : "")} onClick={() => select(j)} onFocus={() => select(j)}>
            {p.step < 4 ? x : ["bar_x = y*bar_u", "bar_y = x*bar_u", "bar_u += 2*u*bar_v", "bar_v += bar_f", "bar_f = 1"][j]}
          </button>
        ))}
      </div>
      {p.step === 7 && (
        <p>
          {t(bi("Numerical derivative", "数值导数"))} ≈ {f(r.diff)} · |Δ| ≈ {Math.abs(r.diff - r.adj[p.direction]).toExponential(3)}
        </p>
      )}
      <Link className="block text-gold" href="/machine-learning/neural-networks">
        {t(bi("Backpropagation in the MLP", "多层感知机的反向传播"))} →
      </Link>
    </Lab>
  );
}
