"use client";
import { useState } from "react";
import Link from "next/link";
import { useT, type L } from "@/i18n";
import { Btn, Segmented } from "@/components/controls";
import { Tex } from "@/components/learning/Tex";
import { RichText } from "@/components/learning/LearningLayers";
import { downloadText } from "@/lib/storage/export";
import { entriesToMarkdown, type NoteKind } from "@/lib/reasoning/notes-markdown";
import { useScratchpad } from "@/stores/scratchpad";

const KIND: Record<NoteKind, L> = {
  note: { en: "Note", zh: "笔记" },
  derivation: { en: "Derivation", zh: "推导" },
  question: { en: "Question", zh: "问题" },
  configuration: { en: "Configuration", zh: "参数配置" },
  counterexample: { en: "Counterexample", zh: "反例" },
};

/** Text with $inline$ and $$display$$ LaTeX. */
function NoteBody({ text }: { text: string }) {
  return (
    <div className="space-y-1 break-words text-[13.5px] leading-relaxed text-ink">
      {text.split(/(\$\$[\s\S]+?\$\$)/g).map((p, i) =>
        p.startsWith("$$") && p.endsWith("$$") && p.length > 4 ? <div key={i} className="overflow-x-auto"><Tex display math={p.slice(2, -2)} /></div> : p.trim() ? <div key={i} className="whitespace-pre-wrap"><RichText text={p} /></div> : null,
      )}
    </div>
  );
}

export function MathScratchpad({ workspace, title, getState, onRestore }: { workspace: string; title: string; getState?: () => Record<string, unknown>; onRestore?: (s: Record<string, unknown>) => void }) {
  const t = useT();
  const { entries, add, remove } = useScratchpad();
  const [kind, setKind] = useState<"note" | "derivation" | "question">("note");
  const [body, setBody] = useState("");
  const mine = entries.filter((e) => e.workspace === workspace);
  return (
    <div className="grid gap-6 md:grid-cols-2">
      <div>
        <Segmented ariaLabel={t({ en: "Entry type", zh: "条目类型" })} value={kind} onChange={setKind} options={(["note", "derivation", "question"] as const).map((k) => ({ value: k, label: t(KIND[k]) }))} />
        <textarea aria-label={t({ en: "Scratchpad entry", zh: "草稿内容" })} value={body} onChange={(e) => setBody(e.target.value)} placeholder={t({ en: "Plain text, with $\\mathbf a\\cdot\\mathbf b$ or $$…$$ for LaTeX", zh: "纯文本；用 $\\mathbf a\\cdot\\mathbf b$ 或 $$…$$ 书写 LaTeX" })} className="mt-2 h-28 w-full resize-y border border-line-strong bg-bg2 p-2 font-mono text-[13px] text-ink placeholder:text-muted" />
        {body.includes("$") && <div className="mt-2 border border-line px-3 py-2"><NoteBody text={body} /></div>}
        <div className="mt-2 flex flex-wrap gap-2">
          <Btn variant="outline" disabled={!body.trim()} onClick={() => { add({ workspace, workspaceTitle: title, kind, body: body.trim() }); setBody(""); }}>{t({ en: "Keep", zh: "保存条目" })}</Btn>
          {getState && <Btn variant="outline" onClick={() => add({ workspace, workspaceTitle: title, kind: "configuration", body: "", state: getState() })}>{t({ en: "Save current parameters", zh: "保存当前参数" })}</Btn>}
          {entries.length > 0 && <Btn onClick={() => downloadText(entriesToMarkdown(entries, new Date().toISOString()), "math-in-motion-notes.md", "text/markdown")}>{t({ en: "Export all as Markdown", zh: "全部导出为 Markdown" })}</Btn>}
        </div>
        <p className="mt-2 text-[12px] text-muted">{t({ en: "Kept only in this browser. Clearing site data deletes it, so export what matters.", zh: "仅保存在此浏览器中。清除网站数据会删除它们，重要内容请导出。" })}</p>
      </div>
      <ul className="space-y-3">
        {mine.length === 0 && <li className="text-[13px] text-muted">{t({ en: "Nothing here yet. Write down a question the canvas raised.", zh: "还没有内容。写下图形引发的一个问题吧。" })}</li>}
        {mine.map((e) => (
          <li key={e.id} className="border-l-2 border-line-strong pl-3">
            <div className="flex items-baseline justify-between gap-2 text-[11.5px] text-muted">
              <span>{t(KIND[e.kind])} · {new Date(e.createdAt).toLocaleString()}</span>
              <span className="flex gap-3">
                {e.kind === "configuration" && e.state && onRestore && <button type="button" className="text-gold hover:text-ink" onClick={() => onRestore(e.state!)}>{t({ en: "restore", zh: "恢复" })}</button>}
                <button type="button" className="hover:text-ink" onClick={() => remove(e.id)} aria-label={t({ en: "Delete entry", zh: "删除条目" })}>{t({ en: "delete", zh: "删除" })}</button>
              </span>
            </div>
            {e.title && (e.kind === "counterexample" ? <Link href="/counterexamples" className="text-[13.5px] text-ink hover:text-gold">{e.title}</Link> : <div className="text-[13.5px] text-ink">{e.title}</div>)}
            {e.body && <NoteBody text={e.body} />}
            {e.state && <code className="block break-words font-mono text-[12px] text-ink-dim">{JSON.stringify(e.state)}</code>}
          </li>
        ))}
      </ul>
    </div>
  );
}
