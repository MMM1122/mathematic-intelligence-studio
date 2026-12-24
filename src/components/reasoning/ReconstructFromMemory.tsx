"use client";
import { useState } from "react";
import { useT, type L } from "@/i18n";
import { Btn, Note, Select } from "@/components/controls";
import { Tex } from "@/components/learning/Tex";
import { formulaParts } from "@/lib/reasoning/formula-parts";
import { stripTokens } from "@/lib/reasoning/format";
import { diffTex } from "@/lib/reasoning/tex-diff";
import { useSymbolFocus } from "./focus";

const KEYS: [string, string][] = [["a", "\\mathbf a"], ["b", "\\mathbf b"], ["·", "\\cdot"], ["x/y", "\\frac{}{}"], ["‖x‖", "\\|\\mathbf a\\|"], ["ᵀ", "^\\top"], ["²", "^2"], ["⁻¹", "^{-1}"], ["cos θ", "\\cos\\theta"], ["Σ", "\\sum_i"]];

/** Hide a formula, write it from memory, then compare. No automatic verdict on symbolic equivalence. */
export function ReconstructFromMemory({ formulas, hiding, onHide }: { formulas: { id: string; title: L; tex: string }[]; hiding: boolean; onHide: (v: boolean) => void }) {
  const t = useT();
  const { registry } = useSymbolFocus();
  const [picked, setPicked] = useState<string | null>(null);
  const [draft, setDraft] = useState("");
  const [done, setDone] = useState(false);
  const [ticks, setTicks] = useState<Record<string, boolean>>({});
  const f = formulas.find((x) => x.id === picked) ?? formulas[0];
  const plain = stripTokens(f.tex);
  const reset = () => {
    setDraft("");
    setDone(false);
    setTicks({});
  };
  if (!hiding)
    return (
      <div>
        <p className="text-[13px] leading-relaxed text-ink-dim">{t({ en: "Hide the formulas above and rebuild one from memory. Recall is harder than recognition, and it shows you what you really know.", zh: "隐藏上方公式，凭记忆重建其中一个。回忆比辨认更难，也更能检验真正掌握的内容。" })}</p>
        <div className="mt-2"><Btn variant="outline" onClick={() => { reset(); onHide(true); }}>{t({ en: "Reconstruct from memory", zh: "凭记忆重建公式" })}</Btn></div>
      </div>
    );
  return (
    <div className="space-y-3">
      <Select label={t({ en: "Formula", zh: "公式" })} value={f.id} options={formulas.map((x) => ({ value: x.id, label: t(x.title) }))} onChange={(v) => { setPicked(v); reset(); }} />
      <div className="flex flex-wrap gap-1">
        {KEYS.map(([k, tex]) => (
          <button key={k} type="button" disabled={done} onClick={() => setDraft((d) => d + (d && !d.endsWith(" ") ? " " : "") + tex)} className="border border-line px-2 py-1 font-serif text-[13px] text-ink-dim hover:text-ink">{k}</button>
        ))}
      </div>
      <label className="block text-[12.5px] text-ink-dim">
        {t({ en: "Your formula in LaTeX", zh: "用 LaTeX 写出公式" })}
        <textarea value={draft} readOnly={done} onChange={(e) => setDraft(e.target.value)} className="mt-1 h-16 w-full border border-line-strong bg-bg2 p-2 font-mono text-[13px] text-ink" />
      </label>
      {draft.trim() && <div className="overflow-x-auto border border-line px-3 py-2 text-ink"><Tex display math={draft} /></div>}
      {!done ? (
        <div className="flex gap-2">
          <Btn variant="solid" disabled={!draft.trim()} onClick={() => setDone(true)}>{t({ en: "Submit and reveal", zh: "提交并揭示" })}</Btn>
          <Btn onClick={() => onHide(false)}>{t({ en: "Stop", zh: "退出" })}</Btn>
        </div>
      ) : (
        <div className="step-in space-y-3">
          <div className="overflow-x-auto border border-line-strong px-3 py-2 text-ink"><div className="text-[11.5px] text-muted">{t({ en: "Original", zh: "原公式" })}</div><Tex display math={plain} /></div>
          <div className="text-[13px] leading-loose">
            <span className="text-muted">{t({ en: "Differences in writing: ", zh: "书写差异：" })}</span>
            {diffTex(plain, draft).map((d, i) => (
              <span key={i} className={`font-mono ${d.kind === "same" ? "text-ink-dim" : d.kind === "missing" ? "border-b-2 border-gold text-gold" : "text-danger line-through"}`}>{d.text} </span>
            ))}
            <p className="text-[12px] leading-relaxed text-muted">{t({ en: "Underlined: in the original only. Struck through: in yours only.", zh: "下划线：仅原公式有。删除线：仅你的公式有。" })}</p>
          </div>
          <Note>{t({ en: "This is a comparison of notation, not a verdict. A formula written differently can be mathematically equal, for example aᵀb and a·b. Judge the structure yourself:", zh: "这只比较书写形式，不是对错判定。写法不同的公式可以在数学上相等，例如 aᵀb 与 a·b。请自行检查结构：" })}</Note>
          <ul className="space-y-1">
            {formulaParts(f.tex).filter((p) => registry[p.id]).map((p) => (
              <li key={p.id}>
                <label className="flex items-center gap-2 text-[13px] text-ink-dim">
                  <input type="checkbox" className="accent-[var(--gold)]" checked={!!ticks[p.id]} onChange={() => setTicks((x) => ({ ...x, [p.id]: !x[p.id] }))} />
                  <Tex math={registry[p.id].tex} /> {t(registry[p.id].name)}
                </label>
              </li>
            ))}
          </ul>
          <div className="flex gap-2">
            <Btn variant="outline" onClick={reset}>{t({ en: "Try again", zh: "再试一次" })}</Btn>
            <Btn onClick={() => { reset(); onHide(false); }}>{t({ en: "Done", zh: "完成" })}</Btn>
          </div>
        </div>
      )}
    </div>
  );
}
