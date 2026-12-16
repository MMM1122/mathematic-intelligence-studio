"use client";
import Link from "next/link";
import { useState } from "react";
import { useT } from "@/i18n";
import { CPSC340_PATH, type PathConcept } from "@/data/learning-path";
import { getConcept } from "@/data/knowledge-graph";
import { getExperiment, experimentHref } from "@/data/experiment-registry";
import { useProgress, type ConceptStatus } from "@/stores/progress";

export function LearningPath() {
  const t = useT();
  const progress = useProgress((s) => s.concepts);
  const all = CPSC340_PATH.flatMap((s) => s.concepts);
  const done = all.filter((c) => progress[c.id] === "understood").length;
  return (
    <main className="mx-auto w-full max-w-5xl px-4 pb-16 pt-10">
      <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-gold">{t({ en: "Machine Learning Lab", zh: "机器学习实验室" })}</p>
      <h1 className="mt-1 font-serif text-[40px] leading-tight text-ink">CPSC 340 {t({ en: "Learning Path", zh: "学习路径" })}</h1>
      <p className="mt-3 max-w-3xl text-[15px] leading-relaxed text-ink-dim">
        {t({
          en: "A route through the mathematics behind an introductory machine learning course, built around derivation rather than memorisation. Organised using publicly available UBC CPSC 340 materials (Mark Schmidt's lecture notes and a public course website); it does not represent any particular semester's official syllabus.",
          zh: "一条贯穿入门机器学习课程背后数学的路线，强调推导而非记忆。参考公开的 UBC CPSC 340 资料（Mark Schmidt 的讲义与公开课程网站）组织；不代表任何学期的官方大纲。",
        })}
      </p>
      <div className="mt-6 flex items-center gap-4">
        <div className="h-1 flex-1 bg-line" aria-hidden>
          <div className="h-1 bg-gold" style={{ width: `${(100 * done) / all.length}%` }} />
        </div>
        <span className="font-mono text-[12px] text-ink-dim">
          {done}/{all.length} {t({ en: "understood", zh: "已理解" })}
        </span>
      </div>
      <div className="mt-10 space-y-12">
        {CPSC340_PATH.map((stage) => (
          <section key={stage.id}>
            <h2 className="font-serif text-[26px] text-ink">{t(stage.title)}</h2>
            <p className="mt-1 text-[14px] text-ink-dim">{t(stage.goal)}</p>
            <ul className="mt-4 divide-y divide-line border-y border-line">
              {stage.concepts.map((c) => (
                <ConceptRow key={c.id} c={c} status={progress[c.id]} />
              ))}
            </ul>
          </section>
        ))}
      </div>
      <p className="mt-12 text-[12px] text-muted">
        {t({ en: "References: ", zh: "参考资料：" })}
        <a className="underline" href="https://www.cs.ubc.ca/~schmidtm/Courses/LecturesOnML/" target="_blank" rel="noreferrer">
          Lectures on ML (Schmidt)
        </a>
        {" · "}
        <a className="underline" href="https://ubc-cs.github.io/cpsc340/" target="_blank" rel="noreferrer">
          ubc-cs.github.io/cpsc340
        </a>
      </p>
    </main>
  );
}

