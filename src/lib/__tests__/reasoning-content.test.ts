import katex from "katex";
import { describe, expect, it } from "vitest";
import { basisDerivation, basisEquations, BASIS_FORMULAS, BASIS_SYMBOLS, basisValues, type BasisState } from "@/data/reasoning/basis";
import { DOT_CHALLENGES, PROJECTION_CHALLENGES } from "@/data/reasoning/challenges";
import { COUNTEREXAMPLES } from "@/data/reasoning/counterexamples";
import { DISCOVERIES } from "@/data/reasoning/discoveries";
import { DOT_DERIVATION_SYMBOLS, DOT_FORMULAS, DOT_PRESETS, DOT_SYMBOLS, dotDerivations, dotEquations, dotInterpretation, dotValues } from "@/data/reasoning/dot-product";
import { eigenDerivation, eigenEquations, EIGEN_FORMULAS, EIGEN_SYMBOLS, eigenValues } from "@/data/reasoning/eigen";
import { PROJECTION_FORMULAS, PROJECTION_PRESETS, PROJECTION_SYMBOLS, projectionDerivations, projectionEquations, projectionInterpretation, projectionValues, subspaceDerivation, subspaceEquations, SUBSPACE_SYMBOLS, subspaceValues } from "@/data/reasoning/projection";
import { RULES } from "@/data/reasoning/rules";
import { CONCEPTS, EDGES } from "@/data/knowledge-graph";
import type { M2, V2 } from "@/lib/linear-algebra/maps2d";
import { judge } from "@/lib/reasoning/challenge";
import { allPrerequisites, routesTo } from "@/lib/reasoning/concept-paths";
import { formulaParts, renderFormula } from "@/lib/reasoning/formula-parts";
import { entriesToMarkdown } from "@/lib/reasoning/notes-markdown";
import { toRows } from "@/lib/reasoning/research-log";
import { dotScene, projectionScene } from "@/lib/reasoning/scene";
import { projectOntoColumns } from "@/lib/reasoning/subspace";
import { diffTex } from "@/lib/reasoning/tex-diff";
import type { Derivation, EquationBlock, SymbolRegistry, SymbolValues } from "@/lib/reasoning/types";
import { analyzePair } from "@/lib/reasoning/vector-pair";

const PAIRS: [V2, V2][] = [
  [[3, 2], [2, 1]], [[-2, 3], [4, 1]], [[-1, 2], [4, 2]], [[1, 2], [-2, -4]], [[1, 2], [2, 4]],
  [[0, 0], [2, 1]], [[2, 1], [0, 0]], [[0, 0], [0, 0]], [[1e6, -1e6], [1e6, 1e6]], [[1e-9, 1e-9], [1e-9, 0]], [[1 / 3, Math.SQRT2], [Math.PI, -1 / 7]],
  ...[...DOT_PRESETS, ...PROJECTION_PRESETS].map((p): [V2, V2] => [p.pair.a, p.pair.b]),
];
const MATS: M2[] = [[[2, 1], [1, 1.5]], [[0, -1], [1, 0]], [[1, 1], [0, 1]], [[0, 0], [0, 0]], [[1, 2], [0.5, 1]], [[1, 0], [0, 1]], [[-3, 0.1], [0.2, 3]], [[0.1, 0.2], [0.15, 0.3]]];
const BASES: BasisState[] = [
  { b1: [1, 0.5], b2: [-0.5, 1], v: [2, 1.5] }, { b1: [1, 0.5], b2: [2, 1], v: [2, 1.5] }, { b1: [0, 0], b2: [0, 0], v: [0, 0] },
  { b1: [1, 0.5], b2: [1.1, 0.6], v: [2, 1.5] }, { b1: [0.1, 0.3], b2: [0.2, 0.6], v: [1, 1] },
];
const COLS: number[][][] = [[[2, 0, 0.5], [0, 2, 0.5]], [[1, 1, 0], [2, 2, 0]], [[0, 0, 0], [0, 0, 0]], [[0, 0, 0], [0, 1, 1]]];

