"use client";
import Link from "next/link";
import { useT } from "@/i18n";
import { StudioIndex } from "@/components/studio/StudioIndex";
import { CONCEPTS, DOMAIN_LABELS, type Domain } from "@/data/knowledge-graph";
import {conceptHref} from "@/data/cpsc340/curriculum";
import { EXPERIMENTS } from "@/data/experiment-registry";

const DOMAINS: Domain[] = ["linear-algebra", "calculus", "probability", "optimization", "information", "quantum"];

export function FoundationsIndex() {
  const t = useT();
  return (
    <StudioIndex
      studio="foundations"
      title={{ en: "Mathematical Foundations", zh: "数学基础" }}
      intro={{
        en: "The concepts machine learning is built on, plus information theory, cryptography and quantum computation. Every topic below links to the live experiment that teaches it.",
        zh: "机器学习所依赖的数学概念，以及信息论、密码学与量子计算。下面每个主题都链接到讲授它的实时实验。",
      }}
    >
      <Link href="/machine-learning/classification?mode=trace" className="mb-6 block text-gold">{t({en:"Multivariable calculus → Matrix calculus · Trace one logistic update",zh:"多元微积分 → 矩阵求导 · 追踪一次逻辑回归更新"})}</Link>
      <section className="mb-12">
        <h2 className="mb-3 border-b border-line pb-2 font-mono text-[11px] uppercase tracking-[0.14em] text-muted">{t({ en: "Topic coverage", zh: "主题覆盖" })}</h2>
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {DOMAINS.map((d) => (
            <div key={d}>
              <h3 className="mb-2 font-serif text-[18px] text-ink">{t(DOMAIN_LABELS[d])}</h3>
              <ul className="space-y-1 text-[13px]">
                {CONCEPTS.filter((c) => c.domain === d).map((c) => {
                  const ex = EXPERIMENTS.find((e) => e.status === "available" && e.concepts.includes(c.id));
                  return (
                    <li key={c.id} className="flex items-baseline justify-between gap-2">
                      {ex ? (
                        <Link href={conceptHref(ex.id,c.id)} className="text-ink-dim hover:text-gold">
                          {t(c.label)}
                        </Link>
                      ) : (
                        <Link href={`/knowledge-map?focus=${c.id}`} className="text-muted hover:text-ink-dim">
                          {t(c.label)}
                        </Link>
                      )}
                      <span className={`font-mono text-[9.5px] uppercase ${ex ? "text-ok" : "text-muted"}`}>{ex ? t({en:"live",zh:"可实验"}) : t({ en: "definition", zh: "定义" })}</span>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </div>
      </section>
    </StudioIndex>
  );
}
