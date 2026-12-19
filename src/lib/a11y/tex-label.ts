/**
 * Turns a short LaTeX label (e.g. `\eta \text{ (learning rate)}`) into plain text that
 * screen readers can announce (`eta (learning rate)`). Used for form-control names where
 * the visible label is typeset with KaTeX.
 */
export function texToPlainText(tex: string): string {
  return tex
    .replace(/\\(?:text|operatorname|mathrm|mathbf|mathit)\s*\{([^{}]*)\}/g, "$1")
    .replace(/\\([A-Za-z]+)/g, " $1 ")
    .replace(/_\{([^{}]*)\}/g, " $1")
    .replace(/\^\{([^{}]*)\}/g, "^$1")
    .replace(/_([A-Za-z0-9])/g, " $1")
    .replace(/[{}]/g, "")
    .replace(/\\[,;:! ]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}
