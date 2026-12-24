import katex from "katex";
import { stripTokens } from "./format";
import type { SymbolRegistry } from "./types";

export interface FormulaPart {
  id: string;
  /** Nesting depth: 0 for outermost tokens. */
  depth: number;
}

/** Tokens of a formula in reading order, first occurrence only. */
export function formulaParts(tex: string): FormulaPart[] {
  const out: FormulaPart[] = [];
  const stack: boolean[] = [];
  const re = /\\htmlData\{sym=([^}]*)\}\{|\\.|\{|\}/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(tex))) {
    if (m[1] !== undefined) {
      if (!out.some((p) => p.id === m![1])) out.push({ id: m[1], depth: stack.filter(Boolean).length });
      stack.push(true);
    } else if (m[0] === "{") stack.push(false);
    else if (m[0] === "}") stack.pop();
  }
  return out;
}

/**
 * KaTeX output with `data-sym` / `data-role` attributes on token spans, plus clean MathML
 * for assistive technology. `trust` is limited to \htmlData, and all input is authored in this repository.
 */
export function renderFormula(tex: string, registry: SymbolRegistry, display = true): string {
  const opts = { displayMode: display, throwOnError: false, strict: "ignore" as const };
  const visual = katex.renderToString(tex, { ...opts, output: "html", trust: (c) => c.command === "\\htmlData" });
  const mathml = katex.renderToString(stripTokens(tex), { ...opts, output: "mathml" });
  const math = /<math[\s\S]*<\/math>/.exec(mathml)?.[0] ?? "";
  const linked = visual.replace(/data-sym="([^"]*)"/g, (s, id: string) => (registry[id] ? `${s} data-role="${registry[id].role}"` : s));
  return `<span class="katex"><span class="katex-mathml">${math}</span></span>${linked}`;
}
