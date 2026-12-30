"use client";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useMemo, useRef, useState, type PointerEvent as RPointerEvent } from "react";
import { forceCollide, forceLink, forceManyBody, forceSimulation, forceX, forceY, type SimulationLinkDatum, type SimulationNodeDatum } from "d3-force";
import { useT } from "@/i18n";
import { CONCEPTS, DOMAIN_LABELS, EDGES, RELATION_LABELS, getConcept, type Domain, type RelationType } from "@/data/knowledge-graph";
import { conceptImplStatus, edgeSentence, experimentsForConcept, neighbours, type ConceptImplStatus } from "@/data/knowledge-graph/status";
import {conceptHref} from "@/data/cpsc340/curriculum";
import { useProgress, type ConceptStatus } from "@/stores/progress";
import { Btn } from "@/components/controls";
import { ConceptPath } from "@/components/reasoning/ConceptPath";

interface N extends SimulationNodeDatum {
  id: string;
  domain: Domain;
}
type E = SimulationLinkDatum<N> & { type: RelationType };

const DOMAINS = Object.keys(DOMAIN_LABELS) as Domain[];
const RELATIONS = Object.keys(RELATION_LABELS) as RelationType[];
const DOMAIN_COLOR: Record<Domain, string> = {
  "linear-algebra": "var(--c2)",
  calculus: "var(--c5)",
  probability: "var(--c3)",
  optimization: "var(--gold)",
  "machine-learning": "var(--sage)",
  dynamics: "var(--ok)",
  information: "var(--ink)",
  quantum: "var(--ink-dim)",
};
const EDGE_STYLE: Record<RelationType, { dash?: string; width: number; opacity: number; arrow: boolean }> = {
  prerequisite: { width: 1.4, opacity: 0.75, arrow: true },
  "builds-on": { dash: "6 4", width: 1.2, opacity: 0.65, arrow: true },
  applies: { dash: "1.5 3.5", width: 1.4, opacity: 0.7, arrow: true },
  generalizes: { dash: "10 3", width: 1.6, opacity: 0.7, arrow: true },
  "special-case": { dash: "10 3 2 3", width: 1.3, opacity: 0.7, arrow: true },
  equivalent: { dash: "3 3", width: 2, opacity: 0.6, arrow: false },
  related: { dash: "1 6", width: 1, opacity: 0.45, arrow: false },
};
const STATUS_LABEL: Record<ConceptImplStatus, { en: string; zh: string }> = {
  implemented: { en: "Interactive module available", zh: "已有交互模块" },
  planned: { en: "Module planned", zh: "模块规划中" },
  reference: { en: "Definition only", zh: "仅有定义" },
};

/** Deterministic layout: d3-force's default random source is a fixed-seed LCG. */
function layout() {
  const centers: Record<Domain, [number, number]> = {
    "linear-algebra": [-320, -170],
    calculus: [-320, 190],
    probability: [0, 260],
    optimization: [40, -40],
    "machine-learning": [360, 40],
    dynamics: [20, -300],
    information: [380, 330],
    quantum: [-380, 400],
  };
  const nodes: N[] = CONCEPTS.map((c) => ({ id: c.id, domain: c.domain, x: centers[c.domain][0], y: centers[c.domain][1] }));
  const links: E[] = EDGES.map((e) => ({ source: e.source, target: e.target, type: e.type }));
  const sim = forceSimulation(nodes)
    .force("link", forceLink<N, E>(links).id((d) => d.id).distance((l) => (l.type === "related" ? 120 : 80)).strength((l) => (l.type === "related" ? 0.05 : 0.35)))
    .force("charge", forceManyBody().strength(-260))
    .force("collide", forceCollide(34))
    .force("x", forceX<N>((d) => centers[d.domain][0]).strength(0.12))
    .force("y", forceY<N>((d) => centers[d.domain][1]).strength(0.12))
    .stop();
  for (let i = 0; i < 400; i++) sim.tick();
  const pos = new Map(nodes.map((n) => [n.id, [n.x ?? 0, n.y ?? 0] as [number, number]]));
  const xs = nodes.map((n) => n.x ?? 0);
  const ys = nodes.map((n) => n.y ?? 0);
  const pad = 90;
  return { pos, box: [Math.min(...xs) - pad, Math.min(...ys) - pad, Math.max(...xs) - Math.min(...xs) + 2 * pad, Math.max(...ys) - Math.min(...ys) + 2 * pad] as [number, number, number, number] };
}

