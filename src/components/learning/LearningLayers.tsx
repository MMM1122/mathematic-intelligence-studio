"use client";
import { useQuery, changeQuery } from "@/components/studio/query";
import { lessonFor } from "@/data/cpsc340/practice";
import { Practice } from "./Practice";
import { useState } from "react";
import { useT, type L } from "@/i18n";
import { Tex } from "./Tex";
import type { LearningContent, QuestionKind } from "./types";

const LAYERS: { id: keyof LearningContent | "reconstruct" | "transfer"; code: string; name: L }[] = [
  { id: "intuition", code: "L1", name: { en: "Intuition", zh: "直觉" } },
  { id: "mechanism", code: "L2", name: { en: "Mechanism", zh: "机制" } },
  { id: "math", code: "L3", name: { en: "Mathematics", zh: "数学" } },
  { id: "code", code: "L4", name: { en: "Implementation", zh: "实现" } },
  { id: "experiment", code: "L5", name: { en: "Experiment", zh: "实验" } },
];

const extra: typeof LAYERS = [
  { id: "reconstruct", code: "L6", name: { en: "Reconstruction", zh: "独立重建" } },
  { id: "transfer", code: "L7", name: { en: "Transfer", zh: "迁移与反例" } },
];
const KIND_LABEL: Record<QuestionKind, L> = {
  "what-if": { en: "What happens if…?", zh: "如果……会怎样？" },
  predict: { en: "Predict before running", zh: "运行前先预测" },
  failure: { en: "Why does the algorithm fail?", zh: "算法为什么会失败？" },
  conditions: { en: "Under which conditions does the result change?", zh: "结果在什么条件下会改变？" },
  falsify: { en: "What evidence would contradict this explanation?", zh: "什么证据会推翻这个解释？" },
};

/** Render text with inline $…$ math segments. */
export function RichText({ text }: { text: string }) {
  const parts = text.split(/(\$[^$]+\$)/g);
  return (
    <>{parts.map((p, i) => (p.startsWith("$") && p.endsWith("$") && p.length > 2 ? <Tex key={i} math={p.slice(1, -1)} /> : <span key={i}>{p}</span>))}</>
  );
}

export function LearningLayers({
  content,
  target = "",
  focused = false,
  focus = () => {},
}: {
  content: LearningContent;
  target?: string;
  focused?: boolean;
  focus?: (v: boolean) => void;
}) {
  const t = useT(),
    query = useQuery();
  const layers = lessonFor(target) ? [...LAYERS, ...extra] : LAYERS;
  const layer = layers.find((l) => l.id === query.get("layer") || l.code === query.get("layer")?.toUpperCase())?.id ?? "intuition";
  const setLayer = (id: string) => {
    focus(false);
    changeQuery({ layer: id });
  };
  return (
    <div>
      <div
        role="tablist"
        aria-label={t({ en: "Learning layers", zh: "学习层" })}
        onKeyDown={(e) => {
          if (!["ArrowLeft", "ArrowRight"].includes(e.key)) return;
          const idx = (layers.findIndex((l) => l.id === layer) + (e.key === "ArrowLeft" ? -1 : 1) + layers.length) % layers.length;
          setLayer(layers[idx].id);
          (e.currentTarget.children[idx] as HTMLElement).focus();
        }}
        className="flex overflow-x-auto whitespace-nowrap gap-x-1 border-b border-line"
      >
        {layers.map((l) => (
          <button
            key={l.id}
            role="tab"
            aria-selected={layer === l.id}
            onClick={() => setLayer(l.id)}
            className={`-mb-px border-b-2 px-3 py-2 text-[12.5px] ${layer === l.id ? "border-gold text-ink" : "border-transparent text-ink-dim hover:text-ink"}`}
          >
            <span className="mr-1.5 font-mono text-[10.5px] text-muted">{l.code}</span>
            {t(l.name)}
          </button>
        ))}
      </div>
      <div role="tabpanel" className="overflow-x-auto max-w-4xl py-4 text-[14px] leading-relaxed text-ink-dim">
        {lessonFor(target) && (
          <div hidden={layer !== "reconstruct" && layer !== "transfer"}>
            <Practice
              key={target}
              target={target === "classification:logistic" ? "classification:trace" : target}
              transfer={layer === "transfer"}
              focused={focused && layer === "reconstruct"}
              focus={focus}
            />
          </div>
        )}
        {layer === "intuition" && (
          <p className="font-serif text-[19px] leading-snug text-ink">
            <RichText text={t(content.intuition)} />
          </p>
        )}
        {layer === "mechanism" && (
          <ol className="space-y-2">
            {content.mechanism.map((m, i) => (
              <li key={i} className="flex gap-3">
                <span className="font-mono text-[11px] text-gold">{String(i + 1).padStart(2, "0")}</span>
                <span>
                  <RichText text={t(m)} />
                </span>
              </li>
            ))}
          </ol>
        )}
        {layer === "math" && (
          <div className="space-y-4">
            {content.math.map((b, i) => (
              <div key={i} className="border-l border-line-strong pl-4">
                <h4 className="mb-1 font-serif text-[16px] text-ink">{t(b.title)}</h4>
                {b.tex && <Tex math={b.tex} display />}
                {b.text && (
                  <p>
                    <RichText text={t(b.text)} />
                  </p>
                )}
              </div>
            ))}
          </div>
        )}
        {layer === "code" && <CodeLayer content={content} />}
        <div hidden={layer !== "experiment"}>
          <ExperimentLayer content={content} kindLabel={KIND_LABEL} />
        </div>
      </div>
    </div>
  );
}

