"use client";
import { useRef, useState } from "react";
import { type L, useT } from "@/i18n";
import { factorLessons, type FactorMode } from "@/data/learning/factorSteps";
import { bi, modes } from "@/data/cpsc340/curriculum";
import { getExperiment } from "@/data/experiment-registry";
import { apply, type M2, type V2 } from "@/lib/linear-algebra/maps2d";
import { column, dot, matvec, vscale, vsub } from "@/lib/linear-algebra/matrix";
import { eigenSteps, orthogonalSteps } from "@/lib/linear-algebra/factorSteps";
import { fmt } from "@/lib/math/numeric";
import { Workspace } from "@/components/studio/Workspace";
import { ExperimentControls, loadSavedParams, useSpaceToPlay } from "@/components/studio/ExperimentControls";
import { useCanvas, usePlayback } from "@/components/visualizations/useCanvas";
import { arrow, drawGrid, label, makeView, polyline, readPalette } from "@/lib/renderers/canvas";
import { Btn, Section } from "@/components/controls";
import { NumberField } from "@/components/reasoning/NumberField";
import { Tex } from "@/components/learning/Tex";

const n = (x: number) => (Number.isInteger(x) ? String(x) : fmt(x, 4));
const pair = (x: number[]) => "(" + x.map(n).join(", ") + ")";
const isVector = (x: unknown): x is V2 => Array.isArray(x) && x.length === 2 && x.every((v) => Number.isFinite(v) && Math.abs(v) <= 8);
const origin = [0, 0];
type Segment = [string, number[], number[]?];
type Frame = { vectors: Segment[]; formula: string; code: string; guide?: number[][] };
type Scene = { frames: Frame[]; note?: L; matrices: [string, number[][]][]; checks: string[] };
const frame = (vectors: Segment[], formula: string, code: string, guide?: number[][]): Frame => ({ vectors, formula, code, guide });

function axesScene(A: M2, x: V2, qr: boolean): Scene {
  const r = orthogonalSteps(A),
    { a, b } = r;
  const dependent =
    r.stop === "first"
      ? bi("The first column is zero at this scale. Start with a nonzero column.", "第一列在当前精度下为零。请选择非零首列。")
      : bi(
          "The residual vanishes at this scale. Move the second column off the first line.",
          "当前精度下余量为零。把第二列移出第一列所在的直线。",
        );
  const input: Segment[] = [
    ["a₁", a],
    ["a₂", b],
  ];
  const frames = [frame(input, "A=[a_1\\ a_2]", "a1, a2 = A.T")];
  if (qr) {
    const Q = r.stop ? r.H : r.Q;
    const Rx = matvec(r.R, x);
    frames.push(
      frame(
        [
          ["q₁", column(Q, 0)],
          ["q₂", column(Q, 1)],
        ],
        "Q^TQ=I_2",
        "Q, R = np.linalg.qr(A)",
        [a, b],
      ),
      frame(
        [
          ["x", x],
          ["Rx", Rx],
        ],
        "R=Q^TA,\\quad z=Rx",
        "z = R @ x",
      ),
      frame(
        [
          ["Rx", Rx],
          ["Ax", apply(A, x)],
        ],
        "Ax=Q(Rx)",
        "y = Q @ z",
        [column(Q, 0), column(Q, 1)],
      ),
    );
    return {
      frames,
      matrices: [
        ["Q", Q],
        ["R", r.R],
      ],
      checks: [
        "‖A−QR‖F ≈ " + n(r.stop ? r.qrError : r.error),
        "‖Rx‖ ≈ " + n(Math.hypot(...Rx)),
        "‖Ax‖ ≈ " + n(Math.hypot(...apply(A, x))),
      ],
      note: r.stop
        ? bi(
            "Gram–Schmidt stopped. Householder QR still gives an orthogonal Q. A tiny diagonal warns against back substitution.",
            "正交化在此中断，改用 Householder QR 仍能得到正交矩阵 Q。若对角元接近零，回代可能不稳定。",
          )
        : undefined,
    };
  }
  if (r.stop === "first") return { frames, matrices: [], checks: ["‖a₁‖ ≈ " + n(r.r11)], note: dependent };
  frames.push(
    frame(
      [
        ["q₁", r.q1],
        ["a₂", b],
      ],
      "q_1=a_1/\\|a_1\\|",
      "q1 = a1 / np.linalg.norm(a1)",
      [a],
    ),
    frame(
      [
        ["p", r.projection],
        ["u", b, r.projection],
        ["a₂", b],
      ],
      "p=(q_1^Ta_2)q_1,\\quad u=a_2-p",
      "u = a2 - (q1 @ a2) * q1",
      [a],
    ),
  );
  const checks = ["q₁ᵀa₂ ≈ " + n(r.r12), "‖u‖ ≈ " + n(r.r22), "q₁ᵀu ≈ " + n(dot(r.q1, r.u))];
  if (r.stop) return { frames, checks, note: dependent, matrices: [] };
  frames.push(
    frame(
      [
        ["q₁", r.q1],
        ["q₂", r.q2],
      ],
      "q_2=u/\\|u\\|,\\quad q_1^Tq_2=0",
      "q2 = u / np.linalg.norm(u)",
      [a, b],
    ),
  );
  return { frames, checks: [...checks, "‖QᵀQ−I‖F ≈ " + n(r.ortho)], matrices: [["Q", r.Q]] };
}

