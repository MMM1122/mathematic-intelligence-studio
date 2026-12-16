import { EXPERIMENTS, type ExperimentMeta } from "@/data/experiment-registry";
import { CONCEPTS, EDGES, type ConceptEdge, type ConceptNode } from "./index";

/**
 * Honest implementation status of a concept:
 * - implemented: at least one available experiment teaches it;
 * - planned: only planned modules mention it;
 * - reference: definition only, no interactive module yet.
 */
export type ConceptImplStatus = "implemented" | "planned" | "reference";

export function experimentsForConcept(id: string): ExperimentMeta[] {
  return EXPERIMENTS.filter((e) => e.concepts.includes(id));
}

export function conceptImplStatus(id: string): ConceptImplStatus {
  const ex = experimentsForConcept(id);
  if (ex.some((e) => e.status === "available")) return "implemented";
  if (ex.length) return "planned";
  return "reference";
}

export function neighbours(id: string): { incoming: (ConceptEdge & { node: ConceptNode })[]; outgoing: (ConceptEdge & { node: ConceptNode })[] } {
  const byId = new Map(CONCEPTS.map((c) => [c.id, c]));
  return {
    incoming: EDGES.filter((e) => e.target === id).map((e) => ({ ...e, node: byId.get(e.source)! })),
    outgoing: EDGES.filter((e) => e.source === id).map((e) => ({ ...e, node: byId.get(e.target)! })),
  };
}
