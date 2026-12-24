"use client";
import Link from "next/link";
import { useRef, type ReactNode, type RefObject } from "react";
import { useT } from "@/i18n";
import { EXPERIMENTS, experimentHref, type ExperimentMeta } from "@/data/experiment-registry";
import { getConcept } from "@/data/knowledge-graph";
import { LearningLayers } from "@/components/learning/LearningLayers";
import type { LearningContent } from "@/components/learning/types";
import { MathScratchpad } from "@/components/reasoning/MathScratchpad";
import { useProgress } from "@/stores/progress";

/**
 * Universal experiment workspace.
 * Left: navigation & prerequisites · Center: canvas · Right: parameters, equations, numbers ·
 * Bottom: playback controls + five-layer learning engine.
 */
export function Workspace({
  meta,
  center,
  right,
  controls,
  below,
  learning,
  centerRef,
  centerClassName = "aspect-[4/3] lg:aspect-auto lg:h-[min(68vh,720px)]",
}: {
  meta: ExperimentMeta;
  center: ReactNode;
  right: ReactNode;
  controls?: ReactNode;
  below?: ReactNode;
  learning?: LearningContent;
  centerRef?: RefObject<HTMLDivElement | null>;
  centerClassName?: string;
}) {
  const t = useT();
  const localRef = useRef<HTMLDivElement>(null);
  const ref = centerRef ?? localRef;
  const siblings = EXPERIMENTS.filter((e) => e.studio === meta.studio);
  const progress = useProgress((s) => s.concepts);
  return (
    <div className="mx-auto grid max-w-[1800px] grid-cols-1 lg:grid-cols-[230px_minmax(0,1fr)_320px] lg:grid-rows-[auto_1fr]">
      <aside className="order-4 border-line px-4 py-4 lg:col-start-1 lg:row-span-2 lg:row-start-1 lg:border-r">
        <nav aria-label="Experiments">
          <h2 className="mb-2 font-mono text-[10.5px] uppercase tracking-[0.14em] text-muted">{t({ en: "Experiments", zh: "实验" })}</h2>
          <ul className="space-y-0.5">
            {siblings.map((e) => (
              <li key={e.id}>
                {e.status === "available" ? (
                  <Link
                    href={experimentHref(e)}
                    className={`block py-1 text-[13px] ${e.id === meta.id ? "text-gold" : "text-ink-dim hover:text-ink"}`}
                    aria-current={e.id === meta.id ? "page" : undefined}
                  >
                    {t(e.title)}
                  </Link>
                ) : (
                  <span className="block py-1 text-[13px] text-muted">
                    {t(e.title)} <span className="font-mono text-[10px] uppercase">· {t({ en: "planned", zh: "计划中" })}</span>
                  </span>
                )}
              </li>
            ))}
          </ul>
        </nav>
        {meta.prerequisites.length > 0 && (
          <div className="mt-6">
            <h2 className="mb-2 font-mono text-[10.5px] uppercase tracking-[0.14em] text-muted">{t({ en: "Prerequisite concepts", zh: "先修概念" })}</h2>
            <ul className="space-y-1">
              {meta.prerequisites.map((id) => {
                const c = getConcept(id);
                if (!c) return null;
                const st = progress[id];
                return (
                  <li key={id}>
                    <Link href={`/knowledge-map?focus=${id}`} className="flex items-start gap-2 text-[12.5px] text-ink-dim hover:text-ink">
                      <span aria-hidden className={`mt-[5px] inline-block h-1.5 w-1.5 shrink-0 rounded-full ${st === "understood" ? "bg-ok" : st === "review" ? "bg-danger" : "bg-line-strong"}`} />
                      <span>
                        {t(c.label)}
                        {st && <span className="sr-only"> ({st})</span>}
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        )}
        {meta.publicLectures && (
          <div className="mt-6">
            <h2 className="mb-2 font-mono text-[10.5px] uppercase tracking-[0.14em] text-muted">{t({ en: "Related public CPSC 340 lectures", zh: "相关 CPSC 340 公开讲座" })}</h2>
            <ul className="space-y-1 text-[12px] text-ink-dim">
              {meta.publicLectures.map((l) => (
                <li key={l}>{l}</li>
              ))}
            </ul>
            <p className="mt-2 text-[11px] leading-snug text-muted">
              {t({ en: "Titles from publicly available course materials; not a claim about any specific semester's syllabus.", zh: "标题来自公开课程资料，并不代表某学期的具体教学大纲。" })}
            </p>
          </div>
        )}
      </aside>
      <main className="order-1 min-w-0 lg:col-start-2 lg:row-start-1">
        <header className="flex flex-wrap items-baseline gap-x-4 gap-y-1 px-4 pb-3 pt-5">
          <h1 className="font-serif text-[28px] leading-tight text-ink">{t(meta.title)}</h1>
          <p className="text-[13.5px] text-ink-dim">{t(meta.tagline)}</p>
        </header>
        <div ref={ref} className={`relative w-full bg-bg ${centerClassName}`}>
          {center}
        </div>
        {controls}
      </main>
      {/* on small screens the parameters come between the canvas and this section */}
      <section aria-label={t({ en: "Explanation", zh: "讲解" })} className="order-3 min-w-0 lg:col-start-2 lg:row-start-2">
        {below && <div className="border-b border-line px-4 py-4">{below}</div>}
        {learning && (
          <div className="px-4 pb-10 pt-2">
            <LearningLayers content={learning} />
          </div>
        )}
        <details className="border-t border-line px-4 py-4">
          <summary className="cursor-pointer font-serif text-[18px] text-ink">{t({ en: "Scratchpad", zh: "草稿本" })}</summary>
          <div className="pt-4">
            <MathScratchpad workspace={meta.id} title={meta.title.en} />
          </div>
        </details>
      </section>
      <aside className="order-2 border-line lg:col-start-3 lg:row-span-2 lg:row-start-1 lg:max-h-[calc(100vh-56px)] lg:overflow-y-auto lg:border-l lg:sticky lg:top-14 lg:self-start">{right}</aside>
    </div>
  );
}