function eigenScene(A: M2, x: V2, spectral: boolean): Scene {
  const r = eigenSteps(A, x);
  const checks = ["tr A ≈ " + n(r.tr), "det A ≈ " + n(r.det)];
  if (r.stop) {
    const note =
      r.stop === "complex"
        ? bi(
            "The roots are complex. There is no real eigenline. Compare a shear or symmetric matrix.",
            "特征根为复数，不存在实特征直线。试试剪切或对称矩阵。",
          )
        : r.stop === "defective"
          ? bi(
              "Only one independent eigenvector at this precision. Try the identity to see a repeated eigenvalue with two directions.",
              "当前精度下只有一条独立特征方向。试试单位矩阵，观察重特征值何时能有两条独立方向。",
            )
          : bi(
              "The eigenbasis is numerically singular. Increase the gap between eigenvalues.",
              "特征基在数值上奇异，请增大特征值间距。",
            );
    if (r.stop === "complex") checks.push("λ ≈ " + n(r.re) + " ± " + n(r.im) + "i");
    if (r.stop === "defective") checks.push("λ ≈ " + n(r.lambda));
    return {
      note,
      checks,
      matrices: [],
      frames: [
        frame(
          [
            ["x", x],
            ["Ax", r.y],
          ],
          "\\lambda^2-\\operatorname{tr}(A)\\lambda+\\det A=0",
          "w, S = np.linalg.eig(A)",
          r.stop === "defective" && r.v ? [r.v] : [],
        ),
      ],
    };
  }
  const name = spectral ? "Q" : "S",
    axes = [column(r.S, 0), column(r.S, 1)];
  const frames = [
    frame(
      [
        [spectral ? "q₁" : "v₁", axes[0]],
        [spectral ? "q₂" : "v₂", axes[1]],
        ["x", x],
      ],
      "A" + name + "=" + name + "\\Lambda",
      spectral ? "w, Q = np.linalg.eigh(A)  # ↑" : "w, S = np.linalg.eig(A)",
      axes,
    ),
    frame(
      [
        ["c₁" + (spectral ? "q₁" : "v₁"), vscale(axes[0], r.c[0])],
        ["c₂" + (spectral ? "q₂" : "v₂"), x, vscale(axes[0], r.c[0])],
        ["x", x],
      ],
      spectral ? "c=Q^Tx" : "c=S^{-1}x",
      spectral ? "c = Q.T @ x" : "c = np.linalg.solve(S, x)",
      axes,
    ),
    frame(
      [
        ["c", r.c],
        ["Λc", r.scaled],
      ],
      "z=\\Lambda c",
      "z = w * c",
    ),
    frame(
      [
        ["y₁", r.components[0]],
        ["y₂", r.result, r.components[0]],
        ["Ax", r.result],
      ],
      spectral ? "Ax=\\sum_i \\lambda_i q_i(q_i^T x)" : "Ax=S\\Lambda S^{-1}x",
      "y = " + name + " @ z",
      axes,
    ),
  ];
  const equal = Math.abs(r.values[0] - r.values[1]) < 1e-10;
  return {
    frames,
    matrices: [
      [name, r.S],
      ["Λ", r.D],
      [spectral ? "Qᵀ" : "S⁻¹", r.inverse],
    ],
    checks: [
      "λ ≈ " + pair(r.values),
      "c ≈ " + pair(r.c),
      "‖A−" + name + "Λ" + (spectral ? "Qᵀ" : "S⁻¹") + "‖F ≈ " + n(r.error),
      "‖" + name + "ᵀ" + name + "−I‖F ≈ " + n(r.ortho),
    ],
    note: equal
      ? bi(
          "Repeated eigenvalue with a full eigenspace. Any orthonormal basis works here.",
          "重特征值对应整个平面。这里任意标准正交基都适用。",
        )
      : undefined,
  };
}

