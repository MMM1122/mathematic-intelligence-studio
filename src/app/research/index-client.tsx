"use client";
import Link from "next/link";
import { useT } from "@/i18n";
import { StudioIndex } from "@/components/studio/StudioIndex";

export function ResearchIndex() {
  const t = useT();
  const kinds = [
    { k: { en: "Observation", zh: "观察" }, d: { en: "What was measured in these runs.", zh: "在这些运行中测得的结果。" } },
    { k: { en: "Mathematical guarantee", zh: "数学保证" }, d: { en: "True for every input satisfying stated assumptions — proven, not observed.", zh: "对满足假设的所有输入都成立——经证明，而非观察。" } },
    { k: { en: "Empirical finding", zh: "经验发现" }, d: { en: "A pattern that held across the trials you ran, under your controls.", zh: "在你的控制条件下、所运行的试验中成立的规律。" } },
    { k: { en: "Hypothesis", zh: "假设" }, d: { en: "A testable prediction stated before running.", zh: "运行前提出的可检验预测。" } },
    { k: { en: "Possible explanation", zh: "可能的解释" }, d: { en: "A mechanism consistent with the evidence — not established as the cause.", zh: "与证据一致的机制——尚未确立为原因。" } },
  ];
  return (
    <StudioIndex
      studio="research"
      title={{ en: "Research Playground", zh: "研究实验场" }}
      intro={{
        en: "Controlled experiments for comparing algorithms. State a question and a hypothesis, fix a seed, vary one thing, and export the results. Patterns you observe are evidence — not automatically causes.",
        zh: "用于比较算法的受控实验。提出问题与假设，固定种子，只改变一个变量，并导出结果。观察到的规律是证据——并不自动等于原因。",
      }}
    >
      <section className="mb-12 grid gap-px bg-line sm:grid-cols-2 lg:grid-cols-5">
        {kinds.map((x) => (
          <div key={x.k.en} className="bg-bg p-4">
            <div className="font-serif text-[16px] text-ink">{t(x.k)}</div>
            <p className="mt-1 text-[12.5px] text-ink-dim">{t(x.d)}</p>
          </div>
        ))}
      </section>
      <p className="-mt-6 mb-12 text-[14px] text-ink-dim">
        <Link href="/research/representations" className="text-gold underline decoration-line-strong underline-offset-4">{t({ en: "Representations of Mathematics", zh: "数学的表示方式" })}</Link>
        {" "}{t({ en: "is an optional mode for studying how different presentations of one idea compare. It is off by default.", zh: "是一个可选模式，用于研究同一概念的不同呈现方式；默认关闭。" })}
      </p>
    </StudioIndex>
  );
}
