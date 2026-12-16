"use client";
import { useMemo, useRef, useState } from "react";
import { useT } from "@/i18n";
import { getExperiment } from "@/data/experiment-registry";
import { matrixSvdContent } from "@/data/learning/matrix-svd";
import { Workspace } from "@/components/studio/Workspace";
import { ExperimentControls, loadSavedParams, useSpaceToPlay } from "@/components/studio/ExperimentControls";
import { Btn, Note, Readout, Section, Segmented, Slider } from "@/components/controls";
import { Tex } from "@/components/learning/Tex";
import { useCanvas, usePlayback } from "@/components/visualizations/useCanvas";
import { svd2x2 } from "@/lib/linear-algebra/decompositions";
import { det, diag, frobenius, matmul, sub, transpose, type Mat } from "@/lib/linear-algebra/matrix";
import { arrow, drawGrid, label, makeView, readPalette, withAlpha } from "@/lib/renderers/canvas";
import { fmt, smoothstep } from "@/lib/math/numeric";

const meta = getExperiment("matrix-svd")!;

const PRESETS: { id: string; name: { en: string; zh: string }; A: Mat }[] = [
  { id: "general", name: { en: "General", zh: "一般矩阵" }, A: [[1.2, 0.8], [0.3, -0.9]] },
  { id: "rotation", name: { en: "Rotation 30°", zh: "旋转 30°" }, A: [[Math.cos(Math.PI / 6), -Math.sin(Math.PI / 6)], [Math.sin(Math.PI / 6), Math.cos(Math.PI / 6)]] },
  { id: "reflection", name: { en: "Reflection", zh: "反射" }, A: [[0.6, 0.8], [0.8, -0.6]] },
  { id: "shear", name: { en: "Shear", zh: "剪切" }, A: [[1, 1], [0, 1]] },
  { id: "scale", name: { en: "Scaling", zh: "缩放" }, A: [[1.6, 0], [0, 0.5]] },
  { id: "projection", name: { en: "Projection", zh: "投影" }, A: [[0.5, 0.5], [0.5, 0.5]] },
  { id: "collapse", name: { en: "Rank collapse", zh: "秩坍缩" }, A: [[1, 2], [0.5, 1]] },
];

const rot = (a: number): Mat => [
  [Math.cos(a), -Math.sin(a)],
  [Math.sin(a), Math.cos(a)],
];

/** Decompose a 2×2 orthogonal matrix into angle + reflection flag: Q = R(θ)·diag(1, ±1). */
function orthoParts(Q: Mat): { angle: number; reflect: boolean } {
  const reflect = det(Q) < 0;
  return { angle: Math.atan2(Q[1][0], Q[0][0]), reflect };
}

/** The matrix applied after animation time s ∈ [0, 3] (Vᵀ, then Σ, then U). */
function stagedMatrix(U: Mat, S: number[], V: Mat, s: number): Mat {
  const v = orthoParts(V); // V is a rotation by construction
  const u = orthoParts(U);
  const a = smoothstep(Math.min(1, s));
  const b = smoothstep(Math.min(1, Math.max(0, s - 1)));
  const c = smoothstep(Math.min(1, Math.max(0, s - 2)));
  const Vt = rot(-v.angle * a);
  const Sig = diag([1 + (S[0] - 1) * b, 1 + (S[1] - 1) * b]);
  const Ustage = matmul(rot(u.angle * c), diag([1, u.reflect ? 1 - 2 * c : 1]));
  return matmul(Ustage, matmul(Sig, Vt));
}

interface Params {
  A: Mat;
  mode: "svd" | "direct";
}

