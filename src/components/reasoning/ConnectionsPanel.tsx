"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useLang, useT, type L } from "@/i18n";
import { getConcept } from "@/data/knowledge-graph";
import { edgeSentence, neighbours } from "@/data/knowledge-graph/status";
import { COUNTEREXAMPLES } from "@/data/reasoning/counterexamples";
import { ConceptPath } from "./ConceptPath";

/** Where the concept sits: routes to it, labelled relations, assumptions, and claims that fail. */
export function ConnectionsPanel({ concept, assumptions, counterexamples }: { concept: string; assumptions: L[]; counterexamples: string[] }) {
  const t = useT();
  const lang = useLang();
  const router = useRouter();
  const nb = neighbours(concept);
  const go = (id: string) => router.push(`/knowledge-map?focus=${id}`);
  const list = [...nb.incoming, ...nb.outgoing];
  return (
    <div className="space-y-6">
      <div>
        <h3 className="font-serif text-[18px] text-ink">{t(getConcept(concept)!.label)}</h3>
        <p className="mt-1 text-[13.5px] leading-relaxed text-ink-dim">{t(getConcept(concept)!.definition)}</p>
      </div>
      <ConceptPath concept={concept} onSelect={go} />
      <div>
        <h3 className="mb-1 text-[13px] text-muted">{t({ en: "Relations", zh: "关系" })}</h3>
        <ul className="space-y-1">
          {list.map((e) => (
            <li key={`${e.source}-${e.target}`}>
              <button type="button" onClick={() => go(e.node.id)} className="text-left text-[13.5px] text-ink hover:text-gold">{edgeSentence(e, lang)}</button>
            </li>
          ))}
        </ul>
      </div>
      <div>
        <h3 className="mb-1 text-[13px] text-muted">{t({ en: "What must be true for the formulas to apply", zh: "公式成立的条件" })}</h3>
        <ul className="list-disc space-y-1 pl-5 text-[13.5px] text-ink">{assumptions.map((a) => <li key={a.en}>{t(a)}</li>)}</ul>
      </div>
      <div>
        <h3 className="mb-1 text-[13px] text-muted">{t({ en: "Tempting claims that fail", zh: "看似正确却不成立的说法" })}</h3>
        <ul className="space-y-1">
          {COUNTEREXAMPLES.filter((c) => counterexamples.includes(c.id)).map((c) => (
            <li key={c.id}><Link href={`/counterexamples#${c.id}`} className="text-[13.5px] text-ink underline decoration-line-strong underline-offset-4 hover:text-gold">{t(c.claim)}</Link></li>
          ))}
        </ul>
      </div>
    </div>
  );
}