function ConceptRow({ c, status }: { c: PathConcept; status?: ConceptStatus }) {
  const t = useT();
  const [open, setOpen] = useState(false);
  const [reveal, setReveal] = useState(false);
  const setStatus = useProgress((s) => s.setStatus);
  const concept = getConcept(c.id);
  const ex = c.experiment ? getExperiment(c.experiment) : undefined;
  const rows: [string, string][] = [
    [t({ en: "Why it exists", zh: "为何存在" }), t(c.why)],
    [t({ en: "Problem it solves", zh: "解决的问题" }), t(c.problem)],
    [t({ en: "Visual mental model", zh: "视觉心智模型" }), t(c.mentalModel)],
    [t({ en: "Step-by-step reasoning", zh: "逐步推理" }), t(c.reasoning)],
    [t({ en: "Common misconceptions", zh: "常见误区" }), t(c.misconceptions)],
    [t({ en: "Failure conditions", zh: "失败条件" }), t(c.failure)],
  ];
  return (
    <li>
      <button className="flex w-full items-center gap-3 py-3 text-left" onClick={() => setOpen((o) => !o)} aria-expanded={open}>
        <span aria-hidden className={`h-2 w-2 shrink-0 rounded-full ${status === "understood" ? "bg-ok" : status === "review" ? "bg-danger" : "border border-line-strong"}`} />
        <span className="flex-1 font-serif text-[18px] text-ink">{concept ? t(concept.label) : c.id}</span>
        {status && <span className="font-mono text-[10.5px] uppercase text-muted">{status === "understood" ? t({ en: "understood", zh: "已理解" }) : t({ en: "needs review", zh: "需复习" })}</span>}
        {ex && <span className={`font-mono text-[10.5px] uppercase ${ex.status === "available" ? "text-ok" : "text-muted"}`}>{ex.status === "available" ? t({ en: "live experiment", zh: "实时实验" }) : ""}</span>}
        <span className="text-muted">{open ? "−" : "+"}</span>
      </button>
      {open && (
        <div className="grid gap-4 pb-5 pl-5 md:grid-cols-[1fr_280px]">
          <dl className="space-y-2 text-[13.5px]">
            {rows.map(([k, v]) => (
              <div key={k} className="grid grid-cols-[150px_1fr] gap-3">
                <dt className="text-muted">{k}</dt>
                <dd className="text-ink-dim">{v}</dd>
              </div>
            ))}
            <div className="grid grid-cols-[150px_1fr] gap-3">
              <dt className="text-muted">{t({ en: "Prior knowledge", zh: "先修知识" })}</dt>
              <dd className="text-ink-dim">
                {c.prior.length === 0
                  ? t({ en: "none", zh: "无" })
                  : c.prior.map((p, i) => (
                      <span key={p}>
                        {i > 0 && ", "}
                        <Link className="underline decoration-line-strong underline-offset-4 hover:text-gold" href={`/knowledge-map?focus=${p}`}>
                          {getConcept(p) ? t(getConcept(p)!.label) : p}
                        </Link>
                      </span>
                    ))}
              </dd>
            </div>
            <div className="grid grid-cols-[150px_1fr] gap-3">
              <dt className="text-muted">{t({ en: "Implementation", zh: "算法实现" })}</dt>
              <dd className="font-mono text-[12.5px] text-ink">{c.implementation}</dd>
            </div>
          </dl>
          <div className="space-y-3 border-l border-line pl-4">
            <div>
              <div className="font-mono text-[10.5px] uppercase tracking-[0.12em] text-gold">{t({ en: "Transfer question", zh: "迁移问题" })}</div>
              <p className="mt-1 text-[13.5px] text-ink">{t(c.transfer.q)}</p>
              <button className="mt-1 text-[12px] text-ink-dim underline underline-offset-4" onClick={() => setReveal((r) => !r)}>
                {reveal ? t({ en: "hide", zh: "隐藏" }) : t({ en: "try first, then reveal", zh: "先尝试，再查看" })}
              </button>
              {reveal && <p className="mt-1 text-[13px] text-ink-dim">{t(c.transfer.a)}</p>}
            </div>
            {ex && ex.status === "available" && (
              <Link href={experimentHref(ex)} className="block border border-line-strong px-3 py-2 text-[13px] text-ink hover:border-gold hover:text-gold">
                {t({ en: "Open experiment", zh: "打开实验" })}: {t(ex.title)} →
              </Link>
            )}
            <div className="flex gap-2">
              <button onClick={() => setStatus(c.id, status === "understood" ? "none" : "understood")} className={`flex-1 border px-2 py-1 text-[12px] ${status === "understood" ? "border-ok text-ok" : "border-line text-ink-dim hover:text-ink"}`}>
                ✓ {t({ en: "Understood", zh: "已理解" })}
              </button>
              <button onClick={() => setStatus(c.id, status === "review" ? "none" : "review")} className={`flex-1 border px-2 py-1 text-[12px] ${status === "review" ? "border-danger text-danger" : "border-line text-ink-dim hover:text-ink"}`}>
                ↻ {t({ en: "Needs review", zh: "需复习" })}
              </button>
            </div>
          </div>
        </div>
      )}
    </li>
  );
}
