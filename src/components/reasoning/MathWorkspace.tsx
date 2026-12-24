"use client";
import Link from "next/link";
import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode, type RefObject } from "react";
import { useT, type L } from "@/i18n";
import { Btn } from "@/components/controls";
import { EXPERIMENTS, experimentHref, type ExperimentMeta } from "@/data/experiment-registry";
import { getConcept } from "@/data/knowledge-graph";
import { useProgress } from "@/stores/progress";

export type LearningMode = "visual" | "formula" | "derivation" | "numerical" | "challenge" | "connections";

export const MODE_LABEL: Record<LearningMode, L> = {
  visual: { en: "Visual", zh: "图形" },
  formula: { en: "Formula", zh: "公式" },
  derivation: { en: "Derivation", zh: "推导" },
  numerical: { en: "Numerical", zh: "数值" },
  challenge: { en: "Challenge", zh: "挑战" },
  connections: { en: "Connections", zh: "关联" },
};
export const ALL_MODES = Object.keys(MODE_LABEL) as LearningMode[];

export interface WorkspaceSection {
  id: string;
  title: L;
  node: ReactNode;
}

const MIN = 28;
const MAX = 62;

/**
 * The reusable learning workspace: concept navigation, canvas, formula panel and working area.
 * It owns only layout. The mathematical state lives in the module, so changing mode or resizing
 * a panel can never reset it.
 */
