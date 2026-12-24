export type NoteKind = "note" | "derivation" | "question" | "configuration" | "counterexample";

export interface ScratchEntry {
  id: string;
  createdAt: string;
  /** Workspace the entry was written in. */
  workspace: string;
  workspaceTitle: string;
  kind: NoteKind;
  title?: string;
  /** Plain text with inline $…$ or display $$…$$ LaTeX. */
  body: string;
  /** Exact parameters, for saved configurations. */
  state?: Record<string, unknown>;
}

const HEADINGS: Record<NoteKind, string> = {
  note: "Notes",
  derivation: "Personal derivations",
  question: "Questions",
  configuration: "Saved configurations",
  counterexample: "Bookmarked counterexamples",
};

/** Markdown export. LaTeX is kept as written, so it renders in any Markdown viewer with math support. */
export function entriesToMarkdown(entries: ScratchEntry[], exportedAt: string): string {
  const out = ["# Math in Motion — scratchpad", "", `Exported ${exportedAt}`, ""];
  const spaces = Array.from(new Set(entries.map((e) => e.workspace)));
  for (const w of spaces) {
    const mine = entries.filter((e) => e.workspace === w);
    out.push(`## ${mine[0].workspaceTitle}`, "");
    for (const k of Object.keys(HEADINGS) as NoteKind[]) {
      const list = mine.filter((e) => e.kind === k);
      if (!list.length) continue;
      out.push(`### ${HEADINGS[k]}`, "");
      for (const e of list) {
        if (e.title) out.push(`**${e.title}**`, "");
        if (e.body) out.push(e.body, "");
        if (e.state) out.push("```json", JSON.stringify(e.state, null, 2), "```", "");
        out.push(`_${e.createdAt}_`, "");
      }
    }
  }
  return out.join("\n");
}