export function KnowledgeMap() {
  const t = useT();
  const params = useSearchParams();
  const focus = params.get("focus");
  const { pos, box } = useMemo(() => layout(), []);
  const [selected, setSelected] = useState<string | null>(focus && getConcept(focus) ? focus : null);
  const [query, setQuery] = useState("");
  const [domains, setDomains] = useState<Set<Domain>>(new Set(DOMAINS));
  const [relations, setRelations] = useState<Set<RelationType>>(new Set(RELATIONS));
  const [statusFilter, setStatusFilter] = useState<"all" | ConceptImplStatus | "understood" | "review">("all");
  const progress = useProgress((s) => s.concepts);
  const setStatus = useProgress((s) => s.setStatus);
  const [view, setView] = useState<[number, number, number, number]>(() => {
    const p = focus ? pos.get(focus) : undefined;
    return p ? [p[0] - box[2] / 4, p[1] - box[3] / 4, box[2] / 2, box[3] / 2] : box;
  });
  const drag = useRef<{ x: number; y: number; v: [number, number, number, number] } | null>(null);
  const svgRef = useRef<SVGSVGElement>(null);

  const q = query.trim().toLowerCase();
  const visible = (id: string) => {
    const c = getConcept(id)!;
    if (!domains.has(c.domain)) return false;
    if (statusFilter === "understood" || statusFilter === "review") return progress[id] === statusFilter;
    if (statusFilter !== "all" && conceptImplStatus(id) !== statusFilter) return false;
    return true;
  };
  const matches = (id: string) => {
    if (!q) return true;
    const c = getConcept(id)!;
    return [c.id, c.label.en, c.label.zh ?? "", c.definition.en].some((s) => s.toLowerCase().includes(q));
  };
  const near = useMemo(() => {
    if (!selected) return null;
    const s = new Set([selected]);
    for (const e of EDGES) {
      if (e.source === selected) s.add(e.target);
      if (e.target === selected) s.add(e.source);
    }
    return s;
  }, [selected]);
  const matchCount = CONCEPTS.filter((c) => visible(c.id) && matches(c.id)).length;

  const zoom = (f: number, cx?: number, cy?: number) =>
    setView(([x, y, w, h]) => {
      const nw = Math.min(box[2] * 2, Math.max(box[2] / 8, w * f));
      const nh = (nw / w) * h;
      const px = cx ?? x + w / 2;
      const py = cy ?? y + h / 2;
      return [px - ((px - x) * nw) / w, py - ((py - y) * nh) / h, nw, nh];
    });
  const toWorld = (clientX: number, clientY: number): [number, number] => {
    const r = svgRef.current!.getBoundingClientRect();
    const s = Math.max(view[2] / r.width, view[3] / r.height);
    const ox = view[0] + view[2] / 2 - (r.width * s) / 2;
    const oy = view[1] + view[3] / 2 - (r.height * s) / 2;
    return [ox + (clientX - r.left) * s, oy + (clientY - r.top) * s];
  };
  const onDown = (e: RPointerEvent<SVGSVGElement>) => {
    if ((e.target as Element).closest("[data-node]")) return;
    (e.currentTarget as Element).setPointerCapture(e.pointerId);
    drag.current = { x: e.clientX, y: e.clientY, v: view };
  };
  const onMove = (e: RPointerEvent<SVGSVGElement>) => {
    const d = drag.current;
    if (!d) return;
    const r = svgRef.current!.getBoundingClientRect();
    const s = Math.max(d.v[2] / r.width, d.v[3] / r.height);
    setView([d.v[0] - (e.clientX - d.x) * s, d.v[1] - (e.clientY - d.y) * s, d.v[2], d.v[3]]);
  };

  const sel = selected ? getConcept(selected) : null;
  const nb = selected ? neighbours(selected) : null;
  const toggleSet = <T,>(s: Set<T>, v: T) => {
    const n = new Set(s);
    if (n.has(v)) n.delete(v);
    else n.add(v);
    return n;
  };

  return (
    <div className="mx-auto grid max-w-[1800px] grid-cols-1 lg:grid-cols-[260px_minmax(0,1fr)_340px]">
      <aside className="space-y-5 border-line px-4 py-5 lg:border-r">
        <div>
          <h1 className="font-serif text-[28px] leading-tight text-ink">{t({ en: "Knowledge Map", zh: "知识图谱" })}</h1>
          <p className="mt-1 text-[12.5px] text-ink-dim">
            {t({ en: `${CONCEPTS.length} concepts, ${EDGES.length} typed relations. Drag to pan, scroll to zoom, click a concept.`, zh: `${CONCEPTS.length} 个概念，${EDGES.length} 条带类型的关系。拖动平移，滚轮缩放，点击概念。` })}
          </p>
        </div>
        <label className="block text-[12px] text-ink-dim">
          {t({ en: "Search", zh: "搜索" })}
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="eigen, 梯度, lasso…" className="mt-1 w-full rounded-sm border border-line bg-bg2 px-2 py-1.5 text-[13px] text-ink focus:border-line-strong" />
          {q && <span className="mt-1 block font-mono text-[11px] text-muted">{matchCount} {t({ en: "matches", zh: "个匹配" })}</span>}
        </label>
        <fieldset>
          <legend className="mb-1 font-mono text-[10.5px] uppercase tracking-[0.14em] text-muted">{t({ en: "Domains", zh: "领域" })}</legend>
          {DOMAINS.map((d) => (
            <label key={d} className="flex items-center gap-2 py-0.5 text-[12.5px] text-ink-dim">
              <input type="checkbox" checked={domains.has(d)} onChange={() => setDomains((s) => toggleSet(s, d))} />
              <span className="inline-block h-2.5 w-2.5 rounded-full" style={{ background: DOMAIN_COLOR[d] }} />
              {t(DOMAIN_LABELS[d])}
            </label>
          ))}
        </fieldset>
        <fieldset>
          <legend className="mb-1 font-mono text-[10.5px] uppercase tracking-[0.14em] text-muted">{t({ en: "Relations", zh: "关系" })}</legend>
          {RELATIONS.map((r) => (
            <label key={r} className="flex items-center gap-2 py-0.5 text-[12.5px] text-ink-dim">
              <input type="checkbox" checked={relations.has(r)} onChange={() => setRelations((s) => toggleSet(s, r))} />
              <svg width="34" height="8" aria-hidden>
                <line x1="1" y1="4" x2="33" y2="4" stroke="var(--ink-dim)" strokeWidth={EDGE_STYLE[r].width + 0.4} strokeDasharray={EDGE_STYLE[r].dash} />
              </svg>
              {t(RELATION_LABELS[r])}
            </label>
          ))}
        </fieldset>
        <label className="block text-[12px] text-ink-dim">
          {t({ en: "Status", zh: "状态" })}
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value as typeof statusFilter)} className="mt-1 w-full rounded-sm border border-line bg-bg2 px-2 py-1.5 text-[12.5px] text-ink">
            <option value="all">{t({ en: "All concepts", zh: "全部概念" })}</option>
            <option value="implemented">{t(STATUS_LABEL.implemented)}</option>
            <option value="planned">{t(STATUS_LABEL.planned)}</option>
            <option value="reference">{t(STATUS_LABEL.reference)}</option>
            <option value="understood">{t({ en: "Marked understood", zh: "已标记理解" })}</option>
            <option value="review">{t({ en: "Marked needs review", zh: "已标记需复习" })}</option>
          </select>
        </label>
        <div className="space-y-1 text-[11.5px] text-muted">
          <p>
            <span className="mr-1 inline-block h-2.5 w-2.5 rounded-full border-2 border-ink align-middle" /> {t({ en: "solid ring: interactive module", zh: "实心环：交互模块" })}
          </p>
          <p>
            <span className="mr-1 inline-block h-2.5 w-2.5 rounded-full border border-dashed border-ink-dim align-middle" /> {t({ en: "dashed ring: planned", zh: "虚线环：规划中" })}
          </p>
          <p>{t({ en: "Arrows point from the concept you need first.", zh: "箭头从需要先学的概念指出。" })}</p>
        </div>
      </aside>

      <div className="relative h-[70vh] border-line lg:h-[calc(100vh-56px)]">
        <svg
          ref={svgRef}
          className="h-full w-full cursor-grab touch-none select-none active:cursor-grabbing"
          viewBox={view.join(" ")}
          role="group"
          aria-label="Concept graph"
          onPointerDown={onDown}
          onPointerMove={onMove}
          onPointerUp={() => (drag.current = null)}
          onWheel={(e) => {
            const [wx, wy] = toWorld(e.clientX, e.clientY);
            zoom(e.deltaY > 0 ? 1.12 : 1 / 1.12, wx, wy);
          }}
          onClick={(e) => {
            if (!(e.target as Element).closest("[data-node]")) setSelected(null);
          }}
        >
          <defs>
            <marker id="km-arrow" viewBox="0 0 10 10" refX="10" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
              <path d="M0,0 L10,5 L0,10 z" fill="var(--ink-dim)" />
            </marker>
          </defs>
          {EDGES.map((e, i) => {
            if (!relations.has(e.type) || !visible(e.source) || !visible(e.target)) return null;
            const a = pos.get(e.source)!;
            const b = pos.get(e.target)!;
            const st = EDGE_STYLE[e.type];
            const dx = b[0] - a[0];
            const dy = b[1] - a[1];
            const L = Math.hypot(dx, dy) || 1;
            const r = 15;
            const hot = selected && (e.source === selected || e.target === selected);
            const dim = (selected && !hot) || (q && !(matches(e.source) && matches(e.target)));
            return (
              <line
                key={i}
                x1={a[0] + (dx / L) * r}
                y1={a[1] + (dy / L) * r}
                x2={b[0] - (dx / L) * (r + 2)}
                y2={b[1] - (dy / L) * (r + 2)}
                stroke={hot ? "var(--gold)" : "var(--ink-dim)"}
                strokeWidth={st.width * (hot ? 1.5 : 1)}
                strokeDasharray={st.dash}
                opacity={dim ? 0.1 : st.opacity}
                markerEnd={st.arrow ? "url(#km-arrow)" : undefined}
              >
                <title>{edgeSentence(e, "en")}</title>
              </line>
            );
          })}
          {CONCEPTS.map((c) => {
            if (!visible(c.id)) return null;
            const [x, y] = pos.get(c.id)!;
            const st = conceptImplStatus(c.id);
            const pr = progress[c.id] as ConceptStatus | undefined;
            const dim = (near && !near.has(c.id)) || (q && !matches(c.id));
            const isSel = selected === c.id;
            return (
              <g
                key={c.id}
                data-node
                transform={`translate(${x},${y})`}
                opacity={dim ? 0.18 : 1}
                className="cursor-pointer"
                tabIndex={0}
                role="button"
                aria-label={`${c.label.en}, ${STATUS_LABEL[st].en}`}
                onClick={() => setSelected(c.id)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    setSelected(c.id);
                  }
                }}
              >
                {isSel && <circle r={22} fill="none" stroke="var(--gold)" strokeWidth={1.5} />}
                <circle r={st === "implemented" ? 13 : 10} fill={DOMAIN_COLOR[c.domain]} fillOpacity={st === "reference" ? 0.35 : 0.85} stroke={st === "reference" ? "none" : "var(--ink)"} strokeWidth={st === "implemented" ? 2 : 1.2} strokeDasharray={st === "planned" ? "3 3" : undefined} />
                {pr === "understood" && <text y={4} textAnchor="middle" fontSize={12} fill="var(--bg)">✓</text>}
                {pr === "review" && <text y={4} textAnchor="middle" fontSize={12} fill="var(--bg)">?</text>}
                <text y={st === "implemented" ? 28 : 24} textAnchor="middle" fontSize={11.5} fill={isSel ? "var(--gold)" : "var(--ink)"} style={{ paintOrder: "stroke", stroke: "var(--bg)", strokeWidth: 3 }}>
                  {t(c.label)}
                </text>
              </g>
            );
          })}
        </svg>
        <div className="absolute bottom-3 left-3 flex gap-1 border border-line bg-surface/90">
          <Btn title={t({ en: "Zoom in", zh: "放大" })} onClick={() => zoom(1 / 1.3)}>+</Btn>
          <Btn title={t({ en: "Zoom out", zh: "缩小" })} onClick={() => zoom(1.3)}>−</Btn>
          <Btn title={t({ en: "Fit whole graph", zh: "显示全图" })} onClick={() => setView(box)}>{t({ en: "Fit", zh: "全图" })}</Btn>
        </div>
      </div>

      <aside className="border-line px-4 py-5 lg:max-h-[calc(100vh-56px)] lg:overflow-y-auto lg:border-l">
        {!sel || !nb ? (
          <p className="text-[13px] text-ink-dim">{t({ en: "Select a concept to see its definition, how it connects, and where to experiment with it.", zh: "选择一个概念，查看定义、关联以及可以实验的地方。" })}</p>
        ) : (
          <div className="space-y-5">
            <div>
              <div className="font-mono text-[10.5px] uppercase tracking-[0.14em]" style={{ color: DOMAIN_COLOR[sel.domain] }}>
                {t(DOMAIN_LABELS[sel.domain])}
              </div>
              <h2 className="mt-1 font-serif text-[24px] leading-tight text-ink">{t(sel.label)}</h2>
              <p className="mt-2 text-[13.5px] leading-relaxed text-ink">{t(sel.definition)}</p>
              <p className="mt-2 font-mono text-[11px] text-muted">{t(STATUS_LABEL[conceptImplStatus(sel.id)])}</p>
            </div>
            <div className="flex flex-wrap gap-2">
              {(["understood", "review"] as const).map((s) => (
                <Btn key={s} variant="outline" active={progress[sel.id] === s} onClick={() => setStatus(sel.id, progress[sel.id] === s ? "none" : s)}>
                  {progress[sel.id] === s ? "● " : "○ "}
                  {s === "understood" ? t({ en: "Understood", zh: "已理解" }) : t({ en: "Needs review", zh: "需复习" })}
                </Btn>
              ))}
            </div>
            {experimentsForConcept(sel.id).length > 0 && (
              <div>
                <h3 className="mb-1 font-mono text-[10.5px] uppercase tracking-[0.14em] text-muted">{t({ en: "Experiments", zh: "实验" })}</h3>
                <ul className="space-y-1">
                  {experimentsForConcept(sel.id).map((e) => (
                    <li key={e.id} className="text-[13px]">
                      {e.status === "available" ? (
                        <Link href={conceptHref(e.id,sel.id)} className="text-gold underline decoration-line-strong underline-offset-4">
                          {t(e.title)} →
                        </Link>
                      ) : (
                        <span className="text-ink-dim">
                          {t(e.title)} <span className="font-mono text-[10.5px] text-muted">({t({ en: "planned", zh: "规划中" })})</span>
                        </span>
                      )}
                    </li>
                  ))}
                </ul>
              </div>
            )}
            <ConceptPath key={sel.id} concept={sel.id} onSelect={setSelected} />
            {[
              { title: { en: "Prerequisites and origins", zh: "先修与来源" }, list: nb.incoming },
              { title: { en: "Applications and consequences", zh: "应用与延伸" }, list: nb.outgoing },
            ].map((g) =>
              g.list.length ? (
                <div key={g.title.en}>
                  <h3 className="mb-1 font-mono text-[10.5px] uppercase tracking-[0.14em] text-muted">{t(g.title)}</h3>
                  <ul className="space-y-1">
                    {g.list.map((e) => (
                      <li key={e.node.id + e.type} className="flex items-baseline justify-between gap-2 text-[13px]">
                        <span>
                          <button className="text-left text-ink hover:text-gold" onClick={() => setSelected(e.node.id)}>
                            {t(e.node.label)}
                          </button>
                          {e.condition && <span className="block text-[12px] leading-snug text-ink-dim">{t(e.condition)}</span>}
                        </span>
                        <span className="shrink-0 text-[11.5px] text-muted">{t(RELATION_LABELS[e.type])}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null,
            )}
          </div>
        )}
      </aside>
    </div>
  );
}
