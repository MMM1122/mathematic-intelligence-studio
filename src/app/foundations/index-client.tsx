"use client";
import Link from "next/link";
import { useT } from "@/i18n";
import { StudioIndex } from "@/components/studio/StudioIndex";
import { CONCEPTS, DOMAIN_LABELS, type Domain } from "@/data/knowledge-graph";
import { EXPERIMENTS, experimentHref } from "@/data/experiment-registry";

const DOMAINS: Domain[] = ["linear-algebra", "calculus", "probability", "optimization"];

export function FoundationsIndex() {
  const t = useT();
  return (
    <StudioIndex
      studio="foundations"
      title={{ en: "Mathematical Foundations", zh: "数学基础" }}
      intro={{
        en: "The concepts machine learning is built on. Experiments marked available run live in your browser; every other topic is listed in the knowledge map with its status, and links to the experiment where it is currently taught.",
        zh: "机器学习所依赖的数学概念。标记为“可用”的实验在浏览器中实时运行；其余主题在知识图谱中列出状态，并链接到当前讲授它的实验。",
      }}
    >
      <section className="mb-12">
        <h2 className="mb-3 border-b border-line pb-2 font-mono text-[11px] uppercase tracking-[0.14em] text-muted">{t({ en: "Topic coverage", zh: "主题覆盖" })}</h2>
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
          {DOMAINS.map((d) => (
            <div key={d}>
              <h3 className="mb-2 font-serif text-[18px] text-ink">{t(DOMAIN_LABELS[d])}</h3>
              <ul className="space-y-1 text-[13px]">
                {CONCEPTS.filter((c) => c.domain === d).map((c) => {
                  const ex = EXPERIMENTS.find((e) => e.status === "available" && e.concepts.includes(c.id));
                  return (
                    <li key={c.id} className="flex items-baseline justify-between gap-2">
                      {ex ? (
                        <Link href={experimentHref(ex)} className="text-ink-dim hover:text-gold">
                          {t(c.label)}
                        </Link>
                      ) : (
                        <Link href={`/knowledge-map?focus=${c.id}`} className="text-muted hover:text-ink-dim">
                          {t(c.label)}
                        </Link>
                      )}
                      <span className={`font-mono text-[9.5px] uppercase ${ex ? "text-ok" : "text-muted"}`}>{ex ? "live" : t({ en: "planned", zh: "计划" })}</span>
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
