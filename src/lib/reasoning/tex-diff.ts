/**
 * Token-level comparison of two LaTeX strings. This compares how formulas are written,
 * not whether they are mathematically equal, and the interface says so.
 */
export interface DiffPart {
  text: string;
  kind: "same" | "missing" | "extra";
}

const IGNORED = new Set(["\\,", "\\;", "\\:", "\\!", "\\ ", "\\left", "\\right", "\\quad", "\\qquad", "\\displaystyle", "\\bigl", "\\bigr", "\\big", "\\mathbf", "\\vec", "\\boldsymbol", "\\bm", "\\mathrm", "\\text"]);

export function texTokens(tex: string): string[] {
  const src = tex.replace(/\\dfrac|\\tfrac/g, "\\frac").replace(/\\lVert|\\rVert|\\Vert/g, "\\|").replace(/\\ast\b/g, "*").replace(/\\intercal\b|\\mathsf\{T\}/g, "\\top").replace(/\^\{?T\}?/g, "^\\top");
  const raw = (src.match(/\\[A-Za-z]+|\\.|[^\s]/g) ?? []).filter((x) => !IGNORED.has(x));
  // drop braces around a single token: {a} → a
  const out: string[] = [];
  for (let i = 0; i < raw.length; i++) {
    if (raw[i] === "{" && raw[i + 2] === "}") {
      out.push(raw[i + 1]);
      i += 2;
    } else out.push(raw[i]);
  }
  return out;
}

export function diffTex(expected: string, given: string): DiffPart[] {
  const a = texTokens(expected);
  const b = texTokens(given);
  const L = Array.from({ length: a.length + 1 }, () => new Array<number>(b.length + 1).fill(0));
  for (let i = a.length - 1; i >= 0; i--) for (let j = b.length - 1; j >= 0; j--) L[i][j] = a[i] === b[j] ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
  const out: DiffPart[] = [];
  let i = 0;
  let j = 0;
  while (i < a.length || j < b.length) {
    if (i < a.length && j < b.length && a[i] === b[j]) {
      out.push({ text: a[i++], kind: "same" });
      j++;
    } else if (j >= b.length || (i < a.length && L[i + 1][j] >= L[i][j + 1])) out.push({ text: a[i++], kind: "missing" });
    else out.push({ text: b[j++], kind: "extra" });
  }
  return out;
}
