"use client";
import Link from "next/link"
import { useState } from "react";
import { useT, type L } from "@/i18n";
import { Btn, Note, Segmented, Slider } from "@/components/controls";
import { Tex } from "@/components/learning/Tex";
import { COUNTEREXAMPLES, type Counterexample, type Params, type Verdict } from "@/data/reasoning/counterexamples";
import { useDiscoveries } from "@/stores/discoveries";
import { useScratchpad } from "@/stores/scratchpad";
import { DiscoveryNote } from "./DiscoveryNote";
import { MathScratchpad } from "./MathScratchpad";
import { SymbolFocusProvider } from "./focus";
import { VectorCanvas } from "./VectorCanvas";

const VERDICT: Record<Verdict, { label: L; tone: "ok" | "warn" | "info" }> = {
  agrees: { label: { en: "This case agrees with the claim. That does not prove it.", zh: "此例符合该命题，但这不构成证明。" }, tone: "ok" },
  fails: { label: { en: "Counterexample: the claim fails here.", zh: "反例：命题在此处不成立。" }, tone: "warn" },
  silent: { label: { en: "This case does not test the claim, because its hypothesis is not met.", zh: "此例未检验该命题，因为前提不满足。" }, tone: "info" },
};
const TITLE = "Counterexample Laboratory";

function Experiment({ c }: { c: Counterexample }) {
  const t = useT();
  const [p, setP] = useState<Params>(c.start);
  /** Who produced the current failing case. */
  const [shown, setShown] = useState(false);
  const [seen, setSeen] = useState(false);
  const discover = useDiscoveries((s) => s.discover);
  const add = useScratchpad((s) => s.add);
  const marked = useScratchpad((s) => s.entries.some((e) => e.kind === "counterexample" && e.title === c.claim.en));
  const r = c.evaluate(p);
  const change = (id: string, v: number) => {
    const d = c.params.find((x) => x.id === id)!;
    const next = { ...p, [id]: Math.min(d.max, Math.max(d.min, Math.round(v / d.step) * d.step)) };
    setP(next);
    setShown(false);
    if (c.evaluate(next).verdict === "fails") {
      setSeen(true);
      // the specific insight is the more interesting one when both apply
      if (c.discovery && (c.discovery !== "saddle" || next.p * next.q < 0)) discover(c.discovery);
      else discover("counterexample");
    }
  };
  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
      <div className="min-w-0">
        <SymbolFocusProvider registry={{}} values={{}}>
          <VectorCanvas className="h-[340px]" objects={c.scene(p)} extent={c.extent} ariaLabel={`${t(c.claim)} ${t(r.reading)}`} />
        </SymbolFocusProvider>
        <div className="mt-3 space-y-2">
          {c.params.map((d) => (
            <Slider key={d.id} label={t(d.label)} value={p[d.id]} min={d.min} max={d.max} step={d.step} onChange={(v) => change(d.id, v)} />
          ))}
        </div>
      </div>
      <div className="min-w-0 space-y-4 text-[14px] leading-relaxed text-ink-dim">
        <p className="text-[12.5px]">{c.status === "informal" ? t({ en: "Informal claim: a guess, not a theorem.", zh: "非正式说法：只是猜测，不是定理。" }) : t({ en: "Almost a theorem: one hypothesis has been left out.", zh: "接近定理：漏掉了一个假设。" })}</p>
        <div role="status" data-testid="verdict" data-verdict={r.verdict}><Note tone={VERDICT[r.verdict].tone}>{t(VERDICT[r.verdict].label)}</Note></div>
        <div className="space-y-1 overflow-x-auto text-ink">{r.lines.map((x, i) => <div key={i}><Tex math={x} /></div>)}</div>
        <p className="text-ink">{t(r.reading)}</p>
        <div className="flex flex-wrap gap-2">
          <Btn variant="outline" onClick={() => { setP(c.counter); setShown(true); setSeen(true); }}>{t({ en: "Show me a counterexample", zh: "给我看一个反例" })}</Btn>
          <Btn onClick={() => { setP(c.start); setShown(false); }}>{t({ en: "Start over", zh: "重新开始" })}</Btn>
          {r.verdict === "fails" && <Btn active={marked} disabled={marked} onClick={() => add({ workspace: "counterexamples", workspaceTitle: TITLE, kind: "counterexample", title: c.claim.en, body: `${c.corrected.en}`, state: p })}>{marked ? t({ en: "Bookmarked", zh: "已收藏" }) : t({ en: "Bookmark", zh: "收藏" })}</Btn>}
        </div>
        {!seen && <p className="text-[13px]">{t({ en: "Try the sliders first. Can you make the claim fail on your own?", zh: "先试试滑块。你能自己让命题失败吗？" })}</p>}
        {seen && (
          <div className="step-in space-y-3 border-t border-line pt-3">
            {!shown && r.verdict === "fails" && <p className="text-ok">{t({ en: "You found this one yourself.", zh: "这是你自己找到的。" })}</p>}
            <div><h4 className="text-[12.5px] text-muted">{t({ en: "Why it fails", zh: "为何失败" })}</h4><p>{t(c.failure)}</p></div>
            <div><h4 className="text-[12.5px] text-muted">{t({ en: "What was missing", zh: "缺少的假设" })}</h4><ul className="list-disc pl-5">{c.assumptions.map((a) => <li key={a.en}>{t(a)}</li>)}</ul></div>
            <div><h4 className="text-[12.5px] text-muted">{t({ en: "Corrected statement", zh: "修正后的命题" })}</h4><p className="text-ink">{t(c.corrected)}</p>{c.correctedTex && <div className="overflow-x-auto pt-1 text-ink"><Tex math={c.correctedTex} /></div>}</div>
          </div>
        )}
      </div>
    </div>
  );
}

