"use client";
import { useMemo, useState } from "react";
import { useT, type L } from "@/i18n";
import { Segmented } from "@/components/controls";
import { ObjectiveGraph } from "@/components/reasoning/ObjectiveGraph";
import { PairLesson } from "@/components/reasoning/PairLesson";
import { SubspaceLab } from "@/components/reasoning/SubspaceLab";
import type { CanvasHandle } from "@/components/reasoning/VectorCanvas";
import { getExperiment } from "@/data/experiment-registry";
import { projectionContent } from "@/data/learning/foundations";
import { PROJECTION_CHALLENGES } from "@/data/reasoning/challenges";
import { PROJECTION_FORMULAS, PROJECTION_PRESETS, PROJECTION_SYMBOLS, projectionDerivations, projectionEquations, projectionInterpretation, projectionValues } from "@/data/reasoning/projection";
import { num } from "@/lib/reasoning/format";
import { projectionScene } from "@/lib/reasoning/scene";
import { analyzePair, objectiveAt } from "@/lib/reasoning/vector-pair";
import { useVectorPair } from "@/stores/vector-pair";

const meta = getExperiment("vectors-projection")!;
type Lens = "geometry" | "optimization" | "matrix";
const LENSES: { value: Lens; label: L }[] = [
  { value: "geometry", label: { en: "Geometry", zh: "几何" } },
  { value: "optimization", label: { en: "Optimization", zh: "优化" } },
  { value: "matrix", label: { en: "Matrix", zh: "矩阵" } },
];

/** One projection seen three ways. The lens changes the explanation, never the vectors. */
export default function VectorsProjection() {
  const t = useT();
  const { a, b, t: tv, setT } = useVectorPair();
  const [lens, setLens] = useState<Lens>("geometry");
  const q = useMemo(() => analyzePair({ a, b }), [a, b]);
  const values = useMemo(() => projectionValues(q, tv), [q, tv]);
  const candidate = objectiveAt(q, tv).q;
  const handles: CanvasHandle[] =
    lens === "optimization" && q.bb > 0
      ? [{ id: "q", role: "transform", at: candidate, label: t({ en: `Candidate point tb at t = ${num(tv, 3).text}. Arrow keys slide it along the line.`, zh: `候选点 tb，t = ${num(tv, 3).text}。方向键沿直线移动。` }), onMove: (v) => setT(Number(((v[0] * q.b[0] + v[1] * q.b[1]) / q.bb).toFixed(3))) }]
      : [];
  return (
    <PairLesson
      meta={meta}
      concept="projection"
      registry={PROJECTION_SYMBOLS}
      values={values}
      formulas={PROJECTION_FORMULAS[lens]}
      blocks={projectionEquations(q, tv, lens)}
      derivations={[projectionDerivations(q)[lens]]}
      scene={({ extent }) => projectionScene(q, tv, lens, extent)}
      resultObjects={["p", "r", "corner", "s", "bhat", "lattice", "q", "rq"]}
      challenges={PROJECTION_CHALLENGES}
      presets={PROJECTION_PRESETS}
      defaults={{ a: [2, 3], b: [4, 1] }}
      assumptions={[
        { en: "b ≠ 0. Otherwise there is no line and the denominator is zero.", zh: "b ≠ 0，否则没有直线，分母为零。" },
        { en: "b need not be a unit vector. Dividing by b·b takes care of its length.", zh: "b 不必是单位向量，除以 b·b 已处理其长度。" },
        { en: "A(AᵀA)⁻¹Aᵀ needs linearly independent columns. AA⁺ does not.", zh: "A(AᵀA)⁻¹Aᵀ 要求各列线性无关，AA⁺ 则不要求。" },
      ]}
      counterexamples={["projection-invertible", "idempotent-orthogonal", "cancel-dot"]}
      learning={projectionContent}
      interpretation={projectionInterpretation(q)}
      extraState={{ t: tv, lens }}
      onRestoreExtra={(s) => {
        if (typeof s.t === "number") setT(s.t);
        const l = LENSES.find((x) => x.value === s.lens);
        if (l) setLens(l.value);
      }}
      extraHandles={handles}
      lead={<Segmented ariaLabel={t({ en: "Point of view", zh: "视角" })} value={lens} onChange={setLens} options={LENSES.map((l) => ({ value: l.value, label: t(l.label) }))} />}
      companion={lens === "optimization" ? <ObjectiveGraph q={q} t={tv} onT={setT} /> : undefined}
      extraSections={[{ id: "subspace", title: { en: "Projection onto a subspace", zh: "到子空间的投影" }, node: <SubspaceLab /> }]}
    />
  );
}
