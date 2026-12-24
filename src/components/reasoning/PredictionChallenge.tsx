"use client";
import { useEffect, useRef, useState } from "react";
import { useT } from "@/i18n";
import { Btn, Note } from "@/components/controls";
import { RichText } from "@/components/learning/LearningLayers";
import { Tex } from "@/components/learning/Tex";
import { judge, type Challenge, type Verdict } from "@/lib/reasoning/challenge";
import type { V2 } from "@/lib/linear-algebra/maps2d";
import type { PairAnalysis, VectorPair } from "@/lib/reasoning/vector-pair";
import { vecTex } from "@/lib/reasoning/format";
import { useResearchMode } from "@/stores/research-mode";
import { NumberField } from "./NumberField";

export interface ChallengeApi {
  index: number;
  challenge: Challenge;
  revealed: boolean;
  verdict: Verdict | null;
  choice: string | null;
  number: string;
  guess: V2;
  text: string;
  hinted: boolean;
  open: (i: number) => void;
  setChoice: (c: string) => void;
  setNumber: (s: string) => void;
  setGuess: (v: V2) => void;
  setText: (s: string) => void;
  hint: () => void;
  submit: () => void;
  selfRate: (ok: boolean) => void;
  rated: boolean;
  /** The state the answer was judged against, so later dragging cannot change the verdict. */
  judgedAt: PairAnalysis | null;
}

/** State of the current challenge. The module owns it so the canvas can hide results and show the drawn guess. */
export function useChallenges(module: string, list: Challenge[], q: PairAnalysis, setPair: (p: VectorPair) => void): ChallengeApi {
  const [index, setIndex] = useState(0);
  const [choice, setChoice] = useState<string | null>(null);
  const [number, setNumber] = useState("");
  const [guess, setGuess] = useState<V2>([1, 1]);
  const [text, setText] = useState("");
  const [hinted, setHinted] = useState(false);
  const [verdict, setVerdict] = useState<Verdict | null>(null);
  const [rated, setRated] = useState(false);
  const [judgedAt, setJudgedAt] = useState<PairAnalysis | null>(null);
  const started = useRef(0);
  const record = useResearchMode((s) => s.record);
  const challenge = list[index];
  useEffect(() => {
    started.current = performance.now();
  }, [index]);
  const log = (correct: boolean | null, selfRated: boolean) =>
    record({ module, taskId: challenge.id, taskKind: challenge.task, correct, selfRated, responseTimeMs: performance.now() - started.current, hints: hinted ? 1 : 0 });
  return {
    index, challenge, verdict, choice, number, guess, text, hinted, rated, judgedAt,
    revealed: verdict !== null,
    open: (i) => {
      const next = list[(i + list.length) % list.length];
      setIndex((i + list.length) % list.length);
      setChoice(null);
      setNumber("");
      setText("");
      setHinted(false);
      setVerdict(null);
      setRated(false);
      setJudgedAt(null);
      setGuess([1, 1]);
      if (next.setup) setPair(next.setup);
      started.current = performance.now();
    },
    setChoice, setNumber, setGuess, setText,
    hint: () => setHinted(true),
    submit: () => {
      const v = judge(challenge, q, { choice: choice ?? undefined, number: number.trim() === "" ? undefined : Number(number), vector: guess });
      setVerdict(v);
      setJudgedAt(q);
      if (v !== "self") log(v === "correct", false);
    },
    selfRate: (ok) => {
      setRated(true);
      log(ok, true);
    },
  };
}

