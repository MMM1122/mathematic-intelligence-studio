"use client";
import Link from "next/link";
import { useT, type L } from "@/i18n";
import { Btn, Note, Toggle } from "@/components/controls";
import { toRows, type Condition, type TaskKind } from "@/lib/reasoning/research-log";
import { downloadJSON, downloadText, toCSV } from "@/lib/storage/export";
import { useResearchMode } from "@/stores/research-mode";
import { CONDITION_LABEL } from "./ResearchBanner";

const DETAIL: Record<Condition, L> = {
  A: { en: "Text, fixed formulas and a worked calculation. No canvas and no linked highlighting.", zh: "文字、固定公式与一份演算；没有图形，也没有联动高亮。" },
  B: { en: "The interactive canvas with prose. No formulas and no calculations.", zh: "交互图形与文字说明；没有公式和演算。" },
  C: { en: "Canvas, formulas and calculations, highlighted together. No derivations.", zh: "图形、公式与演算联动高亮；没有推导。" },
  D: { en: "Everything in C, plus derivations, prediction and all six modes. This is the normal workspace.", zh: "在 C 的基础上加入推导、预测与全部六种模式，即正常工作区。" },
};
const TASKS: Record<TaskKind, L> = {
  conceptual: { en: "Conceptual understanding", zh: "概念理解" },
  numerical: { en: "Numerical computation", zh: "数值计算" },
  reconstruction: { en: "Formula reconstruction", zh: "公式重建" },
  "near-transfer": { en: "Near transfer", zh: "近迁移" },
  "far-transfer": { en: "Far transfer", zh: "远迁移" },
  "error-identification": { en: "Error identification", zh: "错误识别" },
};

export function ResearchSettings() {
  const t = useT();
  const r = useResearchMode();
  const stamp = new Date().toISOString().slice(0, 10);
  return (
    <main className="mx-auto w-full max-w-3xl px-4 pb-16 pt-10">
      <h1 className="font-serif text-[36px] leading-tight text-ink">{t({ en: "Representations of Mathematics", zh: "数学的表示方式" })}</h1>
      <p className="mt-3 text-[15px] leading-relaxed text-ink-dim">{t({ en: "Research Mode shows the same mathematics in four different presentations, so that one can later ask how representation affects learning. It is off by default and changes nothing until you turn it on.", zh: "研究模式以四种方式呈现相同的数学内容，便于日后研究表示方式如何影响学习。默认关闭，开启前不会改变任何内容。" })}</p>

      <section className="mt-8 border-t border-line pt-5">
        <Toggle label={t({ en: "Turn on Research Mode in Dot Product and Projection", zh: "在点积与投影课程中开启研究模式" })} checked={r.enabled} onChange={r.setEnabled} />
      </section>

      {r.enabled && (
        <>
          <fieldset className="mt-8 border-t border-line pt-5">
            <legend className="sr-only">{t({ en: "Presentation condition", zh: "呈现条件" })}</legend>
            <h2 className="mb-3 font-serif text-[21px] text-ink">{t({ en: "Presentation condition", zh: "呈现条件" })}</h2>
            <div className="space-y-1">
              {(["A", "B", "C", "D"] as Condition[]).map((c) => (
                <label key={c} className={`flex cursor-pointer items-start gap-3 border px-3 py-2 text-[14px] ${r.condition === c ? "border-gold" : "border-line"}`}>
                  <input type="radio" name="condition" className="mt-1 accent-[var(--gold)]" checked={r.condition === c} onChange={() => r.setCondition(c)} />
                  <span><span className="text-ink">{c}. {t(CONDITION_LABEL[c])}</span><span className="block text-[13px] text-ink-dim">{t(DETAIL[c])}</span></span>
                </label>
              ))}
            </div>
            <p className="mt-4 text-[14px] text-ink-dim">
              {t({ en: "Open a lesson, read it, then go to its Challenge tab for the tasks: ", zh: "打开课程阅读，然后到“挑战”标签完成任务：" })}
              <Link className="text-gold underline decoration-line-strong underline-offset-4" href="/foundations/dot-product">{t({ en: "Dot Product", zh: "点积" })}</Link>{" · "}
              <Link className="text-gold underline decoration-line-strong underline-offset-4" href="/foundations/vectors-projection">{t({ en: "Projection", zh: "投影" })}</Link>
            </p>
            <p className="mt-2 text-[13px] text-ink-dim">{t({ en: "Task types: ", zh: "任务类型：" })}{Object.values(TASKS).map((x) => t(x)).join(" · ")}</p>
          </fieldset>

          <section className="mt-8 border-t border-line pt-5">
            <h2 className="mb-3 font-serif text-[21px] text-ink">{t({ en: "Local log", zh: "本地记录" })}</h2>
            <Toggle label={t({ en: "Record my task responses in this browser", zh: "在本浏览器中记录我的任务作答" })} checked={r.logging} onChange={r.setLogging} />
            <p className="mt-3 text-[13.5px] leading-relaxed text-ink-dim">{t({ en: "A record holds: a random session identifier, the condition, the task, whether the answer was right, the response time, hints used, derivation steps viewed and interactions with the representations. It holds no name, no free text and no device details. Nothing is sent anywhere; the file leaves this browser only if you export it.", zh: "每条记录包含：随机会话标识、呈现条件、任务、是否正确、作答时间、提示次数、查看的推导步数以及与各表示的交互次数。不包含姓名、自由文本或设备信息。不会发送到任何地方；只有你主动导出时，文件才会离开此浏览器。" })}</p>
            <p className="mt-3 text-[14px] text-ink" data-testid="record-count">{t({ en: `${r.records.length} task records`, zh: `${r.records.length} 条任务记录` })}</p>
            <div className="mt-2 flex flex-wrap gap-2">
              <Btn variant="outline" disabled={!r.records.length} onClick={() => downloadText(toCSV(toRows(r.records)), `representation-study-${stamp}.csv`, "text/csv")}>{t({ en: "Export CSV", zh: "导出 CSV" })}</Btn>
              <Btn variant="outline" disabled={!r.records.length} onClick={() => downloadJSON({ schema: "math-in-motion/representation-study", version: 1, note: "Learning analytics from an unvalidated instrument. Not a scientific measurement.", records: toRows(r.records) }, `representation-study-${stamp}.json`)}>{t({ en: "Export JSON", zh: "导出 JSON" })}</Btn>
              <Btn disabled={!r.records.length && !r.sessionId} onClick={r.clear}>{t({ en: "Delete all records", zh: "删除全部记录" })}</Btn>
            </div>
          </section>
        </>
      )}

      <section className="mt-8 space-y-3 border-t border-line pt-5">
        <h2 className="font-serif text-[21px] text-ink">{t({ en: "What this is not", zh: "这不是什么" })}</h2>
        <Note>{t({ en: "These are learning analytics, not validated scientific measurements. The tasks have not been tested for reliability or validity, and some answers are self-rated.", zh: "这些是学习分析数据，不是经过验证的科学测量。任务未经信度与效度检验，部分答案为自评。" })}</Note>
        <Note>{t({ en: "No condition is claimed to teach better than another. That is an open question here.", zh: "我们不声称任何一种条件教学效果更好；在这里这是一个未解问题。" })}</Note>
        <Note tone="warn">{t({ en: "Do not recruit participants or study other people with this page without research ethics approval and a proper consent procedure.", zh: "未经研究伦理审批并履行知情同意程序，请勿使用本页招募参与者或对他人开展研究。" })}</Note>
      </section>
    </main>
  );
}
