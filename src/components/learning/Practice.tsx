"use client";
import { changeQuery, useQuery } from "@/components/studio/query";
import { useState } from "react";
import { useT } from "@/i18n";
import { bi, href } from "@/data/cpsc340/curriculum";
import { lessonFor, topic, check, extensions } from "@/data/cpsc340/practice";
import { recordId, usePractice, type Entry } from "@/stores/practice";
import { Btn } from "@/components/controls";
import { getExperiment } from "@/data/experiment-registry";
import { getConcept } from "@/data/knowledge-graph";
import { CPSC340_PATH } from "@/data/learning-path";

export function Status({ e }: { e?: Entry }) {
  const t = useT();
  if (!e) return null;
  return (
    <span className="text-xs text-muted">
      {e.variant ? "B" : "A"}
      {e.part >= 0 ? " · " + (e.part + 1) : " · L7"} · {e.attempts} {t(bi("attempts", "次尝试"))} ·{" "}
      {[
        e.verified && t(e.independent ? bi("Unaided", "无提示完成") : bi("Assisted", "经提示完成")),
        e.first === "retry" && t(bi("First attempt missed", "首次未通过")),
        e.hint && t(bi("Hint used", "用过提示")),
        e.seen && t(bi("Explanation viewed", "查看过解析")),
        e.self && t(bi("Self-assessed", "已自评")),
      ]
        .filter(Boolean)
        .join(" · ")}
    </span>
  );
}
/** Render only the givens of the fixed exercise. Never project the current studio data here. */
function Givens({ target, v, part }: { target: string; v: number; part: number }) {
  const t = useT();
  const quiet = target === "pca:quiet";
  if (!quiet && (target !== "classification:trace" || ![1, 3].includes(part))) return null;
  const a = 1 + v;
  const points = quiet
    ? [
        [-10, -a],
        [-10, a],
        [10, -a],
        [10, a],
      ]
    : [
        [0, 0],
        [2 * a, 1],
      ];
  return (
    <figure className="w-full max-w-sm bg-bg2 p-2">
      <svg
        viewBox="0 0 300 96"
        className="w-full"
        role="img"
        aria-label={t(
          quiet
            ? bi("Four points by class, on equally scaled axes", "四个带类别的原始点，两轴等比例")
            : bi("Input feature and binary labels", "输入特征与二元标签"),
        )}
      >
        <path d={quiet ? "M8 48H292 M150 4V92" : "M12 76H292 M30 4V92"} stroke="var(--line-strong)" />
        {points.map(([x, y], k) => (
          <g key={k} transform={quiet ? `translate(${150 + 12 * x},${48 - 12 * y})` : `translate(${30 + 60 * x},${76 - 56 * y})`}>
            {y > 0 ? <path d="M0 -6L6 5H-6Z" fill="var(--gold)" /> : <circle r={5} fill="var(--c2)" />}
          </g>
        ))}
      </svg>
      <figcaption className="text-center text-xs text-ink-dim">
        {quiet ? `(x₁, x₂) = (±10, ±${a})` : `(x, y) = (0, 0), (${2 * a}, 1)`} · ● y=0 · ▲ y=1
      </figcaption>
    </figure>
  );
}
export function Practice({
  target,
  transfer,
  focused,
  focus,
}: {
  target: string;
  transfer: boolean;
  focused: boolean;
  focus: (v: boolean) => void;
}) {
  const t = useT(),
    l = lessonFor(target)!,
    lecture = topic(target)!;
  const { records, last, offline, log } = usePractice();
  const recent = records[last]?.key === target ? records[last] : undefined;
  const [submitted, commit] = useState(false);
  const previous = Object.values(records).filter((e) => e.key === target);
  const requested = Number(useQuery().get("part")) - 1;
  const [v, setV] = useState(recent?.variant === 1 ? 1 : 0),
    [part, setPart] = useState(
      Number.isInteger(requested) && requested >= 0 && requested < l.tasks(0).length
        ? requested
        : recent && recent.part >= 0 && recent.part < l.tasks(0).length
          ? recent.part
          : 0,
    );
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [hint, setHint] = useState(0),
    [result, setResult] = useState(""),
    [evidence, setEvidence] = useState(false);
  const tasks = l.tasks(v),
    task = tasks[part] || tasks[0],
    i = transfer ? -1 : part;
  const id = recordId(target, v, i),
    entry = records[id],
    text = notes[id] || "";
  const write = (s: string) => {
    setNotes({ ...notes, [id]: s });
    if (!transfer) setResult("");
  };
  const event = (a: Parameters<typeof log>[3]) => log(target, v, i, a);
  const reset = () => {
    setHint(0);
    setResult("");
    setEvidence(false);
    commit(false);
  };
  const other = CPSC340_PATH.flatMap((s) => s.concepts).find((c) => c.id === lecture.concept)?.transfer;
  const alt =
    l.second ??
    extensions[lecture.concept] ??
    (other
      ? [other.q, other.a]
      : [bi("Reverse the assumption. Does your conclusion still hold?", "反转假设后，结论仍然成立吗？"), l.evidence]);
  const answer = task.answer.map((row) => row.map((x) => Number(x.toPrecision(7))).join(", ")).join("; ");
  const prerequisite = getConcept(lecture.concept)!.label;
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <span className="font-mono text-gold">
          {lecture.set} · {l.prerequisite && t(bi("Math prerequisite · ", "数学先修 · "))}
          {t(lecture.title)}
        </span>
        {!transfer &&
          tasks.map((_, j) => (
            <Btn
              key={j}
              active={part === j}
              onClick={() => {
                setPart(j);
                reset();
              }}
            >
              {j + 1}
            </Btn>
          ))}
        <Status e={entry} />
      </div>
      {offline && (
        <p role="alert">{t(bi("Storage unavailable. Progress lasts for this session.", "存储不可用，进度仅在本次会话有效。"))}</p>
      )}
      {!focused && !transfer ? (
        <Btn
          variant="solid"
          onClick={() => {
            reset();
            focus(true);
          }}
        >
          {t(bi("Try without hints", "我自己试试"))}
        </Btn>
      ) : (
        <>
          <p className="font-serif text-xl text-ink">{t(transfer ? (v ? alt[0] : l.transfer) : task.q)}</p>
          {!transfer && <Givens target={target} v={v} part={part} />}
          {!transfer && task.options ? (
            <div>
              {task.options.map((o, j) => (
                <Btn key={j} active={+text === j + 1} onClick={() => write(String(j + 1))}>
                  {o}
                </Btn>
              ))}
            </div>
          ) : !transfer && task.order ? (
            <div>
              {task.order.map((o, j) => (
                <Btn key={j} disabled={text.includes(String(j + 1))} onClick={() => write((text ? text + "," : "") + (j + 1))}>
                  {t(o)}
                </Btn>
              ))}
              <p>
                {text &&
                  text
                    .split(",")
                    .map((n) => t(task.order![+n - 1]))
                    .join(" → ")}
              </p>
              <Btn onClick={() => write("")}>{t(bi("Undo order", "重新排序"))}</Btn>
            </div>
          ) : (
            <textarea
              className="w-full border border-line bg-bg2 p-3 text-ink"
              value={text}
              onChange={(e) => write(e.target.value)}
              aria-label={t(bi("Your answer", "你的答案"))}
              placeholder={t(
                transfer
                  ? bi("Predict and explain. Revise after seeing evidence.", "先判断并解释，看证据后再修改。")
                  : bi("Separate columns with commas and rows with newlines", "逗号分列，换行分行"),
              )}
            />
          )}
          <div className="flex flex-wrap gap-2">
            <Btn
              variant="solid"
              disabled={transfer && !text.trim()}
              onClick={() => {
                if (transfer) {
                  event("submit");
                  commit(true);
                  return;
                }
                const r = check(text, task.answer);
                setResult(r);
                if (r === "pass" || r === "retry" || r === "shape") event(r === "pass" ? "pass" : "retry");
              }}
            >
              {t(bi("Submit", "提交"))}
            </Btn>
            {transfer ? (
              submitted && (
                <Btn
                  onClick={() => {
                    setEvidence(true);
                    event("solution");
                  }}
                >
                  {t(bi("View evidence", "查看证据"))}
                </Btn>
              )
            ) : (
              <>
                {hint < 3 && (
                  <Btn
                    onClick={() => {
                      event(hint === 2 ? "solution" : "hint");
                      setHint(hint + 1);
                    }}
                  >
                    {hint < 2 ? t(bi("Hint", "提示")) + " " + (hint + 1) : t(bi("Show reasoning", "查看推理"))}
                  </Btn>
                )}
                {hint > 0 && <Btn onClick={() => setHint(0)}>{t(bi("Hide hints", "收起提示"))}</Btn>}
                <Btn
                  onClick={() => {
                    write("");
                    reset();
                  }}
                >
                  {t(bi("Retry", "重试"))}
                </Btn>
                <Btn onClick={() => focus(false)}>{t(bi("Exit focus", "退出聚焦"))}</Btn>
              </>
            )}
            <Btn
              onClick={() => {
                setV(1 - v);
                reset();
              }}
            >
              {t(bi("Another example", "换一个例子"))} · {v ? "A" : "B"}
            </Btn>
            <Btn active={entry?.review} onClick={() => event("review")}>
              {t(bi("Review later", "待复习"))}
            </Btn>
          </div>
          <div hidden={transfer} role="status">
            {result === "invalid"
              ? t(bi("Enter finite numbers in every cell.", "每格请填写有限数值。"))
              : result === "shape"
                ? t(bi("Check rows and columns before values.", "先检查行数和列数。"))
                : result === "retry"
                  ? t(task.error)
                  : result === "pass"
                    ? t(bi("Verified. Now change one assumption in L7.", "验证通过。去 L7 改变一个假设。"))
                    : null}
          </div>
          {!transfer && result === "pass" && (
            <Btn
              onClick={() => {
                focus(false);
                changeQuery({ layer: "transfer" });
              }}
            >
              L7 · {t(bi("Transfer", "迁移与反例"))} →
            </Btn>
          )}
          {!transfer && hint > 0 && (
            <p>
              {t(bi("Revisit", "先回顾"))} ·{" "}
              {t(l.prerequisite?.hint ?? getConcept(getExperiment(target.split(":")[0])!.prerequisites[0])?.label ?? prerequisite)}
            </p>
          )}
          {!transfer && hint >= 2 && <p>{t(task.rule)}</p>}
          {!transfer && hint === 3 && (
            <p className="text-gold">
              {task.options?.[+answer - 1] ?? (task.order ? task.answer[0].map((n) => t(task.order![n - 1])).join(" → ") : answer)}
            </p>
          )}
          {transfer && evidence && (
            <div className="space-y-2 border-l border-gold pl-4">
              <h3 className="text-gold">{t(bi("Reasoning to compare", "对照推理"))}</h3>
              <p>{t(v ? alt[1] : l.evidence)}</p>
              <p>
                {t(
                  bi(
                    "Self-check · Name the observation, justify the conclusion and state one assumption still to test. Edit your explanation above.",
                    "自评 · 写出观察、论证结论并指出一个待检验的假设。可在上方修改解释。",
                  ),
                )}
              </p>
              <Btn onClick={() => event("self")}>{t(bi("I checked my reasoning", "已自评"))}</Btn>
            </div>
          )}
        </>
      )}
      {!focused && (
        <div className="flex flex-wrap gap-4 text-gold">
          <a
            onClick={(e) => {
              e.preventDefault();
              changeQuery({ layer: "math" });
            }}
            href={href(target, "math")}
          >
            {t(bi("Derivation", "推导"))}
          </a>
          <a href={"/knowledge-map?focus=" + lecture.concept}>{t(prerequisite)}</a>
          <a href="/counterexamples">{t(bi("Counterexamples", "反例"))}</a>
          <a href={"/machine-learning/path?view=practice&set=" + lecture.set}>{lecture.set} · NumPy</a>
          {!transfer && previous.length > 0 && (
            <Btn active={entry?.review} onClick={() => event("review")}>
              {t(bi("Review later", "待复习"))}
            </Btn>
          )}
        </div>
      )}
    </div>
  );
}