export default function MatrixSVD() {
  const t = useT();
  const [p, setP] = useState<Params>(() => ({ A: PRESETS[0].A, mode: "svd", ...loadSavedParams<Params>("matrix-svd") }));
  const [s, setS] = useState(3);
  const [showGrid, setShowGrid] = useState(true);
  const [showEq, setShowEq] = useState(true);
  const [showTrails, setShowTrails] = useState(true);
  const centerRef = useRef<HTMLDivElement>(null);
  const drag = useRef<null | 0 | 1>(null);

  const dec = useMemo(() => svd2x2(p.A), [p.A]);
  const { U, S, V } = dec;
  const recon = matmul(matmul(U, diag(S)), transpose(V));
  const err = frobenius(sub(p.A, recon));
  const d = det(p.A);
  const rank = S.filter((x) => x > 1e-10 * Math.max(S[0], 1e-300)).length;
  const M = p.mode === "svd" ? stagedMatrix(U, S, V, s) : ([[1 + (p.A[0][0] - 1) * smoothstep(s / 3), p.A[0][1] * smoothstep(s / 3)], [p.A[1][0] * smoothstep(s / 3), 1 + (p.A[1][1] - 1) * smoothstep(s / 3)]] as Mat);
  const stageIdx = s <= 0 ? 0 : s <= 1 ? 1 : s <= 2 ? 2 : 3;

  const pb = usePlayback((n) => {
    let ended = false;
    setS((x) => {
      const nx = x + n / 60;
      if (nx >= 3) {
        ended = true;
        return 3;
      }
      return nx;
    });
    return !ended;
  }, 50);
  useSpaceToPlay(pb.toggle);

  const setA = (A: Mat) => setP((q) => ({ ...q, A }));

  const { ref } = useCanvas((ctx, { w, h }) => {
    const pal = readPalette();
    const span = Math.max(2.2, S[0] * 1.25 + 0.3);
    const v = makeView([-span, span, -span, span], w, h, true);
    if (showGrid) drawGrid(ctx, v, pal, { labels: true });
    // transformed grid
    const ap = (x: number, y: number) => v.toPx(M[0][0] * x + M[0][1] * y, M[1][0] * x + M[1][1] * y);
    ctx.strokeStyle = withAlpha(pal.sage.startsWith("#") ? pal.sage : "#a8c3ae", 0.35);
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let k = -4; k <= 4; k++) {
      const a = ap(k * 0.5, -2);
      const b = ap(k * 0.5, 2);
      ctx.moveTo(a[0], a[1]);
      ctx.lineTo(b[0], b[1]);
      const c = ap(-2, k * 0.5);
      const e = ap(2, k * 0.5);
      ctx.moveTo(c[0], c[1]);
      ctx.lineTo(e[0], e[1]);
    }
    ctx.stroke();
    // original unit circle (faint) and transformed circle
    if (showTrails) {
      ctx.strokeStyle = pal.line;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      for (let i = 0; i <= 128; i++) {
        const th = (2 * Math.PI * i) / 128;
        const q = v.toPx(Math.cos(th), Math.sin(th));
        if (i === 0) ctx.moveTo(q[0], q[1]);
        else ctx.lineTo(q[0], q[1]);
      }
      ctx.stroke();
      ctx.setLineDash([]);
    }
    ctx.strokeStyle = pal.gold;
    ctx.lineWidth = 2;
    ctx.fillStyle = withAlpha(pal.gold.startsWith("#") ? pal.gold : "#d6b77a", 0.08);
    ctx.beginPath();
    for (let i = 0; i <= 160; i++) {
      const th = (2 * Math.PI * i) / 160;
      const q = ap(Math.cos(th), Math.sin(th));
      if (i === 0) ctx.moveTo(q[0], q[1]);
      else ctx.lineTo(q[0], q[1]);
    }
    ctx.fill();
    ctx.stroke();
    // a marker on the circle to reveal orientation (reflections reverse it)
    const mk = ap(Math.cos(0.6), Math.sin(0.6));
    ctx.fillStyle = pal.gold;
    ctx.beginPath();
    ctx.arc(mk[0], mk[1], 4, 0, 7);
    ctx.fill();
    const O = v.toPx(0, 0);
    // basis vectors
    arrow(ctx, O, ap(1, 0), pal.c2, 2.4);
    arrow(ctx, O, ap(0, 1), pal.c3, 2.4);
    label(ctx, p.mode === "svd" && s >= 3 ? "Ae₁" : "e₁ →", ap(1.08, 0.05), pal.c2, 12);
    label(ctx, p.mode === "svd" && s >= 3 ? "Ae₂" : "e₂ →", ap(0.05, 1.08), pal.c3, 12);
    // singular vectors: v_i in input space (at s=0), σ_i u_i in output space (at s=3)
    if (p.mode === "svd") {
      for (let i = 0; i < 2; i++) {
        const vi: [number, number] = [V[0][i], V[1][i]];
        const img = ap(vi[0], vi[1]);
        ctx.setLineDash([5, 4]);
        arrow(ctx, O, img, pal.ink, 1.4, 7);
        ctx.setLineDash([]);
        label(ctx, s < 0.05 ? `v${i + 1}` : s >= 2.95 ? `σ${i + 1}u${i + 1}` : `·`, [img[0] + 6, img[1] - 6], pal.ink, 12);
      }
    }
    if (showEq) {
      const names = [t({ en: "start: x", zh: "起点：x" }), "Vᵀx", "ΣVᵀx", "UΣVᵀx = Ax"];
      label(ctx, p.mode === "svd" ? names[stageIdx] : `(1−s)I + sA`, [14, 22], pal.ink, 13);
      label(ctx, `M = [${fmt(M[0][0], 2)}, ${fmt(M[0][1], 2)}; ${fmt(M[1][0], 2)}, ${fmt(M[1][1], 2)}]`, [14, 40], pal.inkDim, 11);
    }
  });

  const onPointer = (e: React.PointerEvent<HTMLCanvasElement>, type: "down" | "move" | "up") => {
    const c = e.currentTarget;
    const r = c.getBoundingClientRect();
    const span = Math.max(2.2, S[0] * 1.25 + 0.3);
    const v = makeView([-span, span, -span, span], r.width, r.height, true);
    const [x, y] = v.toWorld(e.clientX - r.left, e.clientY - r.top);
    if (type === "down") {
      if (s < 2.99) setS(3);
      const d0 = Math.hypot(x - p.A[0][0], y - p.A[1][0]);
      const d1 = Math.hypot(x - p.A[0][1], y - p.A[1][1]);
      const tol = 18 / v.sx;
      if (Math.min(d0, d1) < tol) {
        drag.current = d0 < d1 ? 0 : 1;
        c.setPointerCapture(e.pointerId);
      }
    } else if (type === "move" && drag.current !== null) {
      const j = drag.current;
      const A = p.A.map((r2) => r2.slice());
      A[0][j] = Number(x.toFixed(2));
      A[1][j] = Number(y.toFixed(2));
      setA(A);
    } else if (type === "up") drag.current = null;
  };

  const kind = classify(p.A, S, d, t);

  const matTex = (m: Mat) => `\\begin{bmatrix}${fmt(m[0][0])} & ${fmt(m[0][1])}\\\\ ${fmt(m[1][0])} & ${fmt(m[1][1])}\\end{bmatrix}`.replace(/−/g, "-");

  const right = (
    <>
      <Section title={t({ en: "Matrix A (drag the column tips on the canvas)", zh: "矩阵 A（可在画布上拖动列向量）" })}>
        <div className="grid grid-cols-2 gap-x-3">
          {[0, 1].map((i) =>
            [0, 1].map((j) => (
              <Slider
                key={`${i}${j}`}
                label={`a${i + 1}${j + 1}`}
                value={p.A[i][j]}
                min={-2}
                max={2}
                step={0.01}
                onChange={(val) => {
                  const A = p.A.map((r) => r.slice());
                  A[i][j] = val;
                  setA(A);
                }}
              />
            )),
          )}
        </div>
        <div className="flex flex-wrap gap-1">
          {PRESETS.map((pr) => (
            <Btn key={pr.id} variant="outline" onClick={() => { setA(pr.A); setS(0); pb.setPlaying(true); }}>
              {t(pr.name)}
            </Btn>
          ))}
        </div>
        <Segmented
          ariaLabel="Animation mode"
          value={p.mode}
          onChange={(mode) => setP({ ...p, mode })}
          options={[
            { value: "svd", label: t({ en: "SVD stages Vᵀ→Σ→U", zh: "SVD 分步 Vᵀ→Σ→U" }) },
            { value: "direct", label: t({ en: "Direct interpolation", zh: "直接插值" }) },
          ]}
        />
        <Slider label={t({ en: "Animation stage s", zh: "动画阶段 s" })} value={s} min={0} max={3} step={0.01} onChange={setS} />
      </Section>
      <Section title={t({ en: "Decomposition", zh: "分解" })}>
        <div className="overflow-x-auto text-[12px]">
          <Tex display math={`${matTex(p.A)} = ${matTex(U)}\\,${matTex(diag(S))}\\,${matTex(transpose(V))}`} />
          <p className="text-center font-mono text-[10.5px] text-muted">A (2×2) = U (2×2) · Σ (2×2) · Vᵀ (2×2)</p>
        </div>
        <Readout
          rows={[
            ["σ₁, σ₂", `${fmt(S[0], 4)}, ${fmt(S[1], 4)}`],
            ["u₁", `(${fmt(U[0][0])}, ${fmt(U[1][0])})`],
            ["u₂", `(${fmt(U[0][1])}, ${fmt(U[1][1])})`],
            ["v₁", `(${fmt(V[0][0])}, ${fmt(V[1][0])})`],
            ["v₂", `(${fmt(V[0][1])}, ${fmt(V[1][1])})`],
            ["det A", fmt(d, 4)],
            ["σ₁σ₂", fmt(S[0] * S[1], 4)],
            ["det U, det V", `${fmt(det(U), 0)}, ${fmt(det(V), 0)}`],
            ["rank A", rank],
            ["‖A − UΣVᵀ‖_F", fmt(err, 2)],
          ]}
        />
      </Section>
      <Section title={t({ en: "What this matrix does", zh: "这个矩阵做了什么" })}>
        <Note>{kind}</Note>
        {det(U) < 0 && <Note tone="warn">{t({ en: "U is a reflection (det U = −1). It is animated as a flip, because no continuous rotation can reverse orientation.", zh: "U 是反射（det U = −1），以翻转动画显示，因为任何连续旋转都无法改变定向。" })}</Note>}
      </Section>
    </>
  );

  return (
    <Workspace
      meta={meta}
      centerRef={centerRef}
      center={
        <canvas
          ref={ref}
          className="h-full w-full touch-none"
          onPointerDown={(e) => onPointer(e, "down")}
          onPointerMove={(e) => onPointer(e, "move")}
          onPointerUp={(e) => onPointer(e, "up")}
          role="img"
          aria-label="Coordinate grid and unit circle transformed by the matrix, animated through the SVD stages"
        />
      }
      right={right}
      controls={
        <ExperimentControls
          experimentId="matrix-svd"
          title={t(meta.title)}
          playback={{
            ...pb,
            restart: () => {
              setS(0);
              pb.setPlaying(true);
            },
            stepForward: () => setS((x) => Math.min(3, Math.floor(x + 1e-6) + 1)),
            stepBack: () => setS((x) => Math.max(0, Math.ceil(x - 1e-6) - 1)),
            canBack: s > 0,
            clock: `s = ${s.toFixed(2)} · ${["x", "Vᵀ", "Σ", "U"][stageIdx]}`,
          }}
          onReset={() => {
            setP({ A: PRESETS[0].A, mode: "svd" });
            setS(3);
          }}
          onRandomize={() => setA([0, 1].map(() => [0, 1].map(() => Number((Math.random() * 3.2 - 1.6).toFixed(2)))))}
          toggles={{ grid: [showGrid, setShowGrid], equations: [showEq, setShowEq], trails: [showTrails, setShowTrails] }}
          fullscreenRef={centerRef}
          canvasRef={ref}
          getState={() => ({ ...p, singularValues: S, U, V, det: d, rank, reconstructionError: err })}
        />
      }
      learning={matrixSvdContent}
    />
  );
}

