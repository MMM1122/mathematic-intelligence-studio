"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useT } from "@/i18n";
import { useLibrary } from "@/stores/library";
import { useProgress } from "@/stores/progress";
import { EXPERIMENTS, experimentHref, getExperiment } from "@/data/experiment-registry";
import { getConcept } from "@/data/knowledge-graph";
import { parseLibrary, serialize, type LibraryItem, type LibraryKind } from "@/lib/storage/library";
import { downloadText } from "@/lib/storage/export";
import { Btn, Note } from "@/components/controls";

const KIND_LABEL: Record<LibraryKind, { en: string; zh: string }> = {
  experiment: { en: "Experiment", zh: "实验" },
  artwork: { en: "Artwork", zh: "作品" },
  equation: { en: "Equation", zh: "方程" },
  note: { en: "Note", zh: "笔记" },
  hypothesis: { en: "Hypothesis", zh: "假设" },
  result: { en: "Result", zh: "结果" },
  concept: { en: "Concept", zh: "概念" },
  composition: { en: "Composition", zh: "作曲" },
};

function hrefFor(item: LibraryItem): string | null {
  if (!item.experimentId) return null;
  if (item.experimentId === "equation-studio") return `/equations?load=${item.id}`;
  if (item.experimentId === "composer") return `/composer?load=${item.id}`;
  const e = getExperiment(item.experimentId);
  return e && e.status === "available" ? `${experimentHref(e)}?load=${item.id}` : null;
}