export function MathWorkspace({
  meta,
  mode,
  modes = ALL_MODES,
  onMode,
  banner,
  canvas,
  canvasBoxRef,
  controls,
  compact = false,
  panel,
  sections,
  sectionNav,
}: {
  meta: ExperimentMeta;
  mode: LearningMode;
  modes?: LearningMode[];
  onMode: (m: LearningMode) => void;
  banner?: ReactNode;
  /** Null hides the canvas entirely (static presentation condition). */
  canvas: ReactNode | null;
  canvasBoxRef?: RefObject<HTMLDivElement | null>;
  controls?: ReactNode;
  /** Leave room under the canvas for a second synchronised view. */
  compact?: boolean;
  panel: ReactNode;
  sections: WorkspaceSection[];
  sectionNav?: ReactNode;
}) {
  const t = useT();
  const [nav, setNav] = useState(true);
  const [study, setStudy] = useState(false);
  const [wide, setWide] = useState<"split" | "visual" | "formula">("split");
  const [right, setRight] = useState(42);
  const row = useRef<HTMLDivElement>(null);
  const progress = useProgress((s) => s.concepts);
  useEffect(() => {
    document.documentElement.dataset.study = study ? "on" : "off";
    return () => {
      delete document.documentElement.dataset.study;
    };
  }, [study]);
  const siblings = EXPERIMENTS.filter((e) => e.studio === meta.studio && e.status === "available");
  const groups = Array.from(new Set(siblings.map((e) => e.group.en)));
  const pct = wide === "formula" ? MAX : right;
  const stacked = wide === "visual" || canvas === null;
  const clampPct = (v: number) => Math.min(MAX, Math.max(MIN, v));
  const drag = (e: PointerEvent<HTMLDivElement>) => {
    if (!e.currentTarget.hasPointerCapture?.(e.pointerId)) return;
    const r = row.current?.getBoundingClientRect();
    if (!r) return;
    setWide("split");
    setRight(clampPct(((r.right - e.clientX) / r.width) * 100));
  };
  const nudge = (e: KeyboardEvent) => {
    const d = e.key === "ArrowLeft" ? 3 : e.key === "ArrowRight" ? -3 : 0;
    if (!d) return;
    e.preventDefault();
    setWide("split");
    setRight(clampPct(pct + d));
  };
  const tabKey = (e: KeyboardEvent) => {
    const d = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
    if (!d) return;
    e.preventDefault();
    const next = modes[(modes.indexOf(mode) + d + modes.length) % modes.length];
    onMode(next);
    document.getElementById(`mode-${next}`)?.focus();
  };
  const showNav = nav && !study;
  const top = study ? "lg:top-0 lg:max-h-screen" : "lg:top-14 lg:max-h-[calc(100vh-56px)]";

  return (
    <div className="mx-auto w-full max-w-[1800px]">
      <header className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3 border-b border-line px-4 pb-0 pt-4">
        <div className="min-w-0 pb-2">
          <h1 className="font-serif text-[27px] leading-tight text-ink">{t(meta.title)}</h1>
          <p className="text-[13.5px] text-ink-dim">{t(meta.tagline)}</p>
        </div>
        <div className="flex max-w-full flex-wrap items-center gap-x-4">
          <div role="tablist" aria-label={t({ en: "Learning mode", zh: "学习模式" })} className="flex max-w-full overflow-x-auto" onKeyDown={tabKey}>
            {modes.map((m) => (
              <button key={m} id={`mode-${m}`} role="tab" type="button" aria-selected={m === mode} aria-controls="mode-panel" tabIndex={m === mode ? 0 : -1} onClick={() => onMode(m)} className={`shrink-0 border-b-2 px-3 py-2.5 text-[13.5px] ${m === mode ? "border-gold text-ink" : "border-transparent text-ink-dim hover:text-ink"}`}>
                {t(MODE_LABEL[m])}
              </button>
            ))}
          </div>
          <div className="hidden items-center lg:flex">
            {!study && <Btn active={nav} onClick={() => setNav(!nav)}>{t({ en: "Concepts", zh: "概念栏" })}</Btn>}
            {canvas !== null && (
              <>
                <Btn active={wide === "visual"} onClick={() => setWide(wide === "visual" ? "split" : "visual")}>{t({ en: "Widen canvas", zh: "放大图形" })}</Btn>
                <Btn active={wide === "formula"} onClick={() => setWide(wide === "formula" ? "split" : "formula")}>{t({ en: "Widen formulas", zh: "放大公式" })}</Btn>
              </>
            )}
          </div>
          <Btn active={study} onClick={() => setStudy(!study)}>{study ? t({ en: "Leave study mode", zh: "退出专注" }) : t({ en: "Study mode", zh: "专注模式" })}</Btn>
        </div>
      </header>
      {banner}
      <div className="flex flex-col lg:flex-row">
        {showNav && (
          <aside className="order-last border-line px-4 py-4 lg:order-first lg:w-[212px] lg:shrink-0 lg:border-r">
            <nav aria-label={t({ en: "Concept navigation", zh: "概念导航" })}>
              {groups.map((g) => (
                <details key={g} open={g === meta.group.en} className="mb-2">
                  <summary className="cursor-pointer py-1 text-[12.5px] text-muted hover:text-ink">{t(siblings.find((e) => e.group.en === g)!.group)}</summary>
                  <ul>
                    {siblings.filter((e) => e.group.en === g).map((e) => (
                      <li key={e.id}>
                        <Link href={experimentHref(e)} aria-current={e.id === meta.id ? "page" : undefined} className={`block py-1 pl-3 text-[13px] leading-snug ${e.id === meta.id ? "text-gold" : "text-ink-dim hover:text-ink"}`}>{t(e.title)}</Link>
                      </li>
                    ))}
                  </ul>
                </details>
              ))}
            </nav>
            <h2 className="mb-1 mt-5 text-[12.5px] text-muted">{t({ en: "Taught here", zh: "本课概念" })}</h2>
            <ul>
              {meta.concepts.map((id) => {
                const c = getConcept(id);
                return c ? (
                  <li key={id}>
                    <Link href={`/knowledge-map?focus=${id}`} className="block py-0.5 text-[13px] text-ink-dim hover:text-ink">
                      {t(c.label)} {progress[id] === "understood" && <span className="text-ok">✓<span className="sr-only">{t({ en: "understood", zh: "已理解" })}</span></span>}
                    </Link>
                  </li>
                ) : null;
              })}
            </ul>
          </aside>
        )}
        <main className="min-w-0 flex-1">
          <div ref={row} className={`flex flex-col ${stacked ? "" : "lg:flex-row"}`} style={{ "--right": `${pct}%` } as React.CSSProperties}>
            {canvas !== null && (
              <div className={`contents ${stacked ? "" : "lg:block lg:min-w-0 lg:flex-1"}`}>
                <div ref={canvasBoxRef} className={`relative order-1 w-full bg-bg ${compact ? "h-[min(40vh,340px)] lg:h-[min(46vh,460px)]" : stacked ? "h-[64vh]" : "h-[min(46vh,420px)] lg:h-[min(62vh,640px)]"}`}>{canvas}</div>
                <div className="order-3">{controls}</div>
              </div>
            )}
            {!stacked && (
              <div
                role="separator"
                aria-orientation="vertical"
                aria-label={t({ en: "Resize canvas and formula panels", zh: "调整图形与公式面板宽度" })}
                aria-valuenow={Math.round(pct)}
                aria-valuemin={MIN}
                aria-valuemax={MAX}
                tabIndex={0}
                onPointerDown={(e) => e.currentTarget.setPointerCapture?.(e.pointerId)}
                onPointerMove={drag}
                onKeyDown={nudge}
                className="hidden w-2 shrink-0 cursor-col-resize touch-none border-l border-line hover:bg-surface2 lg:order-2 lg:block"
              />
            )}
            <div id="mode-panel" role="tabpanel" aria-labelledby={`mode-${mode}`} className={`order-2 min-w-0 px-4 py-4 lg:order-3 ${stacked ? "mx-auto w-full max-w-4xl" : `lg:sticky lg:w-[var(--right)] lg:shrink-0 lg:self-start lg:overflow-y-auto ${top}`}`}>
              {panel}
            </div>
          </div>
          {sectionNav}
          {sections.map((s) => (
            <section key={s.id} id={s.id} className="border-t border-line px-4 py-6 lg:px-6">
              <h2 className="mb-4 font-serif text-[21px] text-ink">{t(s.title)}</h2>
              {s.node}
            </section>
          ))}
        </main>
      </div>
    </div>
  );
}
