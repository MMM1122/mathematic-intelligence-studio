"use client";
import { useT, type L } from "@/i18n";
import { Tex } from "@/components/learning/Tex";
import type { EquationBlock, EquationStage } from "@/lib/reasoning/types";

const STAGE: Record<EquationStage, L> = {
  general: { en: "General formula", zh: "一般公式" },
  given: { en: "Given", zh: "已知" },
  substitution: { en: "Substitute", zh: "代入" },
  intermediate: { en: "Work out", zh: "计算" },
  result: { en: "Result", zh: "结果" },
  interpretation: { en: "Meaning", zh: "含义" },
};

/** A worked calculation, regenerated from the live state. "=" marks exact decimals and "≈" rounded ones. */
export function DynamicEquation({ block }: { block: EquationBlock }) {
  const t = useT();
  return (
    <section aria-label={t(block.title)} className="min-w-0" data-equation={block.id}>
      <h3 className="mb-2 font-serif text-[17px] text-ink">{t(block.title)}</h3>
      <div className="space-y-1">
        {block.rows.map((r, i) => {
          const repeat = i > 0 && block.rows[i - 1].stage === r.stage;
          return (
            <div key={i} className="grid grid-cols-[84px_minmax(0,1fr)] items-baseline gap-x-3 sm:grid-cols-[100px_minmax(0,1fr)]" data-stage={r.stage}>
              <div className="text-[11.5px] text-muted">{repeat ? <span className="sr-only">{t(STAGE[r.stage])}</span> : t(STAGE[r.stage])}</div>
              <div className={`min-w-0 overflow-x-auto overflow-y-hidden py-0.5 text-[14px] ${r.stage === "result" ? "text-ink" : "text-ink-dim"}`}>
                {r.tex && <Tex math={`\\displaystyle ${r.tex}`} />}
                {r.text && <p className="text-[13px] leading-relaxed text-ink">{t(r.text)}</p>}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}

export function NumericalComputation({ blocks }: { blocks: EquationBlock[] }) {
  const t = useT();
  return (
    <div>
      <div className="grid gap-x-10 gap-y-6 grid-cols-[repeat(auto-fit,minmax(min(100%,400px),1fr))]">
        {blocks.map((b) => (
          <DynamicEquation key={b.id} block={b} />
        ))}
      </div>
      <p className="mt-4 text-[12px] text-muted">{t({ en: "= is an exact decimal. ≈ is rounded to four decimals for display only; the calculation keeps full precision.", zh: "= 表示精确小数；≈ 表示仅在显示时四舍五入到四位小数，计算保留完整精度。" })}</p>
    </div>
  );
}