export function LibraryClient() {
  const t = useT();
  const { items, add, update, remove, importItems } = useLibrary();
  const progress = useProgress((s) => s.concepts);
  const [hydrated, setHydrated] = useState(false);
  const [filter, setFilter] = useState<LibraryKind | "all">("all");
  const [msg, setMsg] = useState<string | null>(null);
  const [editing, setEditing] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => setHydrated(true), []);

  const shown = items.filter((i) => filter === "all" || i.kind === filter);
  const savedExperiments = items.filter((i) => i.params && i.kind !== "note");

  const newNote = (kind: "note" | "hypothesis") => {
    const it = add({ kind, title: kind === "note" ? t({ en: "Untitled note", zh: "未命名笔记" }) : t({ en: "New hypothesis", zh: "新假设" }), body: "" });
    setEditing(it.id);
  };

  const onImport = async (f: File) => {
    try {
      const file = parseLibrary(await f.text());
      importItems(file.items);
      setMsg(t({ en: `Imported ${file.items.length} items.`, zh: `已导入 ${file.items.length} 项。` }));
    } catch (e) {
      setMsg((e as Error).message);
    }
  };

  if (!hydrated) return <main className="p-10 text-muted">…</main>;

  return (
    <main className="mx-auto w-full max-w-6xl px-4 pb-16 pt-10">
      <h1 className="font-serif text-[40px] text-ink">{t({ en: "Personal Library", zh: "个人库" })}</h1>
      <p className="mt-2 max-w-2xl text-[15px] text-ink-dim">
        {t({
          en: "Saved experiments, equations, artworks, notes, hypotheses and results. Everything is stored locally in this browser (localStorage, versioned schema). Export a JSON file to back up or move to another device.",
          zh: "保存的实验、方程、作品、笔记、假设与结果。所有内容都存储在本浏览器中（localStorage，带版本的模式）。导出 JSON 文件即可备份或迁移到其他设备。",
        })}
      </p>
      <div className="mt-6 flex flex-wrap items-center gap-2">
        <Btn variant="solid" onClick={() => newNote("note")}>
          + {t({ en: "Note", zh: "笔记" })}
        </Btn>
        <Btn variant="outline" onClick={() => newNote("hypothesis")}>
          + {t({ en: "Hypothesis", zh: "假设" })}
        </Btn>
        <span className="mx-2 h-4 w-px bg-line" />
        <Btn variant="outline" onClick={() => downloadText(serialize(items), "math-in-motion-library.json")}>
          {t({ en: "Export JSON", zh: "导出 JSON" })}
        </Btn>
        <Btn variant="outline" onClick={() => fileRef.current?.click()}>
          {t({ en: "Import JSON", zh: "导入 JSON" })}
        </Btn>
        <input ref={fileRef} type="file" accept="application/json,.json" className="hidden" onChange={(e) => e.target.files?.[0] && onImport(e.target.files[0])} />
        <select value={filter} onChange={(e) => setFilter(e.target.value as LibraryKind | "all")} className="ml-auto border border-line bg-bg2 px-2 py-1 text-[13px] text-ink" aria-label="Filter by kind">
          <option value="all">{t({ en: "All kinds", zh: "全部类型" })}</option>
          {Object.entries(KIND_LABEL).map(([k, v]) => (
            <option key={k} value={k}>
              {t(v)}
            </option>
          ))}
        </select>
      </div>
      {msg && (
        <div className="mt-3">
          <Note>{msg}</Note>
        </div>
      )}
      <div className="mt-8 grid gap-10 lg:grid-cols-[1fr_280px]">
        <ul className="divide-y divide-line border-y border-line">
          {shown.length === 0 && <li className="py-8 text-center text-[14px] text-muted">{t({ en: "Nothing saved yet. Use “Save” in any experiment, or write a note.", zh: "尚未保存任何内容。在任意实验中点击“保存”，或写一条笔记。" })}</li>}
          {shown.map((it) => {
            const href = hrefFor(it);
            const linked = it.experimentId ? getExperiment(it.experimentId) : undefined;
            const linkedItem = it.data && typeof it.data === "object" && "linkedItemId" in (it.data as Record<string, unknown>) ? items.find((x) => x.id === (it.data as { linkedItemId: string }).linkedItemId) : undefined;
            return (
              <li key={it.id} className="py-4">
                <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                  <span className="font-mono text-[10.5px] uppercase tracking-wider text-gold">{t(KIND_LABEL[it.kind])}</span>
                  {editing === it.id ? (
                    <input autoFocus value={it.title} onChange={(e) => update(it.id, { title: e.target.value })} className="min-w-0 flex-1 border-b border-line-strong bg-transparent font-serif text-[18px] text-ink" aria-label="Title" />
                  ) : (
                    <span className="font-serif text-[18px] text-ink">{it.title}</span>
                  )}
                  <span className="ml-auto font-mono text-[11px] text-muted">{new Date(it.updatedAt).toLocaleString()}</span>
                </div>
                {linked && <p className="mt-1 text-[12.5px] text-ink-dim">{t(linked.title)}</p>}
                {(it.kind === "note" || it.kind === "hypothesis") &&
                  (editing === it.id ? (
                    <div className="mt-2 space-y-2">
                      <textarea value={it.body ?? ""} onChange={(e) => update(it.id, { body: e.target.value })} className="h-28 w-full border border-line bg-bg2 p-2 text-[13.5px] text-ink" aria-label="Body" />
                      <label className="flex items-center gap-2 text-[12.5px] text-ink-dim">
                        {t({ en: "Link to saved experiment (exact parameters):", zh: "关联已保存实验（精确参数）：" })}
                        <select
                          value={(it.data as { linkedItemId?: string } | undefined)?.linkedItemId ?? ""}
                          onChange={(e) => {
                            const target = items.find((x) => x.id === e.target.value);
                            update(it.id, { data: { linkedItemId: e.target.value || undefined }, experimentId: target?.experimentId });
                          }}
                          className="min-w-0 flex-1 border border-line bg-bg2 px-2 py-1 text-ink"
                        >
                          <option value="">—</option>
                          {savedExperiments.map((s) => (
                            <option key={s.id} value={s.id}>
                              {s.title}
                            </option>
                          ))}
                        </select>
                      </label>
                    </div>
                  ) : (
                    it.body && <p className="mt-2 whitespace-pre-wrap text-[13.5px] text-ink-dim">{it.body}</p>
                  ))}
                {it.params && (
                  <details className="mt-2">
                    <summary className="cursor-pointer text-[12px] text-muted">{t({ en: "parameters", zh: "参数" })}</summary>
                    <pre className="mt-1 max-h-48 overflow-auto bg-bg2 p-2 font-mono text-[11px] text-ink-dim">{JSON.stringify(it.params, null, 1).slice(0, 4000)}</pre>
                  </details>
                )}
                <div className="mt-2 flex flex-wrap gap-3 text-[12.5px]">
                  {linkedItem && hrefFor(linkedItem) && (
                    <Link className="text-gold hover:underline" href={hrefFor(linkedItem)!}>
                      {t({ en: "Open linked experiment →", zh: "打开关联实验 →" })}
                    </Link>
                  )}
                  {href && it.kind !== "note" && it.kind !== "hypothesis" && (
                    <Link className="text-gold hover:underline" href={href}>
                      {t({ en: "Open with these parameters →", zh: "用这些参数打开 →" })}
                    </Link>
                  )}
                  {(it.kind === "note" || it.kind === "hypothesis" || it.kind === "experiment" || it.kind === "equation") && (
                    <button className="text-ink-dim hover:text-ink" onClick={() => setEditing(editing === it.id ? null : it.id)}>
                      {editing === it.id ? t({ en: "Done", zh: "完成" }) : t({ en: "Edit", zh: "编辑" })}
                    </button>
                  )}
                  <button className="text-ink-dim hover:text-danger" onClick={() => remove(it.id)}>
                    {t({ en: "Delete", zh: "删除" })}
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
        <aside>
          <h2 className="mb-2 font-mono text-[10.5px] uppercase tracking-[0.14em] text-muted">{t({ en: "Concept progress", zh: "概念进度" })}</h2>
          <ul className="space-y-1 text-[13px]">
            {Object.entries(progress).length === 0 && <li className="text-muted">{t({ en: "Mark concepts in the knowledge map or learning path.", zh: "在知识图谱或学习路径中标记概念。" })}</li>}
            {Object.entries(progress).map(([id, st]) => (
              <li key={id} className="flex justify-between">
                <Link href={`/knowledge-map?focus=${id}`} className="text-ink-dim hover:text-ink">
                  {getConcept(id) ? t(getConcept(id)!.label) : id}
                </Link>
                <span className={st === "understood" ? "text-ok" : "text-danger"}>{st === "understood" ? "✓" : "↻"}</span>
              </li>
            ))}
          </ul>
          <h2 className="mb-2 mt-8 font-mono text-[10.5px] uppercase tracking-[0.14em] text-muted">{t({ en: "Experiments", zh: "实验" })}</h2>
          <ul className="space-y-1 text-[13px]">
            {EXPERIMENTS.filter((e) => e.status === "available").map((e) => (
              <li key={e.id}>
                <Link href={experimentHref(e)} className="text-ink-dim hover:text-ink">
                  {t(e.title)}
                </Link>
              </li>
            ))}
          </ul>
        </aside>
      </div>
    </main>
  );
}
