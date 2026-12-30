"use client";
import Link from "next/link";
import { modes, href, bi } from "@/data/cpsc340/curriculum";
import { useQuery } from "./query";
import { useState, useEffect, useRef, type ReactNode, type RefObject } from "react";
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
  target,
  centerRef,
  centerClassName = "aspect-[4/3] lg:aspect-auto lg:h-[min(68vh,720px)]",
}: {
  meta: ExperimentMeta;
  center: ReactNode;
  right: ReactNode;
  controls?: ReactNode;
  below?: ReactNode;
  learning?: LearningContent;
  target?: string;
  centerRef?: RefObject<HTMLDivElement | null>;
  centerClassName?: string;
}) {
  const t = useT();
  const query = useQuery(),
    layer = query.get("layer");
  const [focus, setFocus] = useState(false);
  const focused = focus && (layer === "reconstruct" || layer?.toLowerCase() === "l6");
  const variants = Object.keys(modes).filter((k) => k.startsWith(meta.id + ":"));
  const active = target ?? meta.id;
  useEffect(() => {
    if (layer && ["reconstruct", "transfer", "math", "code", "l6", "l7"].includes(layer.toLowerCase()))
      document.getElementById("layers")?.scrollIntoView({ block: "start" });
  }, [layer, focused]);

  const localRef = useRef<HTMLDivElement>(null);
  const ref = centerRef ?? localRef;
  const siblings = EXPERIMENTS.filter((e) => e.studio === meta.studio);
  const progress = useProgress((s) => s.concepts);
  return (
    <div
      data-practice-focus={focused || undefined}
      className="studio-workspace mx-auto grid max-w-[1800px] grid-cols-1 lg:grid-cols-[230px_minmax(0,1fr)_320px] lg:grid-rows-[auto_1fr]"
    >
      <aside className="order-4 border-line px-4 py-4 lg:col-start-1 lg:row-span-2 lg:row-start-1 lg:border-r">
        <nav aria-label={t(bi("Experiments", "实验"))}>
          <h2 className="mb-2 font-mono text-[10.5px] uppercase tracking-[0.14em] text-muted">{t({ en: "Experiments", zh: "实验" })}</h2>
          <ul className="space-y-0.5">
            {Array.from(new Set(siblings.map((e) => e.group.en))).map((group) => {
              const items = siblings.filter((e) => e.group.en === group);
              const links = items.map((e) => (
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
              ));
              return siblings.length > 15 ? (
                <li key={group}>
                  <details open={group === meta.group.en}>
                    <summary className="cursor-pointer py-2 text-xs text-muted">{t(items[0].group)}</summary>
                    <ul className="pl-2">{links}</ul>
                  </details>
                </li>
              ) : (
                links
              );
            })}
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
                      <span
                        aria-hidden
                        className={`mt-[5px] inline-block h-1.5 w-1.5 shrink-0 rounded-full ${st === "understood" ? "bg-ok" : st === "review" ? "bg-danger" : "bg-line-strong"}`}
                      />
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
            <h2 className="mb-2 font-mono text-[10.5px] uppercase tracking-[0.14em] text-muted">
              {t({ en: "Related public CPSC 340 lectures", zh: "相关 CPSC 340 公开讲座" })}
            </h2>
            <ul className="space-y-1 text-[12px] text-ink-dim">
              {meta.publicLectures.map((l) => (
                <li key={l}>{l}</li>
              ))}
            </ul>
            <p className="mt-2 text-[11px] leading-snug text-muted">
              {t({
                en: "Titles from publicly available course materials; not a claim about any specific semester's syllabus.",
                zh: "标题来自公开课程资料，并不代表某学期的具体教学大纲。",
              })}
            </p>
          </div>
        )}
      </aside>
      <main className="order-1 min-w-0 lg:col-start-2 lg:row-start-1">
        <header className="flex flex-wrap items-baseline gap-x-4 gap-y-1 px-4 pb-3 pt-5">
          <h1 className="font-serif text-[28px] leading-tight text-ink">{t(meta.title)}</h1>
          <p className="text-[13.5px] text-ink-dim">{t(meta.tagline)}</p>
          {variants.length > 0 && (
            <div className="flex w-full flex-wrap gap-x-4 gap-y-2 text-[13px]">
              {[...(["classification", "clustering"].includes(meta.id) ? [] : [meta.id]), ...variants].map((k) => (
                <a className={active === k ? "text-gold underline underline-offset-4" : "text-ink-dim hover:text-ink"} key={k} href={href(k)}>
                  {t(modes[k] ?? bi("Studio", "原实验"))}
                </a>
              ))}
            </div>
          )}
        </header>
        <div ref={ref} className={`relative w-full bg-bg ${centerClassName}`}>
          {center}
        </div>
        {controls}
      </main>
      {/* on small screens the parameters come between the canvas and this section */}
      <section aria-label={t({ en: "Explanation", zh: "讲解" })} className="order-3 min-w-0 lg:col-start-2 lg:row-start-2">
        {below && <div hidden={!!focused} className="border-b border-line px-4 py-4">{below}</div>}
        {learning && (
          <div id="layers" className="scroll-mt-16 px-4 pb-10 pt-2">
            <LearningLayers content={learning} target={active} focused={!!focused} focus={setFocus} />
          </div>
        )}
        <details className="border-t border-line px-4 py-4">
          <summary className="cursor-pointer font-serif text-[18px] text-ink">{t({ en: "Scratchpad", zh: "草稿本" })}</summary>
          <div className="pt-4">
            <MathScratchpad workspace={meta.id} title={meta.title.en} />
          </div>
        </details>
      </section>
      <aside className="order-2 min-w-0 border-line lg:col-start-3 lg:row-span-2 lg:row-start-1 lg:max-h-[calc(100vh-56px)] lg:overflow-y-auto lg:border-l lg:sticky lg:top-14 lg:self-start">
        {right}
      </aside>
    </div>
  );
}
