import { CONCEPTS, EDGES, type ConceptEdge } from "@/data/knowledge-graph";

/** Relations that carry a learner forward. "Related" and "equivalent" links are not steps in a path. */
const FORWARD = new Set<ConceptEdge["type"]>(["prerequisite", "builds-on", "applies", "generalizes", "special-case"]);

const parents = new Map<string, ConceptEdge[]>();
for (const e of EDGES) if (FORWARD.has(e.type)) parents.set(e.target, [...(parents.get(e.target) ?? []), e]);

export interface ConceptRoute {
  /** From a foundational concept to the target. */
  ids: string[];
  edges: ConceptEdge[];
}

/**
 * Every simple route from a concept with no prerequisites to `target`, shortest first.
 * Search stops after `cap` routes; `capped` reports whether that happened.
 */
export function routesTo(target: string, cap = 400): { routes: ConceptRoute[]; capped: boolean } {
  const routes: ConceptRoute[] = [];
  let capped = false;
  // breadth-first, so a cap keeps the shortest routes
  let frontier: ConceptRoute[] = CONCEPTS.some((c) => c.id === target) ? [{ ids: [target], edges: [] }] : [];
  while (frontier.length && !capped) {
    const next: ConceptRoute[] = [];
    for (const r of frontier) {
      const ps = (parents.get(r.ids[0]) ?? []).filter((e) => !r.ids.includes(e.source));
      if (!ps.length) routes.push(r);
      for (const e of ps) next.push({ ids: [e.source, ...r.ids], edges: [e, ...r.edges] });
    }
    if (routes.length >= cap || next.length > cap * 10) capped = true;
    frontier = next;
  }
  const required = (r: ConceptRoute) => r.edges.filter((e) => e.type === "prerequisite").length / Math.max(1, r.edges.length);
  routes.sort((a, b) => a.ids.length - b.ids.length || required(b) - required(a));
  return { routes: routes.slice(0, cap), capped };
}

/** Everything the target rests on, directly or indirectly, through strict prerequisites. */
export function allPrerequisites(target: string): string[] {
  const seen = new Set<string>();
  const visit = (id: string) => {
    for (const e of parents.get(id) ?? []) if (e.type === "prerequisite" && !seen.has(e.source)) {
      seen.add(e.source);
      visit(e.source);
    }
  };
  visit(target);
  return [...seen];
}
