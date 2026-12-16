"use client";
import type { ReactNode } from "react";
import { useT, type L } from "@/i18n";
import { Btn, Section } from "@/components/controls";
import { downloadJSON, downloadText, toCSV } from "@/lib/storage/export";

/** The five epistemic categories every research result must be sorted into. */
export type FindingKind = "observation" | "guarantee" | "empirical" | "hypothesis" | "explanation";

const KIND_LABEL: Record<FindingKind, L> = {
  observation: { en: "Observation", zh: "观察" },
  guarantee: { en: "Mathematical guarantee", zh: "数学保证" },
  empirical: { en: "Empirical finding", zh: "经验发现" },
  hypothesis: { en: "Hypothesis", zh: "假设" },
  explanation: { en: "Possible explanation", zh: "可能的解释" },
};

const KIND_HINT: Record<FindingKind, L> = {
  observation: { en: "What this exact run produced. True for this seed only.", zh: "本次运行的结果，只对这个种子成立。" },
  guarantee: { en: "A theorem; holds whenever its stated conditions hold.", zh: "定理；在其条件成立时总是成立。" },
  empirical: { en: "A pattern across the trials run here. Not a proof.", zh: "在这里运行的试验中出现的规律，不是证明。" },
  hypothesis: { en: "Your prediction, written before looking.", zh: "你在查看结果之前写下的预测。" },
  explanation: { en: "A plausible mechanism. Not tested by this experiment.", zh: "可能的机制，本实验并未检验。" },
};

const KIND_STYLE: Record<FindingKind, string> = {
  observation: "border-c2 text-c2",
  guarantee: "border-ok text-ok",
  empirical: "border-gold text-gold",
  hypothesis: "border-sage text-sage",
  explanation: "border-line-strong text-ink-dim",
};

export interface Finding {
  kind: FindingKind;
  text: ReactNode;
}

export function Findings({ items }: { items: Finding[] }) {
  const t = useT();
  return (
    <ul className="space-y-2">
      {items.map((f, i) => (
        <li key={i} className={`border-l-2 pl-3 ${KIND_STYLE[f.kind]}`}>
          <div className="font-mono text-[10.5px] uppercase tracking-[0.12em]" title={t(KIND_HINT[f.kind])}>
            {t(KIND_LABEL[f.kind])}
          </div>
          <div className="text-[12.5px] leading-relaxed text-ink">{f.text}</div>
        </li>
      ))}
    </ul>
  );
}

export function FindingLegend() {
  const t = useT();
  return (
    <dl className="grid gap-1 text-[11.5px] sm:grid-cols-2">
      {(Object.keys(KIND_LABEL) as FindingKind[]).map((k) => (
        <div key={k} className={`border-l-2 pl-2 ${KIND_STYLE[k]}`}>
          <dt className="font-mono text-[10px] uppercase tracking-[0.1em]">{t(KIND_LABEL[k])}</dt>
          <dd className="text-ink-dim">{t(KIND_HINT[k])}</dd>
        </div>
      ))}
    </dl>
  );
}

/** Research design: question, hypothesis and the three kinds of variables. */
export function ResearchDesign({
  question,
  hypothesis,
  setHypothesis,
  independent,
  dependent,
  controlled,
  placeholder,
}: {
  question: L;
  hypothesis: string;
  setHypothesis: (s: string) => void;
  independent: L;
  dependent: L;
  controlled: L;
  placeholder: L;
}) {
  const t = useT();
  const row = (k: L, v: L) => (
    <div className="grid grid-cols-[110px_1fr] gap-2 text-[12px]">
      <dt className="text-muted">{t(k)}</dt>
      <dd className="text-ink-dim">{t(v)}</dd>
    </div>
  );
  return (
    <Section title={t({ en: "Research design", zh: "研究设计" })}>
      <p className="text-[13px] leading-snug text-ink">{t(question)}</p>
      <label className="block text-[12px] text-ink-dim">
        {t({ en: "Your hypothesis (write it before running)", zh: "你的假设（运行前写下）" })}
        <textarea
          value={hypothesis}
          onChange={(e) => setHypothesis(e.target.value)}
          rows={3}
          maxLength={600}
          className="mt-1 w-full resize-y rounded-sm border border-line bg-bg2 p-2 text-[12.5px] text-ink focus:border-line-strong"
          placeholder={t(placeholder)}
        />
      </label>
      <dl className="space-y-1">
        {row({ en: "Independent", zh: "自变量" }, independent)}
        {row({ en: "Dependent", zh: "因变量" }, dependent)}
        {row({ en: "Controlled", zh: "控制变量" }, controlled)}
      </dl>
    </Section>
  );
}

export function ExportResults({ name, rows, json }: { name: string; rows: () => Record<string, unknown>[]; json: () => unknown }) {
  const t = useT();
  return (
    <div className="flex flex-wrap gap-2">
      <Btn variant="outline" onClick={() => downloadText(toCSV(rows()), `${name}.csv`, "text/csv")}>
        {t({ en: "Results CSV", zh: "结果 CSV" })}
      </Btn>
      <Btn variant="outline" onClick={() => downloadJSON(json(), `${name}.json`)}>
        {t({ en: "Full JSON", zh: "完整 JSON" })}
      </Btn>
    </div>
  );
}
