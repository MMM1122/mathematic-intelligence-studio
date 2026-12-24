/** Number formatting that separates exact decimals from rounded approximations. */
export interface Num {
  tex: string;
  text: string;
  /** True when the printed decimal equals the stored value (up to floating-point noise). */
  exact: boolean;
}

const trim = (s: string) => (s.includes(".") ? s.replace(/0+$/, "").replace(/\.$/, "") : s);

export function num(x: number, digits = 4): Num {
  if (!Number.isFinite(x)) return { tex: "\\text{undefined}", text: "undefined", exact: false };
  if (x === 0) return { tex: "0", text: "0", exact: true };
  const ax = Math.abs(x);
  if (ax >= 1e7 || ax < 10 ** -digits) {
    const [m, e] = x.toExponential(digits - 1).split("e");
    const exact = Math.abs(Number(`${m}e${e}`) - x) <= 1e-12 * ax;
    const mt = trim(m);
    const ex = String(Number(e));
    return { tex: `${mt}\\times 10^{${ex}}`, text: `${mt}×10^${ex}`.replace(/-/g, "−"), exact };
  }
  const s = trim(x.toFixed(digits));
  return { tex: s, text: s.replace("-", "−"), exact: Math.abs(Number(s) - x) <= 1e-12 * Math.max(1, ax) };
}

export const n = (x: number, digits?: number) => num(x, digits).tex;
/** Always parenthesised, as in (3)(2) + (2)(1). */
export const pn = (x: number, digits?: number) => `(${n(x, digits)})`;
/** Parenthesised only when negative, as in 6 + (-2). */
export const sn = (x: number, digits?: number) => (x < 0 ? pn(x, digits) : n(x, digits));

/** "=" when every printed number is exact, "≈" when any of them was rounded. */
export function rel(...xs: number[]): "=" | "\\approx" {
  return xs.every((x) => num(x).exact) ? "=" : "\\approx";
}

export function vecTex(v: readonly number[], digits?: number): string {
  return `(${v.map((x) => n(x, digits)).join(",\\, ")})`;
}
export function vecText(v: readonly number[], digits?: number): string {
  return `(${v.map((x) => num(x, digits).text).join(", ")})`;
}
export function matTex(M: readonly (readonly number[])[], digits = 4): string {
  return `\\begin{bmatrix} ${M.map((r) => r.map((x) => n(x, digits)).join(" & ")).join(" \\\\ ")} \\end{bmatrix}`;
}
/** Removes floating-point noise around zero, so 0.1 + 0.2 − 0.3 prints as 0. */
export const tidy = (x: number) => (Math.abs(x) < 1e-12 ? 0 : x);
export const degrees = (rad: number) => (rad * 180) / Math.PI;

/** Wrap TeX so InteractiveFormula can attach a symbol id to the rendered glyphs. */
export const tok = (id: string, tex: string) => `\\htmlData{sym=${id}}{${tex}}`;
/** Remove token wrappers, for plain display, comparison and export. */
export function stripTokens(tex: string): string {
  let out = "";
  let i = 0;
  const open = /^\\htmlData\{sym=[^}]*\}\{/;
  const stack: boolean[] = [];
  while (i < tex.length) {
    const m = open.exec(tex.slice(i));
    if (m) {
      stack.push(true);
      // keep a space so commands and following letters do not merge
      i += m[0].length;
      continue;
    }
    const ch = tex[i];
    if (ch === "\\" && i + 1 < tex.length) {
      out += ch + tex[i + 1];
      i += 2;
      continue;
    }
    if (ch === "{") stack.push(false);
    if (ch === "}") {
      const wrapped = stack.pop();
      if (wrapped) {
        if (/\\[A-Za-z]+$/.test(out) && /[A-Za-z]/.test(tex[i + 1] ?? "")) out += " ";
        i++;
        continue;
      }
    }
    out += ch;
    i++;
  }
  return out;
}
