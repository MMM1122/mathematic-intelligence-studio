"use client";
import { useEffect, useState } from "react";
import { useT } from "@/i18n";
import { Btn, Note } from "@/components/controls";
import { Tex } from "@/components/learning/Tex";
import { RULES } from "@/data/reasoning/rules";
import type { Derivation, DerivationStep } from "@/lib/reasoning/types";
import { useResearchMode } from "@/stores/research-mode";
import { InteractiveFormula } from "./InteractiveFormula";

const SPEEDS = [0.5, 1, 1.5, 2];
const BASE_MS = 3200;

export interface StepperApi {
  index: number;
  count: number;
  playing: boolean;
  speed: number;
  showAll: boolean;
  reversed: boolean;
  go: (i: number) => void;
  toggle: () => void;
  setSpeed: (s: number) => void;
  setShowAll: (v: boolean) => void;
  setReversed: (v: boolean) => void;
}

/** Position within a derivation. Lives in the module, so the canvas can follow the current step. */
export function useStepper(id: string, count: number): StepperApi {
  // the position belongs to one derivation; switching to another starts at its first line
  const [pos, setPos] = useState({ id, index: 0 });
  const raw = pos.id === id ? pos.index : 0;
  const setIndex = (index: number) => setPos({ id, index });
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [showAll, setShowAll] = useState(false);
  const [reversed, setReversedRaw] = useState(false);
  const log = useResearchMode((s) => s.count);
  const index = Math.min(raw, count);
  const active = playing && index < count;
  useEffect(() => {
    if (!active) return;
    const timer = setTimeout(() => {
      setPos({ id, index: index + 1 });
      log("steps");
      if (index + 1 >= count) setPlaying(false);
    }, BASE_MS / speed);
    return () => clearTimeout(timer);
  }, [active, id, index, count, speed, log]);
  return {
    index,
    count,
    playing: active,
    speed,
    showAll,
    reversed,
    go: (i) => {
      setPlaying(false);
      setIndex(Math.max(0, Math.min(count, i)));
      if (i > index) log("steps");
    },
    toggle: () => {
      if (index >= count) setIndex(0);
      setPlaying(!active);
    },
    setSpeed,
    setShowAll,
    setReversed: (v) => {
      setReversedRaw(v);
      setIndex(0);
      setPlaying(false);
    },
  };
}

/** The step whose expression is on screen. Null at the starting line. */
export function currentStep(d: Derivation, s: StepperApi): DerivationStep | null {
  const i = s.reversed ? d.steps.length - s.index : s.index;
  return i > 0 ? d.steps[i - 1] : null;
}