type Preset = [L, M2];
const symmetric: Preset[] = [
  [
    bi("Symmetric", "对称"),
    [
      [2, 1],
      [1, 2],
    ],
  ],
  [
    bi("Reflection", "反射"),
    [
      [0, 1],
      [1, 0],
    ],
  ],
  [
    bi("Rank one", "秩一"),
    [
      [1, 1],
      [1, 1],
    ],
  ],
  [
    bi("Identity", "单位矩阵"),
    [
      [1, 0],
      [0, 1],
    ],
  ],
];
const general: Preset[] = [
  [
    bi("Oblique axes", "斜交轴"),
    [
      [2, 1],
      [0, 1],
    ],
  ],
  [
    bi("Shear", "剪切"),
    [
      [1, 1],
      [0, 1],
    ],
  ],
  [
    bi("Rotation", "旋转"),
    [
      [0, -1],
      [1, 0],
    ],
  ],
  ...symmetric,
];
const columns: Preset[] = [
  [
    bi("Skew", "斜交"),
    [
      [2, 1],
      [1, 2],
    ],
  ],
  [
    bi("Parallel", "平行"),
    [
      [1, 2],
      [1, 2],
    ],
  ],
  [
    bi("Nearly parallel", "近乎平行"),
    [
      [1, 2],
      [1, 2.01],
    ],
  ],
  [
    bi("Zero first column", "首列为零"),
    [
      [0, 1],
      [0, 2],
    ],
  ],
];
const start: V2 = [1, 0.5];

