"use client";
import { useMemo, useState } from "react";
import { useT, type L } from "@/i18n";
import { Btn, Note, Slider } from "@/components/controls";
import { PROJECTION_FORMULAS, SUBSPACE_SYMBOLS, subspaceDerivation, subspaceEquations, subspaceValues } from "@/data/reasoning/projection";
import type { V2 } from "@/lib/linear-algebra/maps2d";
import { gramSchmidt, projectOntoColumns } from "@/lib/reasoning/subspace";
import type { VisualObject } from "@/lib/reasoning/scene";
import { cleanComponent } from "@/lib/reasoning/vector-pair";
import { useDiscoveries } from "@/stores/discoveries";
import { DerivationStepper, currentStep, useStepper } from "./DerivationStepper";
import { NumericalComputation } from "./DynamicEquation";
import { SymbolFocusProvider } from "./focus";
import { InteractiveFormula } from "./InteractiveFormula";
import { NumberField } from "./NumberField";
import { SymbolInspector } from "./SymbolInspector";
import { VectorCanvas } from "./VectorCanvas";

type V3 = [number, number, number];
interface State { a1: V3; a2: V3; x: V3 }
const PRESETS: { id: string; label: L; s: State }[] = [
  { id: "plane", label: { en: "A plane", zh: "平面" }, s: { a1: [2, 0, 0.5], a2: [0, 2, 0.5], x: [1, 1.5, 3] } },
  { id: "skew", label: { en: "Skewed columns", zh: "斜交的列" }, s: { a1: [2, 0.5, 0], a2: [1.5, 1.5, 0], x: [1, 2, 2.5] } },
  { id: "dependent", label: { en: "Dependent columns", zh: "相关的列" }, s: { a1: [1, 1, 0.5], a2: [2, 2, 1], x: [0, 2, 2.5] } },
  { id: "inside", label: { en: "x already in the plane", zh: "x 已在平面内" }, s: { a1: [2, 0, 0], a2: [0, 2, 0], x: [1.5, 1, 0] } },
];