/** Every formula must typeset, and nothing undefined may reach the page. */
const checkTex = (tex: string) => {
  // "\\text{ undefined}" is an authored statement; "\\text{undefined}" is what num() prints for a bad number
  expect(tex.replace("\\text{ undefined}", "")).not.toMatch(/NaN|Infinity|undefined|null/);
  katex.renderToString(tex, { throwOnError: true, strict: "ignore", trust: true });
};
const checkBlocks = (blocks: EquationBlock[]) => {
  for (const b of blocks) {
    expect(b.rows.length).toBeGreaterThan(1);
    for (const r of b.rows) {
      if (r.tex) checkTex(r.tex);
      if (r.text) expect(r.text.en + (r.text.zh ?? "")).not.toMatch(/NaN|Infinity|undefined\b.*\(|null/);
    }
  }
};
const checkValues = (v: SymbolValues, reg: SymbolRegistry) => {
  for (const id of Object.keys(reg)) {
    expect(v[id], `value for ${id}`).toBeDefined();
    if (v[id].kind === "value") checkTex(v[id].tex);
    else expect(v[id].reason.en.length).toBeGreaterThan(5);
  }
};
const checkDerivation = (d: Derivation, reg: SymbolRegistry) => {
  checkTex(d.start);
  expect(d.assumptions.length).toBeGreaterThan(0);
  for (const s of d.steps) {
    checkTex(s.tex);
    if (s.live && !d.blocked) checkTex(s.live);
    expect(RULES[s.rule], `rule ${s.rule}`).toBeDefined();
    expect(s.why.en.length).toBeGreaterThan(20);
    expect(s.why.zh).toBeTruthy();
    if (s.focus) expect(reg[s.focus], `focus ${s.focus}`).toBeDefined();
    for (const p of formulaParts(s.tex)) expect(reg[p.id], `token ${p.id} in ${d.id}/${s.id}`).toBeDefined();
  }
};

describe("generated mathematics is always printable", () => {
  it.each(PAIRS)("dot product and projection for a = %j, b = %j", (a, b) => {
    const q = analyzePair({ a, b });
    checkBlocks(dotEquations(q));
    checkValues(dotValues(q), DOT_SYMBOLS);
    for (const d of dotDerivations(q)) checkDerivation(d, { ...DOT_SYMBOLS, ...DOT_DERIVATION_SYMBOLS });
    expect(dotInterpretation(q).zh).toBeTruthy();
    for (const t of [0, 0.5, -1e6]) {
      checkValues(projectionValues(q, t), PROJECTION_SYMBOLS);
      for (const lens of ["geometry", "optimization", "matrix"] as const) checkBlocks(projectionEquations(q, t, lens));
    }
    for (const d of Object.values(projectionDerivations(q))) checkDerivation(d, PROJECTION_SYMBOLS);
    expect(projectionInterpretation(q).zh).toBeTruthy();
  });
  it.each(COLS)("subspace with columns %j and %j", (c1, c2) => {
    const cols = [c1, c2];
    const x = [1, 1.5, 3];
    const q = projectOntoColumns(c1.map((_, i) => [c1[i], c2[i]]), x);
    checkBlocks(subspaceEquations(cols, x, q));
    checkValues(subspaceValues(cols, x, q), SUBSPACE_SYMBOLS);
    checkDerivation(subspaceDerivation(q), SUBSPACE_SYMBOLS);
  });
  it.each(MATS.map((m) => [m]))("eigenvalues of %j", (m) => {
    checkBlocks(eigenEquations(m));
    checkValues(eigenValues(m), EIGEN_SYMBOLS);
    checkDerivation(eigenDerivation(m), EIGEN_SYMBOLS);
  });
  it.each(BASES.map((s) => [s]))("coordinates in the basis %j", (s) => {
    checkBlocks(basisEquations(s));
    checkValues(basisValues(s), BASIS_SYMBOLS);
    checkDerivation(basisDerivation(s), BASIS_SYMBOLS);
  });
  it("cites rules that typeset", () => Object.values(RULES).forEach((r) => checkTex(r.tex)));
});

describe("computed values in the extended lessons", () => {
  it("finds coordinates and reports dependence", () => {
    expect(basisValues(BASES[0]).c).toMatchObject({ kind: "value", tex: "(2.2,\\, 0.4)" });
    expect(basisValues(BASES[1]).c.kind).toBe("undefined");
    expect(basisDerivation(BASES[1]).blocked).toBeDefined();
  });
  it("reports eigenvalues, or that none are real", () => {
    expect(eigenValues([[3, 1], [0, 2]]).lambda).toMatchObject({ kind: "value", tex: "3,\\; 2" });
    expect(eigenValues(MATS[1]).lambda.kind).toBe("undefined");
    expect(eigenValues(MATS[5]).v.kind).toBe("undefined");
  });
});

describe("symbols are linked in both directions", () => {
  const sets: [string, SymbolRegistry, string[]][] = [
    ["dot", DOT_SYMBOLS, DOT_FORMULAS.map((f) => f.tex)],
    ["projection", PROJECTION_SYMBOLS, (["geometry", "optimization", "matrix"] as const).flatMap((l) => PROJECTION_FORMULAS[l].map((f) => f.tex))],
    ["subspace", SUBSPACE_SYMBOLS, PROJECTION_FORMULAS.subspace.map((f) => f.tex)],
    ["basis", BASIS_SYMBOLS, BASIS_FORMULAS.map((f) => f.tex)],
    ["eigen", EIGEN_SYMBOLS, EIGEN_FORMULAS.map((f) => f.tex)],
  ];
  it.each(sets)("%s registry is complete", (_, reg, formulas) => {
    for (const [id, d] of Object.entries(reg)) {
      expect(d.id).toBe(id);
      checkTex(d.tex);
      for (const r of d.related) expect(reg[r], `${id} → ${r}`).toBeDefined();
      for (const l of [d.name, d.definition, d.geometry]) expect(l.zh).toBeTruthy();
    }
    for (const f of formulas) {
      const parts = formulaParts(f);
      expect(parts.length).toBeGreaterThan(0);
      for (const p of parts) expect(reg[p.id], p.id).toBeDefined();
    }
  });
  it("every drawn object names a symbol, and that symbol lights it up", () => {
    const q = analyzePair({ a: [2, 3], b: [4, 1] });
    const scenes: [SymbolRegistry, ReturnType<typeof dotScene>][] = [
      [{ ...DOT_SYMBOLS, ...DOT_DERIVATION_SYMBOLS }, dotScene(q, { difference: true })],
      ...(["geometry", "optimization", "matrix"] as const).map((l): [SymbolRegistry, ReturnType<typeof dotScene>] => [PROJECTION_SYMBOLS, projectionScene(q, 0.5, l, 4)]),
    ];
    for (const [reg, scene] of scenes)
      for (const o of scene) {
        const s = reg[o.symbol ?? o.id];
        if (o.id === "theta" && !s) continue; // the angle is only a drawing aid in the projection lenses
        expect(s, o.id).toBeDefined();
        expect(s.objects, `${s.id} ↔ ${o.id}`).toContain(o.id);
      }
  });
  it("marks rendered glyphs with their symbol and role, and keeps MathML clean", () => {
    const html = renderFormula(DOT_FORMULAS[0].tex, DOT_SYMBOLS);
    expect(html).toContain('data-sym="a" data-role="a"');
    expect(html).toContain("<math");
    expect(html).not.toContain("katex-error");
  });
  it("reports nesting, so subexpressions can be selected", () => {
    const parts = formulaParts(PROJECTION_FORMULAS.geometry[0].tex);
    const depth = Object.fromEntries(parts.map((p) => [p.id, p.depth]));
    expect(depth.tstar).toBe(0);
    expect(depth.ab).toBe(1);
  });
});

describe("challenges", () => {
  const all = [...DOT_CHALLENGES, ...PROJECTION_CHALLENGES];
  it("have unique ids, hints and explanations in both languages", () => {
    for (const list of [DOT_CHALLENGES, PROJECTION_CHALLENGES]) expect(new Set(list.map((c) => c.id)).size).toBe(list.length);
    for (const c of all) for (const l of [c.prompt, c.hint, c.explain]) expect(l.en && l.zh, c.id).toBeTruthy();
  });
  it("accept the computed answer and reject another", () => {
    for (const c of all) {
      const q = analyzePair(c.setup ?? { a: [3, 2], b: [2, 1] });
      if (c.revealTex) checkTex(c.revealTex(q));
      if (c.kind === "choice") {
        const right = c.correct!(q);
        expect(c.options!.map((o) => o.id), c.id).toContain(right);
        expect(judge(c, q, { choice: right })).toBe("correct");
        expect(judge(c, q, { choice: c.options!.find((o) => o.id !== right)!.id })).toBe("incorrect");
      } else if (c.kind === "number") {
        const x = c.number!(q)!;
        expect(judge(c, q, { number: x })).toBe("correct");
        expect(judge(c, q, { number: x + 1 })).toBe("incorrect");
        expect(judge(c, q, { number: NaN })).toBe("incorrect");
      } else if (c.kind === "vector") {
        const v = c.vector!(q)!;
        expect(judge(c, q, { vector: v })).toBe("correct");
        expect(judge(c, q, { vector: [v[0] + 0.15 * q.na, v[1]] })).toBe("close");
        expect(judge(c, q, { vector: [v[0] + q.na, v[1]] })).toBe("incorrect");
      } else if (c.kind === "explain") {
        expect(c.checklist!.length).toBeGreaterThan(1);
        expect(judge(c, q, {})).toBe("self");
      } else expect(judge(c, q, {}), `${c.id} must not start solved`).toBe("incorrect");
    }
  });
});

describe("counterexamples", () => {
  it.each(COUNTEREXAMPLES.map((c) => [c.id, c] as const))("%s starts plausible and really fails", (_, c) => {
    expect(c.evaluate(c.start).verdict).not.toBe("fails");
    expect(c.evaluate(c.counter).verdict).toBe("fails");
    expect(c.breakTheorem.options.some((o) => o.breaks)).toBe(true);
    expect(c.breakTheorem.options.some((o) => !o.breaks)).toBe(true);
    for (const p of c.params) for (const s of [c.start, c.counter]) {
      expect(s[p.id]).toBeGreaterThanOrEqual(p.min);
      expect(s[p.id]).toBeLessThanOrEqual(p.max);
    }
    if (c.correctedTex) checkTex(c.correctedTex);
    if (c.discovery) expect(DISCOVERIES[c.discovery]).toBeDefined();
  });
  it("stay finite at every corner of their parameter ranges", () => {
    for (const c of COUNTEREXAMPLES)
      for (let mask = 0; mask < 1 << c.params.length; mask++) {
        const p = Object.fromEntries(c.params.map((x, i) => [x.id, mask & (1 << i) ? x.max : x.min]));
        c.evaluate(p).lines.forEach(checkTex);
        expect(JSON.stringify(c.scene(p))).not.toContain("null");
      }
  });
});

describe("concept relationships", () => {
  it("name known concepts and never repeat", () => {
    const ids = new Set(CONCEPTS.map((c) => c.id));
    const seen = new Set<string>();
    for (const e of EDGES) {
      expect(ids.has(e.source) && ids.has(e.target)).toBe(true);
      const k = `${e.source}>${e.target}`;
      expect(seen.has(k), k).toBe(false);
      seen.add(k);
      if (e.type === "equivalent") expect(e.condition, k).toBeDefined();
    }
  });
  it("trace a concept back to its foundations", () => {
    const { routes } = routesTo("linear-regression");
    expect(routes.length).toBeGreaterThan(1);
    for (const r of routes) {
      expect(r.ids.at(-1)).toBe("linear-regression");
      expect(r.edges.length).toBe(r.ids.length - 1);
      r.edges.forEach((e, i) => expect([e.source, e.target]).toEqual([r.ids[i], r.ids[i + 1]]));
    }
    expect(allPrerequisites("projection")).toContain("dot-product");
    expect(routesTo("no-such-concept").routes).toEqual([]);
  });
});

describe("notes, recall and research records", () => {
  it("compares written formulas without claiming equivalence", () => {
    expect(diffTex("\\mathbf{a} \\cdot b", "a\\cdot b").every((d) => d.kind === "same")).toBe(true);
    expect(diffTex("a + b", "a").filter((d) => d.kind === "missing").map((d) => d.text)).toEqual(["+", "b"]);
    expect(diffTex("a", "a + b").filter((d) => d.kind === "extra").length).toBe(2);
  });
  it("exports notes with their LaTeX and parameters", () => {
    const md = entriesToMarkdown([{ id: "1", createdAt: "2026-01-01", workspace: "dot-product", workspaceTitle: "Dot Product", kind: "configuration", body: "$a\\cdot b$", state: { a: [1, 2] } }], "2026-01-02");
    expect(md).toContain("## Dot Product");
    expect(md).toContain("$a\\cdot b$");
    expect(md).toContain('"a"');
  });
  it("leaves unscored answers blank instead of counting them as wrong", () => {
    const base = { sessionId: "s", condition: "A" as const, module: "m", taskId: "t", taskKind: "conceptual" as const, selfRated: true, responseTimeMs: 10.4, hints: 0, derivationSteps: 0, interactions: 0 };
    expect(toRows([{ ...base, correct: null }])[0]).toMatchObject({ correct: "", response_time_ms: 10 });
    expect(toRows([{ ...base, correct: false }])[0].correct).toBe(false);
  });
});
