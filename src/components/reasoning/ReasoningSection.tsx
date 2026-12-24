"use client";
import { useState, type ReactNode } from "react";
import { useT, type L } from "@/i18n";
import { Btn } from "@/components/controls";
import type { Derivation, EquationBlock } from "@/lib/reasoning/types";
import { DerivationStepper, type StepperApi } from "./DerivationStepper";
import { NumericalComputation } from "./DynamicEquation";
import { FormulaParts, InteractiveFormula } from "./InteractiveFormula";
import { SymbolInspector } from "./SymbolInspector";

/**
 * Linked formulas, a live worked calculation and a derivation for lessons that keep their own canvas
 * and layout. Must be rendered inside a symbol focus scope.
 */
export function ReasoningSection({ formulas, blocks, derivation, stepper, note }: { formulas: { id: string; title: L; tex: string }[]; blocks: EquationBlock[]; derivation: Derivation; stepper: StepperApi; note?: ReactNode }) {
  const t = useT();
  const [annotated, setAnnotated] = useState(true);
  return (
    <section aria-label={t({ en: "Formulas and derivation", zh: "公式与推导" })} className="space-y-8 py-2">
      <div className="grid gap-x-10 gap-y-6 md:grid-cols-2">
        <div className="min-w-0 space-y-4">
          <div className="flex items-baseline justify-between gap-3">
            <h2 className="font-serif text-[20px] text-ink">{t({ en: "Formula and meaning", zh: "公式与含义" })}</h2>
            <Btn active={annotated} onClick={() => setAnnotated(!annotated)}>{t({ en: "Formula Anatomy", zh: "公式剖析" })}</Btn>
          </div>
          {formulas.map((f) => (
            <div key={f.id}>
              <div className="text-[12.5px] text-muted">{t(f.title)}</div>
              <InteractiveFormula tex={f.tex} annotated={annotated} main />
              {annotated && <FormulaParts tex={f.tex} />}
            </div>
          ))}
        </div>
        <div className="min-w-0 space-y-3 md:pt-10">
          {note}
          <div className="md:min-h-[190px]"><SymbolInspector /></div>
        </div>
      </div>
      <div className="grid gap-x-10 gap-y-8 md:grid-cols-2">
        <NumericalComputation blocks={blocks} />
        <DerivationStepper derivation={derivation} stepper={stepper} annotated={annotated} />
      </div>
    </section>
  );
}