function FactorSteps({ mode }: { mode: FactorMode }) {
  const t = useT(),
    gs = mode === "gram-schmidt",
    axes = gs || mode === "qr",
    spectral = mode === "spectral-decomposition";
  const id = axes ? "basis-change" : "eigen-determinant",
    key = id + ":" + mode,
    lesson = factorLessons[mode];
  const presets = spectral ? symmetric : axes ? columns : general;
  const [saved] = useState(() => loadSavedParams<{ A: M2; x: V2; step: number }>(id));
  const [A, setA] = useState<M2>(() => {
    const a = saved?.A;
    return Array.isArray(a) && a.length === 2 && a.every(isVector) && (!spectral || a[0][1] === a[1][0]) ? a : presets[0][1];
  });
  const [x, setX] = useState<V2>(isVector(saved?.x) ? saved.x : start);
  const [step, move] = useState(Number.isInteger(saved?.step) && saved!.step! >= 0 && saved!.step! <= 3 ? saved!.step! : 0);
  const scene = axes ? axesScene(A, x, !gs) : eigenScene(A, x, spectral);
  const last = scene.frames.length - 1,
    i = Math.min(step, last),
    current = scene.frames[i];
  const pb = usePlayback((k) => {
    move(Math.min(last, i + k));
    return i + k < last;
  }, 0.65);
  const jump = (s: number) => {
    pb.setPlaying(false);
    move(Math.min(last, Math.max(0, s)));
  };
  const toggle = () => {
    if (i === last && !pb.playing) move(0);
    pb.toggle();
  };
  useSpaceToPlay(last ? toggle : undefined);
  const change = (matrix: M2) => {
    pb.setPlaying(false);
    setA(matrix);
  };
  const edit = (a: number, b: number, v: number) => {
    const copy: M2 = [[...A[0]], [...A[1]]];
    copy[a][b] = Math.min(8, Math.max(-8, v));
    if (spectral) copy[b][a] = copy[a][b];
    change(copy);
  };
  const box = useRef<HTMLDivElement>(null);
  const range = Math.max(1.4, ...current.vectors.flatMap(([, p, q = origin]) => [...p, ...q].map(Math.abs))) * 1.32;
  const { ref } = useCanvas((ctx, { w, h }) => {
    const pal = readPalette(),
      v = makeView([-range, range, -range, range], w, h);
    drawGrid(ctx, v, pal, { labels: true });
    const xy = (p: number[]) => v.toPx(p[0], p[1]);
    for (const u of current.guide ?? []) {
      const scale = (range * 4) / (Math.hypot(...u) || 1);
      polyline(ctx, [xy(vscale(u, -scale)), xy(vscale(u, scale))], pal.muted, 1, [5, 6]);
    }
    const colors = [pal.gold, pal.c2, pal.ink];
    const occupied: number[][] = [];
    current.vectors.forEach(([name, p, q = origin], j) => {
      const color = colors[j],
        end = xy(p);
      arrow(ctx, xy(q), end, color, j === 2 ? 2 : 3, 11);
      let y = end[1] - 10;
      while (occupied.some(([a, b]) => Math.abs(end[0] - a) < 45 && Math.abs(y - b) < 18)) y += 19;
      occupied.push([end[0], y]);
      label(ctx, name, [end[0] + (end[0] > w - 48 ? -32 : 7), y], color, 15);
    });
  });
  return (
    <Workspace
      meta={{ ...getExperiment(id)!, title: modes[key], tagline: lesson.intuition }}
      target={key}
      centerRef={box}
      centerClassName="min-w-0"
      center={
        <>
          <div className="flex flex-wrap gap-1 px-3 pb-2">
            {scene.frames.map((s, k) => (
              <Btn key={k} active={i === k} onClick={() => jump(k)}>
                {k + 1} · {(gs ? ["A", "q₁", "u", "q₂"] : axes ? ["A", "Q", "Rx", "QRx"] : ["λ", "c", "Λc", "Ax"])[k]}
              </Btn>
            ))}
          </div>
          <canvas
            ref={ref}
            tabIndex={0}
            role="img"
            aria-label={t(bi("Vector diagram. Left and right arrows step through the calculation.", "向量图，左右方向键切换步骤。"))}
            onKeyDown={(e) => {
              if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
                e.preventDefault();
                jump(i + (e.key === "ArrowLeft" ? -1 : 1));
              }
            }}
            className="block w-full h-[clamp(230px,45vh,480px)] focus-visible:outline-gold"
          />
          <div className="px-4 py-3 space-y-2 text-sm" aria-live="polite">
            <div className="flex flex-wrap gap-x-5 gap-y-1 font-mono text-xs">
              {current.vectors.map(([name, p, q = origin], j) => (
                <span key={name} style={{ color: ["var(--gold)", "var(--c2)", "var(--ink)"][j] }}>
                  {name} ≈ {pair(vsub(p, q))}
                </span>
              ))}
            </div>
            <p>{t(lesson.mechanism[i])}</p>
            <div className="flex flex-wrap gap-x-5 gap-y-2 items-center text-gold">
              <div className="lab-scroll">
                <Tex math={current.formula} />
              </div>
              <code className="text-xs text-ink-dim">{current.code}</code>
            </div>
            {scene.note && (
              <p role="status" className="border-l border-gold pl-3 text-ink">
                {t(scene.note)}
              </p>
            )}
          </div>
        </>
      }
      right={
        <>
          <Section title={t(bi("Change the map", "改变变换"))}>
            <div className="flex flex-wrap gap-1">
              {presets.map(([name, M], k) => (
                <Btn
                  key={k}
                  active={M.flat().every((v, j) => v === A.flat()[j])}
                  onClick={() => {
                    change(M);
                    move(0);
                  }}
                >
                  {t(name)}
                </Btn>
              ))}
            </div>
            <div className="flex items-center gap-3">
              <span>A =</span>
              <div className="grid grid-cols-2 gap-1">
                {A.map((row, a) =>
                  row.map((v, b) => (
                    <NumberField
                      key={a + "-" + b}
                      value={v}
                      label=""
                      ariaLabel={"A[" + (a + 1) + "," + (b + 1) + "]"}
                      onChange={(z) => edit(a, b, z)}
                    />
                  )),
                )}
              </div>
            </div>
            {!gs && (
              <div className="flex items-center gap-2">
                x ={" "}
                {x.map((v, j) => (
                  <NumberField
                    key={j}
                    label=""
                    value={v}
                    ariaLabel={"x[" + (j + 1) + "]"}
                    onChange={(z) => {
                      const next: V2 = [...x];
                      next[j] = Math.min(8, Math.max(-8, z));
                      setX(next);
                    }}
                  />
                ))}
              </div>
            )}
            <p className="text-xs text-muted">
              {t(bi("Entries between −8 and 8. The grid rescales for each step.", "输入范围 −8 到 8。网格随步骤自动缩放。"))}{" "}
              {spectral && t(bi("Off-diagonal entries move together.", "非对角元同步变化。"))}
            </p>
          </Section>
          <Section title={t(bi("Factors and checks", "分解与检验"))}>
            {scene.matrices.map(([name, M]) => (
              <div className="lab-scroll" key={name}>
                <Tex
                  math={
                    (name === "Λ" ? "\\Lambda" : name.replace("⁻¹", "^{-1}").replace("ᵀ", "^T")) +
                    "\\approx\\begin{bmatrix}" +
                    M.map((row) => row.map((v) => n(v).replaceAll("−", "-")).join("&")).join("\\\\") +
                    "\\end{bmatrix}"
                  }
                />
              </div>
            ))}
            {scene.checks.map((s) => (
              <p className="text-sm font-mono text-ink-dim break-words" key={s}>
                {s}
              </p>
            ))}
          </Section>
        </>
      }
      controls={
        <ExperimentControls
          experimentId={id}
          title={t(modes[key])}
          canvasRef={ref}
          fullscreenRef={box}
          playback={
            last
              ? {
                  ...pb,
                  toggle,
                  restart: () => jump(0),
                  stepForward: () => jump(i + 1),
                  stepBack: () => jump(i - 1),
                  canBack: i > 0,
                  clock: i + 1 + " / " + (last + 1),
                }
              : undefined
          }
          onReset={() => {
            change(presets[0][1]);
            move(0);
            setX(start);
          }}
          getState={() => ({ mode, A, x, step: i })}
        />
      }
      learning={lesson}
    />
  );
}
export const GramSchmidt = () => <FactorSteps mode="gram-schmidt" />;
export const QR = () => <FactorSteps mode="qr" />;
export const Diagonalization = () => <FactorSteps mode="diagonalization" />;
export const Spectral = () => <FactorSteps mode="spectral-decomposition" />;
