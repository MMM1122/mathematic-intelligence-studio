"use client";
import { useT } from "@/i18n";
import { bi, lectures, href, sets, schedule, modes } from "@/data/cpsc340/curriculum";
import { lessonFor, practice, topic } from "@/data/cpsc340/practice";
import { getExperiment } from "@/data/experiment-registry";
import { CPSC340_PATH } from "@/data/learning-path";
import { usePractice } from "@/stores/practice";
import { Status } from "@/components/learning/Practice";
import { Btn } from "@/components/controls";
import { useQuery, changeQuery } from "@/components/studio/query";

export function Targets({ keys }: { keys: string[] }) {
  const t = useT();
  return (
    <div className="flex flex-wrap gap-x-5 gap-y-2 text-sm text-gold">
      {keys.map(
        (k) =>
          href(k) && (
            <a key={k} href={href(k)}>
              {t(modes[k] ?? getExperiment(k)!.title)} →
            </a>
          ),
      )}
    </div>
  );
}
export function Lectures() {
  const t = useT(),
    q = useQuery(),
    no = Number(q.get("lecture"));
  const stage = q.get("stage") || "",
    filter = q.get("coverage") || "";
  const rows = lectures.filter((l) => !lectures.some((a) => a.no === no) || l.no === no);
  return (
    <div className="mt-6">
      <div className="flex flex-wrap gap-4 text-sm">
        <select
          className="bg-bg2 p-2"
          aria-label={t(bi("Topic", "主题"))}
          value={stage}
          onChange={(e) => changeQuery({ stage: e.target.value, lecture: "" })}
        >
          <option value="">{t(bi("All topics", "所有主题"))}</option>
          {CPSC340_PATH.map((s) => (
            <option key={s.id} value={s.id}>
              {t(s.title)}
            </option>
          ))}
        </select>
        <select
          className="bg-bg2 p-2"
          aria-label={t(bi("Coverage", "覆盖状态"))}
          value={filter}
          onChange={(e) => changeQuery({ coverage: e.target.value, lecture: "" })}
        >
          <option value="">{t(bi("All skills", "全部技能"))}</option>
          <option value="practice">{t(bi("Practice", "独立练习"))}</option>
          <option value="lab">{t(bi("Interactive", "可操作"))}</option>
          <option value="gap">{t(bi("Gaps", "缺项"))}</option>
        </select>
        <Btn onClick={() => changeQuery({ lecture: "", stage: "", coverage: "" })}>{t(bi("Show all", "查看全部"))}</Btn>
      </div>
      {rows
        .filter(
          (l) =>
            (!CPSC340_PATH.some((s) => s.id === stage) || CPSC340_PATH[l.stage].id === stage) &&
            (filter === "practice"
              ? l.targets.some((k) => lessonFor(k))
              : filter === "lab"
                ? l.targets.some((k) => href(k))
                : filter === "gap"
                  ? l.targets.some((k) => !lessonFor(k))
                  : true),
        )
        .map((l) => (
          <article key={l.no} className="mt-5 grid gap-3 border-t border-line pt-5 md:grid-cols-[1fr_1.3fr]">
            <div>
              <a href={"?view=lecture&lecture=" + l.no} className="font-serif text-xl text-ink">
                {l.no} · {t(l.title)}
              </a>
              <p className="text-sm text-ink-dim">{t(l.question)}</p>
              <a className="text-xs text-muted underline" href={l.source}>
                {t(bi("2020 schedule", "2020 课表主题"))}
              </a>{" "}
              <a href={"/knowledge-map?focus=" + l.concept} className="text-xs text-muted underline">
                {t(bi("Concept notes", "概念讲解"))}
              </a>
              {l.no === 13 && (
                <span className="block text-xs text-muted">{t(bi("Prerequisite · Matrix calculus", "数学先修 · 矩阵求导"))}</span>
              )}
              {[14, 26, 27].includes(l.no) && (
                <span className="block text-xs text-muted">
                  {t(bi("Extension", "课外拓展"))} ·{" "}
                  {t(
                    l.no === 14
                      ? bi("Huber loss", "Huber 损失")
                      : l.no === 26
                        ? bi("Label collisions", "标签冲突")
                        : bi("Robust reconstruction", "稳健重构"),
                  )}
                </span>
              )}
            </div>
            <div className="space-y-2">
              <p className="text-sm">{t(l.skill)}</p>
              <Targets keys={l.targets} />
              <div className="flex flex-wrap gap-3 text-xs text-muted">
                {l.targets.some((k) => href(k)) && <span>{t(bi("Interactive", "可操作实验"))}</span>}
                {l.targets.map(
                  (k) =>
                    practice[k] && (
                      <a
                        className="text-ok"
                        key={k}
                        href={
                          href(k, "reconstruct") +
                          ((l.no === 12 && k === "regression") || (l.no === 17 && k === "regularization") ? "&part=2" : "")
                        }
                      >
                        {topic(k)?.set} · {t(bi("Practice", "独立练习"))} · {t(modes[k] ?? getExperiment(k)!.title)}
                      </a>
                    ),
                )}
                {l.targets.some((k) => !href(k)) && <span>{t(bi("Missing lab", "缺少实验"))}</span>}
                {l.targets.some((k) => !lessonFor(k)) && (
                  <span>
                    {t(bi("No separate check for", "尚无单独练习"))} ·{" "}
                    {l.targets
                      .filter((k) => !lessonFor(k))
                      .map((k) => t(modes[k] ?? getExperiment(k)!.title))
                      .join(" / ")}
                  </span>
                )}
              </div>
            </div>
          </article>
        ))}
    </div>
  );
}
export function PracticeIndex() {
  const t = useT(),
    q = useQuery(),
    { last, records, clear, offline } = usePractice(),
    recent = records[last];
  const entries = Object.values(records).filter((e) => practice[e.key]);
  return (
    <div className="mt-6 space-y-5 text-sm">
      <p>
        {t(bi("Unaided checks", "无提示通过"))} · {entries.filter((e) => e.independent).length} / {t(bi("Attempts", "尝试次数"))} ·{" "}
        {entries.reduce((n, e) => n + e.attempts, 0)}
      </p>
      {offline && <p>{t(bi("Session only. Storage unavailable.", "存储不可用，仅当前会话有效。"))}</p>}
      {recent && topic(recent.key) && (
        <a className="text-gold" href={href(recent.key, recent.part < 0 ? "transfer" : "reconstruct")}>
          {t(bi("Resume", "继续"))} · {t(topic(recent.key)!.title)} →
        </a>
      )}
      {!entries.some((e) => e.review) && <p className="text-muted">{t(bi("Nothing marked for review.", "暂无待复习项。"))}</p>}
      {entries
        .filter((e) => e.review)
        .map((e, i) => (
          <div key={i}>
            <a className="text-gold" href={href(e.key, "math")}>
              {t(bi("Review", "复习"))} · {t(practice[e.key].tasks(e.variant)[e.part]?.error ?? topic(e.key)!.skill)} →
            </a>{" "}
            <Status e={e} />
          </div>
        ))}
      <nav className="flex flex-wrap gap-4 text-gold">
        {sets.map((s) => (
          <a key={s} href={"?view=practice&set=" + s}>
            {s}
          </a>
        ))}
        <a href="?view=practice">{t(bi("All", "全部"))}</a>
      </nav>
      {sets
        .filter((s) => !sets.some((a) => a === q.get("set")) || q.get("set") === s)
        .map((s) => (
          <section className="space-y-3 border-t border-line pt-4" key={s}>
            <h2 className="font-serif text-xl">
              {s} · {t(bi("Independent practice", "原创独立练习"))}
            </h2>
            <p>
              {t(
                [
                  bi("Entropy, gain and stump search", "熵、增益与树桩搜索"),
                  bi("Smoothed word presence and posteriors", "平滑词项出现概率与后验"),
                  bi("Polynomial basis and smooth loss gradients", "多项式基与平滑损失梯度"),
                  bi("Stable Softmax and the sample axis", "稳定 Softmax 与样本轴"),
                  bi("Cross-kernels and a kernel ridge validation grid", "交叉核与核岭回归验证网格"),
                  bi("MDS stress and one mini-batch step", "MDS 应力与一次小批量更新"),
                ][sets.indexOf(s)],
              )}
            </p>
            {Object.keys(practice)
              .sort((a, b) => practice[a].lecture - practice[b].lecture)
              .filter((k) => topic(k)?.set === s && href(k))
              .map((k) => (
                <div key={k} className="flex flex-wrap gap-3">
                  <a className="text-gold" href={href(k, "reconstruct")}>
                    {practice[k].prerequisite && t(bi("Math prerequisite · ", "数学先修 · "))}
                    {t(practice[k].prerequisite?.title ?? modes[k] ?? getExperiment(k)!.title)} →
                  </a>
                  <a className="text-ink-dim" href={href(k, "math")}>
                    {t(bi("Derivation", "推导"))}
                  </a>
                  {entries
                    .filter((e) => e.key === k)
                    .map((e, i) => (
                      <Status key={i} e={e} />
                    ))}
                </div>
              ))}
            <div className="flex flex-wrap gap-4">
              <a className="text-gold" download href={"/practice/" + s + ".py"}>
                {t(bi("Download starter", "下载练习"))}
              </a>
              <code>python3 {s}.py</code>
              <a href={schedule + "homework/" + s.toLowerCase() + ".pdf"} className="underline">
                {t(bi("Public assignment skills", "公开作业技能"))} · {s}
              </a>
            </div>
            <p className="text-xs text-muted">
              {t(bi("Run locally with NumPy. No uploads or automatic credit.", "安装 NumPy 后在本地运行。不会上传或自动记为通过。"))}
            </p>
            <details>
              <summary>{t(bi("After your attempt", "独立尝试后查看"))}</summary>
              <a className="text-gold" download href={"/practice/" + s + "-reference.py"}>
                NumPy · {t(bi("Reference implementation", "参考实现"))}
              </a>
            </details>
          </section>
        ))}
      <Btn
        variant="outline"
        onClick={() => {
          if (confirm(t(bi("Clear only practice records?", "仅清除练习记录？")))) clear();
        }}
      >
        {t(bi("Clear practice progress", "清除练习进度"))}
      </Btn>
    </div>
  );
}
