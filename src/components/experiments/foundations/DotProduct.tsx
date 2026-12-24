"use client";
import { useMemo } from "react";
import { useT } from "@/i18n";
import { getExperiment } from "@/data/experiment-registry";
import { dotProductContent } from "@/data/learning/foundations";
import { DOT_CHALLENGES } from "@/data/reasoning/challenges";
import { DOT_DERIVATION_SYMBOLS, DOT_FORMULAS, DOT_PRESETS, DOT_SYMBOLS, dotDerivations, dotEquations, dotInterpretation, dotValues } from "@/data/reasoning/dot-product";
import { LineChart } from "@/components/visualizations/LineChart";
import { PairLesson } from "@/components/reasoning/PairLesson";
import { vecTex, num, degrees } from "@/lib/reasoning/format";
import { dotScene } from "@/lib/reasoning/scene";
import { analyzePair } from "@/lib/reasoning/vector-pair";
import { useVectorPair } from "@/stores/vector-pair";

const meta = getExperiment("dot-product")!;
const REGISTRY = { ...DOT_SYMBOLS, ...DOT_DERIVATION_SYMBOLS };

export default function DotProduct() {
  const t = useT();
  const { a, b } = useVectorPair();
  const q = useMemo(() => analyzePair({ a, b }), [a, b]);
  const values = useMemo(() => {
    const d = [a[0] - b[0], a[1] - b[1]];
    return { ...dotValues(q), c: { kind: "value" as const, tex: vecTex(d), exact: d.every((x) => num(x).exact) } };
  }, [q, a, b]);
  const curve = useMemo(() => {
    const xs = Array.from({ length: 73 }, (_, i) => (i * 5) / 2);
    return { xs, ys: xs.map((d) => q.na * q.nb * Math.cos((d * Math.PI) / 180)) };
  }, [q.na, q.nb]);
  return (
    <PairLesson
      meta={meta}
      concept="dot-product"
      registry={REGISTRY}
      values={values}
      formulas={DOT_FORMULAS}
      blocks={dotEquations(q)}
      derivations={dotDerivations(q)}
      scene={({ derivation }) => dotScene(q, { difference: derivation === "cosines", components: derivation !== "cosines" })}
      resultObjects={["s"]}
      challenges={DOT_CHALLENGES}
      presets={DOT_PRESETS}
      defaults={{ a: [3, 2], b: [2, 1] }}
      assumptions={[
        { en: "Σ aᵢbᵢ is defined for any two vectors with the same number of components.", zh: "Σ aᵢbᵢ 对分量个数相同的任意两个向量有定义。" },
        { en: "‖a‖‖b‖cos θ also needs both vectors to be nonzero, because θ must exist.", zh: "‖a‖‖b‖cos θ 还要求两向量非零，因为 θ 必须存在。" },
        { en: "“Zero means perpendicular” is a statement about nonzero vectors.", zh: "“点积为零即垂直”只针对非零向量。" },
      ]}
      counterexamples={["dot-positive", "zero-dot-angle", "cancel-dot"]}
      learning={dotProductContent}
      interpretation={dotInterpretation(q)}
      extraSections={
        q.theta === null
          ? []
          : [
              {
                id: "angle-curve",
                title: { en: "Only the angle changes", zh: "只改变夹角" },
                node: (
                  <div>
                    <p className="mb-2 max-w-3xl text-[14px] leading-relaxed text-ink-dim">{t({ en: "With both lengths fixed, a·b traces ‖a‖‖b‖cos θ. The dashed line marks your current angle.", zh: "两长度固定时，a·b 沿 ‖a‖‖b‖cos θ 变化。虚线标出当前夹角。" })}</p>
                    <LineChart ariaLabel={t({ en: "Dot product against the angle between the vectors", zh: "点积随夹角的变化" })} series={[{ label: "a·b", values: curve.ys, xs: curve.xs, color: "gold" }]} marker={degrees(q.theta)} xLabel="θ (°)" height={180} />
                  </div>
                ),
              },
            ]
      }
    />
  );
}