function classify(A: Mat, S: number[], d: number, t: (l: { en: string; zh: string }) => string): string {
  const tol = 1e-9;
  if (S[0] < tol) return t({ en: "Zero matrix: everything collapses to the origin (rank 0).", zh: "零矩阵：所有点坍缩到原点（秩 0）。" });
  if (S[1] < 1e-9 * S[0]) {
    const isProj = Math.abs(S[0] - 1) < 1e-6 && Math.abs(A[0][1] - A[1][0]) < 1e-9;
    return isProj
      ? t({ en: "Orthogonal projection onto a line (rank 1, symmetric, σ = 1, 0).", zh: "到一条直线的正交投影（秩 1，对称，σ = 1, 0）。" })
      : t({ en: "Rank collapse: the plane is squashed onto a line (rank 1, det = 0).", zh: "秩坍缩：平面被压到一条直线上（秩 1，det = 0）。" });
  }
  const iso = Math.abs(S[0] - S[1]) < 1e-6;
  if (iso && Math.abs(S[0] - 1) < 1e-6) return d > 0 ? t({ en: "Pure rotation: lengths and orientation preserved (σ₁ = σ₂ = 1, det = +1).", zh: "纯旋转：保持长度与定向（σ₁ = σ₂ = 1，det = +1）。" }) : t({ en: "Reflection: lengths preserved, orientation reversed (σ₁ = σ₂ = 1, det = −1).", zh: "反射：保持长度，定向反转（σ₁ = σ₂ = 1，det = −1）。" });
  if (iso) return t({ en: "Rotation (or reflection) combined with uniform scaling.", zh: "旋转（或反射）与均匀缩放的组合。" });
  if (Math.abs(A[0][1]) < 1e-9 && Math.abs(A[1][0]) < 1e-9) return t({ en: "Axis-aligned scaling (diagonal matrix).", zh: "沿坐标轴缩放（对角矩阵）。" });
  if (Math.abs(d - 1) < 1e-6 && ((Math.abs(A[0][0] - 1) < 1e-9 && Math.abs(A[1][1] - 1) < 1e-9 && (Math.abs(A[0][1]) < 1e-9 || Math.abs(A[1][0]) < 1e-9))))
    return t({ en: "Shear: area preserved (det = 1) but σ₁ ≠ σ₂ — angles are distorted.", zh: "剪切：面积不变（det = 1），但 σ₁ ≠ σ₂——角度被扭曲。" });
  return d < 0 ? t({ en: "General transformation that reverses orientation (det < 0).", zh: "反转定向的一般变换（det < 0）。" }) : t({ en: "General invertible transformation preserving orientation (det > 0).", zh: "保持定向的一般可逆变换（det > 0）。" });
}
