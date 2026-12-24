"use client";
import { useEffect, useMemo, useRef, type MouseEvent, type PointerEvent } from "react";
import { useT } from "@/i18n";
import { Tex } from "@/components/learning/Tex";
import { formulaParts, renderFormula } from "@/lib/reasoning/formula-parts";
import { useSymbolFocus } from "./focus";
import { ROLE_VAR } from "./roles";

const symOf = (t: EventTarget | null) => (t as Element | null)?.closest?.("[data-sym]") ?? null;

/**
 * A formula whose symbols are linked to the visualization. Pointer users hover and click the glyphs;
 * clicking a selected symbol again selects the subexpression around it. Keyboard and screen-reader
 * users get the same actions from the FormulaParts buttons, because KaTeX glyph spans are not focusable.
 */
export function InteractiveFormula({ tex, annotated = false, main = false }: { tex: string; annotated?: boolean; main?: boolean }) {
  const { registry, hover, active, selected, setHover, select } = useSymbolFocus();
  const ref = useRef<HTMLDivElement>(null);
  const html = useMemo(() => renderFormula(tex, registry), [tex, registry]);

  useEffect(() => {
    ref.current?.querySelectorAll("[data-sym]").forEach((el) => {
      const id = el.getAttribute("data-sym");
      el.classList.toggle("is-active", id === active);
      el.classList.toggle("is-hover", id === hover && id !== active);
    });
  }, [html, active, hover]);

  const over = (e: PointerEvent) => setHover(symOf(e.target)?.getAttribute("data-sym") ?? null);
  const click = (e: MouseEvent) => {
    let el = symOf(e.target);
    if (!el) return;
    if (el.getAttribute("data-sym") === selected) el = symOf(el.parentElement) ?? el;
    select(el.getAttribute("data-sym"));
  };
  return (
    <div
      ref={ref}
      className={`formula overflow-x-auto overflow-y-hidden py-1 ${main ? "formula-main" : ""}`}
      data-annotated={annotated}
      onPointerOver={over}
      onPointerLeave={() => setHover(null)}
      onClick={click}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}

/** One selectable symbol or subexpression, as a real button. */
export function FormulaToken({ id, depth = 0 }: { id: string; depth?: number }) {
  const t = useT();
  const { registry, active, selected, setHover, select } = useSymbolFocus();
  const def = registry[id];
  if (!def) return null;
  const on = active === id;
  return (
    <button
      type="button"
      aria-pressed={selected === id}
      onClick={() => select(selected === id ? null : id)}
      onPointerEnter={() => setHover(id)}
      onPointerLeave={() => setHover(null)}
      onFocus={() => setHover(id)}
      onBlur={() => setHover(null)}
      className={`flex items-center gap-2 border-l-2 py-0.5 pl-2 pr-2 text-left text-[12px] ${on ? "bg-surface2 text-ink" : "text-ink-dim hover:text-ink"}`}
      style={{ borderColor: ROLE_VAR[def.role], marginLeft: depth * 10 }}
    >
      <Tex math={def.tex} />
      <span>{t(def.name)}</span>
    </button>
  );
}

/** Keyboard-accessible outline of a formula: every symbol and subexpression, indented by nesting. */
export function FormulaParts({ tex }: { tex: string }) {
  const parts = useMemo(() => formulaParts(tex), [tex]);
  return (
    <div className="mt-1 flex flex-wrap gap-x-1 gap-y-1">
      {parts.map((p) => (
        <FormulaToken key={p.id} id={p.id} />
      ))}
    </div>
  );
}
