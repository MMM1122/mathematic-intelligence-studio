"use client";
import Link from "next/link";
import type { ReactNode } from "react";
import { useT, type L } from "@/i18n";
import { EXPERIMENTS, experimentHref, type StudioId } from "@/data/experiment-registry";
import { getConcept } from "@/data/knowledge-graph";

export function StudioIndex({ studio, title, intro, aside, children }: { studio: StudioId; title: L; intro: L; aside?: ReactNode; children?: ReactNode }) {
  const t = useT();
  const items = EXPERIMENTS.filter((e) => e.studio === studio);
  const groups = Array.from(new Set(items.map((e) => e.group.en)));
  return (
    <main className="mx-auto w-full max-w-6xl px-4 pb-16 pt-10">
      <header className="mb-10 grid gap-6 md:grid-cols-[1fr_auto]">
        <div>
          <h1 className="font-serif text-[40px] leading-tight text-ink">{t(title)}</h1>
          <p className="mt-3 max-w-2xl text-[15px] leading-relaxed text-ink-dim">{t(intro)}</p>
        </div>
        {aside}
      </header>
      {children}
      {groups.map((g) => {
        const gi = items.filter((e) => e.group.en === g);
        return (
          <section key={g} className="mb-10">
            <h2 className="mb-3 border-b border-line pb-2 font-mono text-[11px] uppercase tracking-[0.14em] text-muted">{t(gi[0].group)}</h2>
            <ul className="grid border-l border-t border-line sm:grid-cols-2 lg:grid-cols-3">
              {gi.map((e) => {
                const body = (
                  <>
                    <div className="flex items-start justify-between gap-2">
                      <h3 className={`font-serif text-[19px] leading-snug ${e.status === "available" ? "text-ink group-hover:text-gold" : "text-ink-dim"}`}>{t(e.title)}</h3>
                      <span className={`shrink-0 font-mono text-[10px] uppercase tracking-wider ${e.status === "available" ? "text-ok" : "text-muted"}`}>{e.status === "available" ? t({ en: "available", zh: "可用" }) : t({ en: "planned", zh: "计划中" })}</span>
                    </div>
                    <p className="mt-2 text-[13px] leading-relaxed text-ink-dim">{t(e.tagline)}</p>
                    {e.plannedScope && (
                      <ul className="mt-3 space-y-1 text-[12px] text-muted">
                        {e.plannedScope.map((s) => (
                          <li key={s.en}>— {t(s)}</li>
                        ))}
                      </ul>
                    )}
                    {e.concepts.length > 0 && (
                      <p className="mt-3 font-mono text-[10.5px] text-muted">
                        {e.concepts
                          .map((c) => getConcept(c)?.label.en)
                          .filter(Boolean)
                          .slice(0, 4)
                          .join(" · ")}
                      </p>
                    )}
                  </>
                );
                return (
                  <li key={e.id} className="border-b border-r border-line bg-bg">
                    {e.status === "available" ? (
                      <Link href={experimentHref(e)} className="group block h-full p-5 transition-colors hover:bg-bg2">
                        {body}
                      </Link>
                    ) : (
                      <div className="h-full p-5">{body}</div>
                    )}
                  </li>
                );
              })}
            </ul>
          </section>
        );
      })}
    </main>
  );
}
