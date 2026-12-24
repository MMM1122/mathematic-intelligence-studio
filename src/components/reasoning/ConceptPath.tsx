"use client";
import { useMemo, useState } from "react";
import { useLang, useT } from "@/i18n";
import { Btn } from "@/components/controls";
import { RELATION_LABELS, getConcept } from "@/data/knowledge-graph";
import { edgeSentence } from "@/data/knowledge-graph/status";
import { allPrerequisites, routesTo } from "@/lib/reasoning/concept-paths";

/** "How did we get here?": one conceptual route at a time, never presented as the only one. */
export function ConceptPath({ concept, onSelect }: { concept: string; onSelect: (id: string) => void }) {
  const t = useT();
  const lang = useLang();
  const [open, setOpen] = useState(false);
  const [k, setK] = useState(0);
  const { routes, capped } = useMemo(() => (open ? routesTo(concept) : { routes: [], capped: false }), [concept, open]);
  const pre = useMemo(() => (open ? allPrerequisites(concept) : []), [concept, open]);
  const r = routes[Math.min(k, routes.length - 1)];
  return (
    <div data-testid="concept-path">
      <Btn variant="outline" active={open} onClick={() => setOpen(!open)}>{t({ en: "How did we get here?", zh: "我们是怎么走到这里的？" })}</Btn>
      {open && r && (
        <div className="mt-3">
          {r.ids.length === 1 ? (
            <p className="text-[13px] text-ink-dim">{t({ en: "This is a starting point: nothing in this map comes before it.", zh: "这是一个起点：图谱中没有更早的概念。" })}</p>
          ) : (
            <ol>
              {r.ids.map((id, i) => (
                <li key={id}>
                  {i > 0 && (
                    <div className="ml-2 border-l border-line-strong py-1 pl-3 text-[11.5px] text-muted" title={edgeSentence(r.edges[i - 1], lang)}>
                      {t(RELATION_LABELS[r.edges[i - 1].type])}
                    </div>
                  )}
                  <button type="button" onClick={() => onSelect(id)} aria-current={id === concept ? "step" : undefined} className={`text-left text-[14px] ${id === concept ? "text-gold" : "text-ink hover:text-gold"}`}>
                    {t(getConcept(id)!.label)}
                  </button>
                </li>
              ))}
            </ol>
          )}
          {routes.length > 1 && (
            <div className="mt-3 text-[12px] text-ink-dim">
              <p>{t({ en: `Route ${k + 1} of ${routes.length}${capped ? "+" : ""}. This is one way to reach the idea, not the only one. Shorter routes come first.`, zh: `第 ${k + 1} 条路径，共 ${routes.length}${capped ? "+" : ""} 条。这只是其中一种途径，并非唯一途径；较短的排在前面。` })}</p>
              <div className="mt-1 flex gap-1">
                <Btn disabled={k === 0} onClick={() => setK(k - 1)}>← {t({ en: "Previous route", zh: "上一条" })}</Btn>
                <Btn disabled={k >= routes.length - 1} onClick={() => setK(k + 1)}>{t({ en: "Another route", zh: "另一条" })} →</Btn>
              </div>
            </div>
          )}
          {pre.length > 1 && <p className="mt-2 text-[12px] leading-relaxed text-muted">{t({ en: "All strict prerequisites together: ", zh: "全部严格先修概念：" })}{pre.map((id) => t(getConcept(id)!.label)).join(", ")}.</p>}
        </div>
      )}
    </div>
  );
}