export function PredictionChallenge({ api, total, q, onDemo }: { api: ChallengeApi; total: number; q: PairAnalysis; onDemo: (p: VectorPair) => void }) {
  const t = useT();
  const c = api.challenge;
  const ready = c.kind === "choice" ? api.choice !== null : c.kind === "number" ? api.number.trim() !== "" && Number.isFinite(Number(api.number)) : c.kind === "explain" ? api.text.trim().length > 0 : true;
  const v = api.verdict;
  const then = api.judgedAt ?? q;
  return (
    <div data-testid="challenge">
      <div className="flex items-baseline justify-between gap-2">
        <h3 className="font-serif text-[18px] text-ink">{t({ en: "Predict before reveal", zh: "先预测，再揭示" })}</h3>
        <span className="font-mono text-[12px] text-muted">{api.index + 1}/{total}</span>
      </div>
      <p className="mt-2 text-[15px] leading-relaxed text-ink"><RichText text={t(c.prompt)} /></p>

      <fieldset disabled={api.revealed} className="mt-3">
        <legend className="sr-only">{t({ en: "Your prediction", zh: "你的预测" })}</legend>
        {c.kind === "choice" && (
          <div className="space-y-1">
            {c.options!.map((o) => (
              <label key={o.id} className={`flex cursor-pointer items-start gap-2 border px-3 py-2 text-[13.5px] ${api.choice === o.id ? "border-gold text-ink" : "border-line text-ink-dim hover:text-ink"}`}>
                <input type="radio" name={c.id} className="mt-1 accent-[var(--gold)]" checked={api.choice === o.id} onChange={() => api.setChoice(o.id)} />
                <span className="min-w-0 overflow-x-auto"><RichText text={t(o.text)} /></span>
              </label>
            ))}
          </div>
        )}
        {c.kind === "number" && (
          <label className="flex items-center gap-2 text-[13px] text-ink-dim">
            {t({ en: "Your value", zh: "你的数值" })}
            <input inputMode="decimal" value={api.number} onChange={(e) => api.setNumber(e.target.value)} className="w-28 border border-line-strong bg-bg2 px-2 py-1 font-mono text-ink" />
          </label>
        )}
        {c.kind === "vector" && (
          <div className="flex flex-wrap items-center gap-3 text-[13px] text-ink-dim">
            <span>{t({ en: "Drag the dashed ring labelled “your prediction”, or type:", zh: "拖动标为“你的预测”的虚线圆环，或直接输入：" })}</span>
            <NumberField label="x" ariaLabel={t({ en: "Predicted x", zh: "预测的 x" })} value={api.guess[0]} onChange={(x) => api.setGuess([x, api.guess[1]])} />
            <NumberField label="y" ariaLabel={t({ en: "Predicted y", zh: "预测的 y" })} value={api.guess[1]} onChange={(y) => api.setGuess([api.guess[0], y])} />
          </div>
        )}
        {c.kind === "construct" && <p className="text-[13px] text-ink-dim">{t({ en: "Drag the vectors or type components until you believe the goal is met, then check.", zh: "拖动向量或输入分量，直到你认为满足目标，再检验。" })}</p>}
        {c.kind === "explain" && (
          <textarea aria-label={t({ en: "Your explanation", zh: "你的解释" })} value={api.text} onChange={(e) => api.setText(e.target.value)} className="h-24 w-full resize-y border border-line-strong bg-bg2 p-2 text-[13.5px] text-ink" placeholder={t({ en: "Write it as you would say it to a friend…", zh: "像讲给朋友听那样写……" })} />
        )}
      </fieldset>

      {!api.revealed && (
        <div className="mt-3 flex flex-wrap gap-2">
          <Btn variant="solid" disabled={!ready} onClick={api.submit}>{c.kind === "construct" ? t({ en: "Check my construction", zh: "检验我的构造" }) : t({ en: "Commit and reveal", zh: "提交并揭示" })}</Btn>
          <Btn variant="outline" disabled={api.hinted} onClick={api.hint}>{t({ en: "Hint", zh: "提示" })}</Btn>
        </div>
      )}
      {api.hinted && <div className="mt-2"><Note>{t(c.hint)}</Note></div>}

      {api.revealed && (
        <div className="step-in mt-4 space-y-3" role="status">
          {v !== "self" && (
            <Note tone={v === "correct" ? "ok" : "warn"}>
              {v === "correct" && t({ en: "Your prediction matches the computed result.", zh: "你的预测与计算结果一致。" })}
              {v === "close" && t({ en: "Close. Compare the exact position below.", zh: "接近了。请与下方的精确位置比较。" })}
              {v === "incorrect" && (c.kind === "construct" ? t({ en: "The current vectors do not meet the goal yet.", zh: "当前向量尚未满足目标。" }) : t({ en: "The computed result is different. Compare the two before reading on.", zh: "计算结果不同。先比较两者，再继续阅读。" }))}
            </Note>
          )}
          {c.kind === "choice" && v === "incorrect" && <p className="text-[13px] text-ink-dim">{t({ en: "Result: ", zh: "结果：" })}<span className="text-ink"><RichText text={t(c.options!.find((o) => o.id === c.correct!(then))!.text)} /></span></p>}
          {c.kind === "vector" && c.vector?.(then) && <p className="text-[13px] text-ink-dim">{t({ en: "You: ", zh: "你的预测：" })}<Tex math={vecTex(api.guess, 2)} />{t({ en: "  Computed: ", zh: "  计算结果：" })}<Tex math={vecTex(c.vector(then)!, 3)} /></p>}
          {c.revealTex && <div className="overflow-x-auto text-[14px] text-ink"><Tex math={c.revealTex(q)} /></div>}
          <p className="text-[13.5px] leading-relaxed text-ink"><RichText text={t(c.explain)} /></p>
          {c.kind === "explain" && c.checklist && (
            <div className="text-[13px] text-ink-dim">
              <p>{t({ en: "Software cannot grade an explanation. Compare yours with these points and judge it yourself:", zh: "软件无法为解释评分。请对照以下要点自行判断：" })}</p>
              <ul className="mt-1 list-disc space-y-1 pl-5 text-ink">{c.checklist.map((x) => <li key={x.en}><RichText text={t(x)} /></li>)}</ul>
              {api.rated ? <p className="mt-2">{t({ en: "Noted.", zh: "已记录。" })}</p> : (
                <div className="mt-2 flex gap-2">
                  <Btn variant="outline" onClick={() => api.selfRate(true)}>{t({ en: "Mine covers them", zh: "我都写到了" })}</Btn>
                  <Btn variant="outline" onClick={() => api.selfRate(false)}>{t({ en: "Something was missing", zh: "有遗漏" })}</Btn>
                </div>
              )}
            </div>
          )}
          {c.demo && <Btn variant="outline" onClick={() => onDemo(c.demo!.apply({ a: q.a, b: q.b }))}>{t(c.demo.label)}</Btn>}
        </div>
      )}
      <div className="mt-4 flex gap-2 border-t border-line pt-3">
        <Btn onClick={() => api.open(api.index - 1)}>← {t({ en: "Previous question", zh: "上一题" })}</Btn>
        <Btn variant={api.revealed ? "outline" : "ghost"} onClick={() => api.open(api.index + 1)}>{t({ en: "Next question", zh: "下一题" })} →</Btn>
        {api.revealed && c.kind === "construct" && v !== "correct" && <Btn onClick={() => api.open(api.index)}>{t({ en: "Try again", zh: "再试一次" })}</Btn>}
      </div>
    </div>
  );
}