function CodeLayer({ content }: { content: LearningContent }) {
  const t = useT();
  const [copied, setCopied] = useState<number | null>(null);
  return (
    <div className="space-y-5">
      <p className="text-[12px] text-muted">
        {t({
          en: "Illustrative Python / NumPy. These snippets are not executed in the browser; the live experiment runs the TypeScript implementation in src/lib, which mirrors the same steps.",
          zh: "示意性的 Python / NumPy 代码，不在浏览器中运行；实时实验运行的是 src/lib 中逐步对应的 TypeScript 实现。",
        })}
      </p>
      {content.code.map((c, i) => (
        <div key={i}>
          <div className="mb-1 flex items-center justify-between">
            <h4 className="font-serif text-[16px] text-ink">{t(c.title)}</h4>
            <button
              className="font-mono text-[11px] text-ink-dim hover:text-gold"
              onClick={() => {
                void navigator.clipboard?.writeText(c.python).then(() => {
                  setCopied(i);
                  setTimeout(() => setCopied(null), 1500);
                });
              }}
            >
              {copied === i ? t({ en: "copied ✓", zh: "已复制 ✓" }) : t({ en: "copy code", zh: "复制代码" })}
            </button>
          </div>
          <pre className="overflow-x-auto border border-line bg-bg2 p-3 font-mono text-[12px] leading-relaxed text-ink">
            <code>{c.python}</code>
          </pre>
          {c.mapping && (
            <table className="mt-2 w-full text-left text-[12px]">
              <thead className="text-muted">
                <tr>
                  <th className="py-1 font-normal">{t({ en: "Mathematics", zh: "数学" })}</th>
                  <th className="py-1 font-normal">NumPy</th>
                  <th className="py-1 font-normal">{t({ en: "Geometry / meaning", zh: "几何意义" })}</th>
                </tr>
              </thead>
              <tbody>
                {c.mapping.map((m, j) => (
                  <tr key={j} className="border-t border-line">
                    <td className="py-1.5 pr-3">
                      <Tex math={m.math} />
                    </td>
                    <td className="py-1.5 pr-3 font-mono text-ink">{m.code}</td>
                    <td className="py-1.5">{m.geometry ? t(m.geometry) : ""}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      ))}
    </div>
  );
}

function ExperimentLayer({ content, kindLabel }: { content: LearningContent; kindLabel: Record<QuestionKind, L> }) {
  const t = useT();
  const [open, setOpen] = useState<Record<number, boolean>>({});
  const [notes, setNotes] = useState<Record<number, string>>({});
  return (
    <div className="space-y-4">
      {content.experiment.map((q, i) => (
        <div key={i} className="border-l border-line-strong pl-4">
          <div className="font-mono text-[10.5px] uppercase tracking-[0.12em] text-gold">{t(kindLabel[q.kind])}</div>
          <p className="mt-1 text-ink">
            <RichText text={t(q.prompt)} />
          </p>
          <textarea
            aria-label={t({ en: "Your prediction", zh: "你的预测" })}
            placeholder={t({ en: "Write your prediction first…", zh: "先写下你的预测……" })}
            className="mt-2 h-14 w-full resize-y border border-line bg-bg2 p-2 text-[13px] text-ink placeholder:text-muted"
            value={notes[i] ?? ""}
            onChange={(e) => setNotes((n) => ({ ...n, [i]: e.target.value }))}
          />
          <button
            className="mt-1 text-[12px] text-ink-dim underline decoration-line-strong underline-offset-4 hover:text-gold"
            onClick={() => setOpen((o) => ({ ...o, [i]: !o[i] }))}
          >
            {open[i] ? t({ en: "Hide explanation", zh: "隐藏解释" }) : t({ en: "Run it, then reveal an explanation", zh: "先运行实验，再查看解释" })}
          </button>
          {open[i] && (
            <p className="mt-2 text-[13.5px]">
              <RichText text={t(q.answer)} />
            </p>
          )}
        </div>
      ))}
    </div>
  );
}