function Justification({ step, open, onToggle }: { step: DerivationStep; open: boolean; onToggle: () => void }) {
  const t = useT();
  const rule = RULES[step.rule];
  return (
    <div>
      <button type="button" aria-expanded={open} onClick={onToggle} className="text-[13px] text-gold underline decoration-line-strong underline-offset-4 hover:text-ink">
        {t({ en: "Why is this step valid?", zh: "这一步为什么成立？" })}
      </button>
      {open && (
        <div className="mt-2 space-y-2 border-l-2 border-gold pl-3 text-[13px] leading-relaxed text-ink-dim">
          <p className="text-ink">{t(step.why)}</p>
          {rule && (
            <div>
              <div className="text-[12px] text-muted">{t({ en: "Rule used", zh: "所用规则" })}: <span className="text-ink">{t(rule.name)}</span></div>
              <div className="overflow-x-auto py-1 text-ink"><Tex math={rule.tex} /></div>
              <p>{t(rule.text)}</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export function DerivationStepper({ derivation: d, stepper: s, annotated }: { derivation: Derivation; stepper: StepperApi; annotated: boolean }) {
  const t = useT();
  const [hide, setHide] = useState(false);
  const [why, setWhy] = useState<string | null>(null);
  const lines = [d.start, ...d.steps.map((x) => x.tex)];
  const n = d.steps.length;
  const step = currentStep(d, s);
  const at = s.reversed ? n - s.index : s.index;
  const prevAt = s.reversed ? at + 1 : at - 1;
  const previous = s.index > 0 ? lines[prevAt] : null;
  // going backwards, the move just made undoes the step that produced the line we left
  const undone = s.reversed && s.index > 0 ? d.steps[at] : null;
  const shown = s.reversed ? undone : step;

  return (
    <div data-testid="derivation">
      <h3 className="font-serif text-[18px] text-ink">{t(d.title)}</h3>
      <p className="mt-1 text-[13px] leading-relaxed text-ink-dim">{t(s.reversed && d.reverse ? d.reverse.prompt : d.goal)}</p>
      <p className="mt-2 text-[12.5px] text-ink-dim">
        <span className="text-muted">{t({ en: "Assumes: ", zh: "假设：" })}</span>
        {d.assumptions.map((a) => t(a)).join(t({ en: " ", zh: " " }))}
      </p>
      {d.blocked && (
        <div className="mt-2">
          <Note tone="warn">
            {t({ en: "This derivation does not apply to the current values. ", zh: "该推导不适用于当前数值。" })}
            {t(d.blocked)}
          </Note>
        </div>
      )}
      <div className="mt-3 flex flex-wrap items-center gap-1 border-y border-line py-1.5">
        <Btn onClick={() => s.go(0)} disabled={s.index === 0} title={t({ en: "Restart derivation", zh: "重新开始推导" })}>↺</Btn>
        <Btn onClick={() => s.go(s.index - 1)} disabled={s.index === 0} title={t({ en: "Previous step", zh: "上一步" })}>← {t({ en: "Previous", zh: "上一步" })}</Btn>
        <Btn onClick={s.toggle} active={s.playing} title={s.playing ? t({ en: "Pause derivation", zh: "暂停推导" }) : t({ en: "Play derivation", zh: "播放推导" })}>{s.playing ? "❚❚" : "▶"}</Btn>
        <Btn onClick={() => s.go(s.index + 1)} disabled={s.index >= s.count} variant="outline" title={t({ en: "Next step", zh: "下一步" })}>{t({ en: "Next", zh: "下一步" })} →</Btn>
        <label className="text-[12px] text-ink-dim">
          <span className="sr-only">{t({ en: "Derivation speed", zh: "推导速度" })}</span>
          <select value={s.speed} onChange={(e) => s.setSpeed(parseFloat(e.target.value))} className="bg-bg2 px-1 py-1 font-mono text-ink">
            {SPEEDS.map((v) => (
              <option key={v} value={v}>{v}×</option>
            ))}
          </select>
        </label>
        <span className="ml-auto font-mono text-[12px] text-muted" data-testid="step-count">{s.index}/{s.count}</span>
      </div>
      <div className="flex flex-wrap gap-x-1 pt-1">
        <Btn active={s.showAll} onClick={() => s.setShowAll(!s.showAll)}>{t({ en: "Show all steps", zh: "显示全部步骤" })}</Btn>
        <Btn active={hide} onClick={() => setHide(!hide)}>{t({ en: "Hide explanation", zh: "隐藏解释" })}</Btn>
        {d.reverse && <Btn active={s.reversed} onClick={() => s.setReversed(!s.reversed)}>{t({ en: "Work backwards", zh: "反向推导" })}</Btn>}
      </div>

      {s.showAll ? (
        <ol className="mt-3 space-y-4">
          {(s.reversed ? [...lines.keys()].reverse() : [...lines.keys()]).map((i) => (
            <li key={i} className={`border-l-2 pl-3 ${i === at ? "border-gold" : "border-line"}`}>
              {!hide && i > 0 && <div className="text-[12.5px] text-ink-dim"><span className="font-mono text-gold">{i}</span> {t(d.steps[i - 1].operation)}</div>}
              <InteractiveFormula tex={lines[i]} annotated={annotated} />
              {!hide && i > 0 && <Justification step={d.steps[i - 1]} open={why === d.steps[i - 1].id} onToggle={() => setWhy(why === d.steps[i - 1].id ? null : d.steps[i - 1].id)} />}
            </li>
          ))}
        </ol>
      ) : (
        <div className="mt-3" aria-live="polite">
          {previous && (
            <div className="opacity-75">
              <div className="text-[11.5px] text-muted">{t({ en: "Previous line", zh: "上一行" })}</div>
              <InteractiveFormula tex={previous} annotated={annotated} />
            </div>
          )}
          {shown && !hide && (
            <p className="my-2 text-[13.5px] text-ink">
              <span aria-hidden className="mr-2 text-gold">{s.reversed ? "↑" : "↓"}</span>
              {s.reversed ? t({ en: "Undo: ", zh: "撤销：" }) : ""}
              {t(shown.operation)}
            </p>
          )}
          <div key={`${s.reversed}-${s.index}`} className="step-in border border-line bg-bg2 px-3 py-2">
            <div className="text-[11.5px] text-muted">{s.index === 0 ? t({ en: "Start here", zh: "起点" }) : t({ en: "Current line", zh: "当前行" })}</div>
            <InteractiveFormula tex={lines[at]} annotated={annotated} main />
          </div>
          {!hide && shown && (
            <div className="mt-3 space-y-3">
              <Justification step={shown} open={why === shown.id} onToggle={() => setWhy(why === shown.id ? null : shown.id)} />
              {shown.assumptions && <p className="text-[12.5px] text-ink-dim"><span className="text-muted">{t({ en: "Needs: ", zh: "需要：" })}</span>{shown.assumptions.map((a) => t(a)).join("; ")}</p>}
              {step?.visual && <p className="text-[12.5px] text-ink-dim"><span className="text-muted">{t({ en: "Look at the canvas: ", zh: "看图：" })}</span>{t(step.visual)}</p>}
              {step?.live && !d.blocked && (
                <div className="overflow-x-auto text-[13.5px] text-ink">
                  <div className="text-[11.5px] text-muted">{t({ en: "With your numbers", zh: "代入当前数值" })}</div>
                  <Tex math={step.live} />
                </div>
              )}
            </div>
          )}
          {s.index === s.count && s.count > 0 && (
            <p className="mt-3 text-[12.5px] text-ok">{s.reversed ? t({ en: "You have reached the question the formula answers.", zh: "你已倒推到公式所回答的问题。" }) : t({ en: "Derivation complete. Try Challenge mode, or work backwards.", zh: "推导完成。可以试试挑战模式或反向推导。" })}</p>
          )}
        </div>
      )}
    </div>
  );
}