function BreakTheorem({ c }: { c: Counterexample }) {
  const t = useT();
  const [pick, setPick] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const b = c.breakTheorem;
  return (
    <div className="max-w-3xl">
      <p className="font-serif text-[18px] leading-snug text-ink">{t(b.theorem)}</p>
      <fieldset disabled={open} className="mt-4 space-y-1">
        <legend className="mb-2 text-[13.5px] text-ink-dim">{t({ en: "Which change makes the statement false?", zh: "哪一项改动会使命题不成立？" })}</legend>
        {b.options.map((o) => (
          <label key={o.id} className={`flex cursor-pointer items-start gap-2 border px-3 py-2 text-[14px] ${pick === o.id ? "border-gold text-ink" : "border-line text-ink-dim hover:text-ink"}`}>
            <input type="radio" name={`break-${c.id}`} className="mt-1 accent-[var(--gold)]" checked={pick === o.id} onChange={() => setPick(o.id)} />
            <span>
              {t(o.text)}
              {open && <span className={`block text-[13px] ${o.breaks ? "text-danger" : "text-ink-dim"}`}>{o.breaks ? t({ en: "Breaks it. ", zh: "会破坏。" }) : t({ en: "Still true. ", zh: "仍然成立。" })}{t(o.why)}</span>}
            </span>
          </label>
        ))}
      </fieldset>
      <div className="mt-3">
        {!open ? <Btn variant="solid" disabled={!pick} onClick={() => setOpen(true)}>{t({ en: "Commit and reveal", zh: "提交并揭示" })}</Btn> : (
          <div className="space-y-2" role="status">
            <Note tone={b.options.find((o) => o.id === pick)?.breaks ? "ok" : "warn"}>{b.options.find((o) => o.id === pick)?.breaks ? t({ en: "Right: that assumption carries the theorem.", zh: "正确：定理依赖这一假设。" }) : t({ en: "The theorem survives that change. Read why below each option.", zh: "该改动不影响定理。请看各选项下的说明。" })}</Note>
            <Btn onClick={() => { setOpen(false); setPick(null); }}>{t({ en: "Try again", zh: "再试一次" })}</Btn>
          </div>
        )}
      </div>
    </div>
  );
}

export function CounterexampleLab() {
  const t = useT();
  const [mode, setMode] = useState<"explore" | "break">("explore");
  return (
    <main className="mx-auto w-full max-w-6xl px-4 pb-16 pt-10">
      <h1 className="font-serif text-[40px] leading-tight text-ink">{t({ en: TITLE, zh: "反例实验室" })}</h1>
      <p className="mt-3 max-w-2xl text-[15px] leading-relaxed text-ink-dim">{t({ en: "Knowing when a statement fails is part of knowing what it says. Each claim below sounds reasonable. Move the parameters until it breaks, then see which assumption it was missing.", zh: "知道命题何时失败，是理解命题的一部分。下面每个说法听起来都合理。调整参数直到它失败，再看缺少了哪个假设。" })}</p>
      <div className="mt-6"><Segmented ariaLabel={t({ en: "Laboratory mode", zh: "实验室模式" })} value={mode} onChange={setMode} options={[{ value: "explore", label: t({ en: "Find the counterexample", zh: "寻找反例" }) }, { value: "break", label: t({ en: "Break the Theorem", zh: "打破定理" }) }]} /></div>
      <Link className="mt-6 block border-y border-line py-4 font-serif text-xl text-gold" href="/machine-learning/pca?mode=quiet">{t({en:"PCA · Does keeping 99% of variance preserve labels?",zh:"低方差方向 · 保留 99% 方差就能保留标签吗？"})} →</Link>
      {COUNTEREXAMPLES.map((c) => (
        <section key={c.id} id={c.id} className="mt-10 scroll-mt-20 border-t border-line pt-6">
          <h2 className="mb-4 font-serif text-[23px] leading-snug text-ink">{mode === "explore" ? <>“{t(c.claim)}”</> : t({ en: "Theorem", zh: "定理" })}</h2>
          {mode === "explore" ? <Experiment c={c} /> : <BreakTheorem c={c} />}
        </section>
      ))}
      <section className="mt-12 border-t border-line pt-6">
        <h2 className="mb-4 font-serif text-[23px] text-ink">{t({ en: "Scratchpad and bookmarks", zh: "草稿与收藏" })}</h2>
        <MathScratchpad workspace="counterexamples" title={TITLE} />
      </section>
      <DiscoveryNote />
    </main>
  );
}
