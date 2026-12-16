import { describe, expect, it } from "vitest";
import { CONCEPTS, EDGES } from "@/data/knowledge-graph";
import { conceptImplStatus } from "@/data/knowledge-graph/status";
import { EXPERIMENTS } from "@/data/experiment-registry";
import { CPSC340_PATH } from "@/data/learning-path";

const ids = new Set(CONCEPTS.map((c) => c.id));

describe("knowledge graph and registry integrity", () => {
  it("concept ids are unique", () => {
    expect(ids.size).toBe(CONCEPTS.length);
  });
  it("every edge references existing concepts and is not a self-loop", () => {
    for (const e of EDGES) {
      expect(ids.has(e.source), e.source).toBe(true);
      expect(ids.has(e.target), e.target).toBe(true);
      expect(e.source).not.toBe(e.target);
    }
  });
  it("prerequisite edges form a DAG", () => {
    const pre = EDGES.filter((e) => e.type === "prerequisite");
    const state = new Map<string, number>();
    const visit = (n: string): boolean => {
      if (state.get(n) === 1) return false;
      if (state.get(n) === 2) return true;
      state.set(n, 1);
      for (const e of pre) if (e.source === n && !visit(e.target)) return false;
      state.set(n, 2);
      return true;
    };
    for (const c of CONCEPTS) expect(visit(c.id), c.id).toBe(true);
  });
  it("experiments reference known concepts and unique ids", () => {
    expect(new Set(EXPERIMENTS.map((e) => e.id)).size).toBe(EXPERIMENTS.length);
    for (const ex of EXPERIMENTS) for (const c of [...ex.concepts, ...ex.prerequisites]) expect(ids.has(c), `${ex.id}:${c}`).toBe(true);
  });
  it("learning path concepts exist and linked experiments exist", () => {
    const exIds = new Set(EXPERIMENTS.map((e) => e.id));
    for (const st of CPSC340_PATH) for (const c of st.concepts) {
      expect(ids.has(c.id), c.id).toBe(true);
      if (c.experiment) expect(exIds.has(c.experiment), c.experiment).toBe(true);
    }
  });
  it("status: gradient descent implemented, everything classified", () => {
    expect(conceptImplStatus("gradient-descent")).toBe("implemented");
    for (const c of CONCEPTS) expect(["implemented", "planned", "reference"]).toContain(conceptImplStatus(c.id));
  });
});