/** Three dimensions are needed here: a plane inside ℝ² would be all of ℝ² and leave no residual. */
export function SubspaceLab() {
  const t = useT();
  const [s, setS] = useState<State>(PRESETS[0].s);
  const [az, setAz] = useState(35);
  const [annotated, setAnnotated] = useState(true);
  const discover = useDiscoveries((d) => d.discover);
  const cols = useMemo(() => [s.a1, s.a2], [s]);
  const A = useMemo(() => s.a1.map((_, i) => [s.a1[i], s.a2[i]]), [s]);
  const q = useMemo(() => projectOntoColumns(A, s.x), [A, s.x]);
  const values = useMemo(() => subspaceValues(cols, s.x, q), [cols, s.x, q]);
  const d = useMemo(() => subspaceDerivation(q), [q]);
  const stepper = useStepper(d.id, d.steps.length);
  const step = currentStep(d, stepper);

  const flat = (v: readonly number[]): V2 => {
    const c = Math.cos((az * Math.PI) / 180);
    const n = Math.sin((az * Math.PI) / 180);
    const e = 0.42;
    return [c * v[0] - n * v[1], e * (n * v[0] + c * v[1]) + Math.sqrt(1 - e * e) * v[2]];
  };
  const O: V2 = [0, 0];
  const objects: VisualObject[] = [];
  const axis = (v: V3, id: string, label: string) => objects.push({ id, role: "neutral", shape: { type: "segment", from: flat(v.map((k) => -k)), to: flat(v) }, width: 1, dash: [2, 5], label, labelAtEnd: true });
  axis([3.5, 0, 0], "ax", "x₁");
  axis([0, 3.5, 0], "ay", "x₂");
  axis([0, 0, 3], "az", "x₃");
  const basis = gramSchmidt(cols.filter((c) => Math.hypot(...c) > 0)).q.filter((v): v is number[] => v !== null);
  if (basis.length === 2) {
    const k = 3;
    const corner = (i: number, j: number) => flat(basis[0].map((v, m) => k * (i * v + j * basis[1][m])));
    objects.push({ id: "plane", symbol: "Acol", role: "neutral", shape: { type: "polygon", points: [corner(-1, -1), corner(1, -1), corner(1, 1), corner(-1, 1)] }, width: 1, label: "col(A)" });
  } else if (basis.length === 1) {
    objects.push({ id: "plane", symbol: "Acol", role: "neutral", shape: { type: "segment", from: flat(basis[0].map((v) => -4 * v)), to: flat(basis[0].map((v) => 4 * v)) }, width: 2, dash: [6, 6], label: "col(A)", labelAtEnd: true });
  }
  const arrow = (id: string, symbol: string, role: VisualObject["role"], to: readonly number[], label: string, extra: Partial<VisualObject> = {}) => {
    if (Math.hypot(...to) > 1e-9) objects.push({ id, symbol, role, shape: { type: "arrow", from: O, to: flat(to) }, label, width: 2.4, ...extra });
  };
  arrow("a1", "Acol", "b", s.a1, "a₁", { double: true });
  arrow("a2", "Acol", "b", s.a2, "a₂", { double: true });
  arrow("p", "p", "projection", q.p, "p", { width: 4.5, band: true });
  if (Math.hypot(...q.r) > 1e-9) objects.push({ id: "r", role: "residual", shape: { type: "arrow", from: flat(q.p), to: flat(s.x) }, dash: [7, 4], width: 2.2, label: "r" });
  arrow("x", "x", "a", s.x, "x");

  const edit = (k: keyof State, i: number, v: number) => {
    const next = { ...s, [k]: s[k].map((o, j) => (j === i ? cleanComponent(v) : o)) as V3 };
    setS(next);
    const r = projectOntoColumns(next.a1.map((_, m) => [next.a1[m], next.a2[m]]), next.x).rank;
    if (r === 1 && q.rank === 2 && Math.hypot(...next.a1) > 0 && Math.hypot(...next.a2) > 0) discover("rank-one");
  };
  return (
    <SymbolFocusProvider registry={SUBSPACE_SYMBOLS} values={values} guide={step?.focus}>
      <p className="mb-4 max-w-3xl text-[14.5px] leading-relaxed text-ink-dim">
        {t({ en: "One direction b becomes several: the columns of a matrix A. Their combinations fill the column space col(A), and x is projected onto all of it at once. The view is three-dimensional because a plane needs somewhere to stick out of.", zh: "单一方向 b 变成多个方向：矩阵 A 的各列。它们的线性组合构成列空间 col(A)，x 一次性投影到整个列空间。这里使用三维视图，因为平面之外需要有空间。" })}
      </p>
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="min-w-0">
          <VectorCanvas className="h-[360px]" objects={objects} extent={4.4} showGrid={false} ariaLabel={t({ en: "A vector x in space, the column space of A and the projection of x onto it", zh: "空间向量 x、A 的列空间及 x 在其上的投影" })} />
          <Slider label={t({ en: "Turn the view (degrees)", zh: "旋转视角（度）" })} value={az} min={0} max={180} step={1} onChange={(v) => setAz(Math.min(180, Math.max(0, v)))} />
          <div className="mt-3 space-y-2">
            {([["a1", "a₁"], ["a2", "a₂"], ["x", "x"]] as const).map(([k, name]) => (
              <div key={k} className="flex flex-wrap items-center gap-2">
                <span className="w-6 font-serif text-[16px] text-ink">{name}</span>
                {[0, 1, 2].map((i) => <NumberField key={i} label="" ariaLabel={`${name}, ${t({ en: "component", zh: "分量" })} ${i + 1}`} value={s[k][i]} step={0.5} onChange={(v) => edit(k, i, v)} />)}
              </div>
            ))}
          </div>
          <div className="mt-3 flex flex-wrap gap-1">{PRESETS.map((p) => <Btn key={p.id} active={JSON.stringify(p.s) === JSON.stringify(s)} onClick={() => setS(p.s)}>{t(p.label)}</Btn>)}</div>
        </div>
        <div className="min-w-0 space-y-4">
          <div className="flex justify-end"><Btn active={annotated} onClick={() => setAnnotated(!annotated)}>{t({ en: "Formula Anatomy", zh: "公式剖析" })}</Btn></div>
          {PROJECTION_FORMULAS.subspace.map((f) => (
            <div key={f.id}>
              <div className="text-[12.5px] text-muted">{t(f.title)}</div>
              <InteractiveFormula tex={f.tex} annotated={annotated} main />
            </div>
          ))}
          <Note tone={q.fullColumnRank ? "ok" : "warn"}>{q.fullColumnRank ? t({ en: "Assumption met: A has full column rank, so AᵀA is invertible and both formulas agree.", zh: "假设满足：A 列满秩，AᵀA 可逆，两公式一致。" }) : t({ en: "Assumption violated: the columns are dependent, AᵀA is singular, and only the pseudoinverse formula applies.", zh: "假设不满足：各列相关，AᵀA 奇异，只有伪逆公式适用。" })}</Note>
          <div className="min-h-[88px]"><SymbolInspector /></div>
        </div>
      </div>
      <div className="mt-6 grid gap-8 lg:grid-cols-2">
        <NumericalComputation blocks={subspaceEquations(cols, s.x, q)} />
        <DerivationStepper derivation={d} stepper={stepper} annotated={annotated} />
      </div>
    </SymbolFocusProvider>
  );
}
