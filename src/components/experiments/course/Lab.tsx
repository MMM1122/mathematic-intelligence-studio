"use client";
import { useState, type ReactNode } from "react";
import { useT, type L } from "@/i18n";
import { Workspace } from "@/components/studio/Workspace";
import { ExperimentControls, loadSavedParams, type PlaybackApi } from "@/components/studio/ExperimentControls";
import { getExperiment } from "@/data/experiment-registry";
import { bi, modes } from "@/data/cpsc340/curriculum";
import { topic, lessonFor } from "@/data/cpsc340/practice";
import { Section, Slider, Select } from "@/components/controls";
import { Tex } from "@/components/learning/Tex";
import { randomSeed } from "@/lib/math/random";
import { fmt } from "@/lib/math/numeric";
export { bi };
export const f = (n: number) => (Number.isInteger(n) ? String(n) : fmt(n, 4));
export const vec = (x: number[]) => x.map(f).join("  ");
export const savedIndex = (value: unknown, count: number, fallback = 0) =>
  typeof value === "number" && Number.isInteger(value) && value >= 0 && value < count ? value : fallback;
type Field = [number, number, number, number, L] | [number, L[], L];
type Params = Record<string, number>;
const seedField: Field = [7, -1e12, 1e12, 1, bi("Seed", "种子")];
export function useLab(key: string, fields: Record<string, Field>, random = true) {
  const [id, mode] = key.split(":");
  const meta = getExperiment(id)!,
    t = useT();
  const schema: Record<string, Field> = { ...fields, seed: seedField };
  function clean(raw?: Record<string, unknown>): Params {
    return Object.fromEntries(
      Object.entries(schema).map(([k, r]) => {
        const x = raw?.[k],
          v = typeof x === "number" && Number.isFinite(x) ? x : r[0];
        return [
          k,
          r.length === 3
            ? Number.isInteger(v) && r[1][v]
              ? v
              : r[0]
            : Math.max(r[1], Math.min(r[2], r[3] === 1 ? Math.round(v) : v)),
        ];
      }),
    );
  }
  const [saved] = useState(() => loadSavedParams<Record<string, unknown>>(id));
  const [p, update] = useState(() => clean(saved));
  const set = (patch: Params) =>
    update((prev) =>
      clean({ ...prev, ...(key === "convolutions:cnn" && !Object.hasOwn(patch, "steps") ? { steps: 0 } : {}), ...patch }),
    );
  const visible = (name: string) => {
    if (key === "kernels") return name === "sigma" ? p.kind === 2 : name === "degree" ? p.kind === 1 : true;
    if (key === "regression:robust" && ["base", "w"].includes(name)) return p.loss === 1;
    if (id === "ensembles")
      return name === "depth" ? p.kind !== 3 : name === "count" ? p.kind !== 0 : name === "eta" ? p.kind >= 3 : true;
    if (id === "factorization" && !mode && name === "lambda") return p.kind === 1;
    if (id === "outlier-detection" && name === "k") return p.metric === 2;
    if (key === "bayes-mle:map" && name === "t") return p.prior !== 0;
    return true;
  };
  const controls = Object.entries(fields)
    .filter(([k]) => visible(k))
    .map(([k, r]) =>
      r.length === 3 ? (
        <Select
          key={k}
          value={String(p[k])}
          label={t(r[2])}
          options={r[1].map((x, i) => ({ value: String(i), label: t(x) }))}
          onChange={(s) => set({ [k]: Number(s) })}
        />
      ) : (
        <Slider key={k} label={t(r[4])} min={r[1]} max={r[2]} step={r[3]} value={p[k]} onChange={(v) => set({ [k]: v })} />
      ),
    );

  return {
    p,
    set,
    meta,
    t,
    key,
    saved,
    controls,
    bar: (extra: object = {}, onReset?: () => void, playback?: PlaybackApi) => (
      <ExperimentControls
        experimentId={id}
        title={t(modes[key] ?? meta.title)}
        seed={random ? [p.seed, (seed) => set({ seed })] : undefined}
        onRandomize={random ? () => set({ seed: randomSeed() }) : undefined}
        onReset={() => {
          update(clean());
          onReset?.();
        }}
        playback={playback}
        getState={() => ({ ...p, ...extra, mode })}
      />
    ),
  };
}
export function Lab({
  lab,
  children,
  right,
  below,
  formula,
  rule,
  code,
  bar,
  mechanism,
}: {
  lab: ReturnType<typeof useLab>;
  children: ReactNode;
  right?: ReactNode;
  below?: ReactNode;
  formula: string;
  rule: L;
  code: string;
  bar?: ReactNode;
  mechanism?: L;
}) {
  const { meta, key, t, controls } = lab,
    l = topic(key)!,
    practice = lessonFor(key)!;
  return (
    <Workspace
      meta={{ ...meta, tagline: key === "classification:perceptron" ? practice.transfer : l.question }}
      target={key}
      centerClassName="p-4 space-y-4 text-sm text-ink-dim"
      center={children}
      controls={bar ?? lab.bar()}
      right={
        <>
          <Section title={t(modes[key] ?? meta.title)}>
            {controls.slice(0, 4)}
            {controls.length > 4 && (
              <details>
                <summary className="cursor-pointer text-sm text-gold">{t(bi("Advanced", "高级设置"))}</summary>
                <div className="space-y-3 pt-3">{controls.slice(4)}</div>
              </details>
            )}
          </Section>
          {right}
          <Section title={t(bi("Mechanism", "机制"))}>
            <div className="lab-scroll text-sm">
              <Tex display math={formula} />
            </div>
            <p className="text-[13px] leading-relaxed text-ink-dim">{t(rule)}</p>
          </Section>
        </>
      }
      below={below}
      learning={{
        intuition: l.question,
        mechanism: [l.skill, mechanism ?? rule],
        math: [{ title: l.title, tex: formula, text: rule }],
        code: [{ title: l.skill, python: code }],
        experiment: [{ kind: "failure", prompt: practice.transfer, answer: practice.evidence }],
      }}
    />
  );
}
export function Table({
  head,
  rows,
  onSelect,
  selected,
}: {
  head: string[];
  rows: ReactNode[][];
  onSelect?: (i: number) => void;
  selected?: number;
}) {
  return (
    <div className="lab-scroll max-h-72">
      <table className="lab-table">
        <thead className="sticky top-0 bg-bg2">
          <tr>
            {head.map((h, i) => (
              <th key={i}>{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i} aria-selected={i === selected} onClick={() => onSelect?.(i)}>
              {r.map((x, j) => (
                <td key={j}>
                  {onSelect && j === 0 ? <button onFocus={() => onSelect(i)}>{x}</button> : typeof x === "number" ? f(x) : x}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
export function Heat({
  M,
  i = -1,
  j = -1,
  choose,
  label,
  highlight,
}: {
  M: number[][];
  i?: number;
  j?: number;
  choose?: (i: number, j: number) => void;
  label: string;
  highlight?: (a: number, b: number) => boolean;
}) {
  const max = Math.max(1e-12, ...M.flat().map(Math.abs)),
    small = M[0].length <= 7;
  return (
    <figure className="min-w-0">
      <figcaption className="mb-2 text-xs text-muted">
        {label} · {M.length} × {M[0].length}
      </figcaption>
      <div className="grid w-full gap-px" style={{ gridTemplateColumns: `repeat(${M[0].length},minmax(0,1fr))` }}>
        {M.map((row, a) =>
          row.map((x, b) => {
            const active = (a === i && b === j) || highlight?.(a, b);
            const style = {
              background: `color-mix(in srgb,var(${x < 0 ? "--c3" : "--c2"}) ${Math.round(8 + (65 * Math.abs(x)) / max)}%,var(--bg))`,
              outline: active ? "2px solid var(--gold)" : undefined,
              zIndex: active ? 1 : 0,
            };
            const name = `${label} [${a},${b}] ≈ ${f(x)}`;
            const content = small ? <span className="bg-bg/80 px-0.5 text-[11px]">{+x.toPrecision(2)}</span> : null;
            const cls =
              "aspect-square flex items-center justify-center overflow-hidden font-mono text-ink focus-visible:ring-2 focus-visible:ring-gold";
            return choose ? (
              <button
                key={a + "-" + b}
                tabIndex={a === Math.max(i, 0) && b === Math.max(j, 0) ? 0 : -1}
                title={name}
                aria-label={name}
                className={cls}
                style={style}
                onFocus={() => choose(a, b)}
                onClick={() => choose(a, b)}
                onKeyDown={(e) => {
                  const offset: Record<string, number> = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -row.length, ArrowDown: row.length };
                  if (offset[e.key]) {
                    e.preventDefault();
                    (e.currentTarget.parentElement?.children[a * row.length + b + offset[e.key]] as HTMLElement)?.focus();
                  }
                }}
              >
                {content}
              </button>
            ) : (
              <span key={a + "-" + b} aria-label={name} className={cls} style={style} title={name}>
                {content}
              </span>
            );
          }),
        )}
      </div>
    </figure>
  );
}
export function Plot({
  X,
  Y = [],
  selected,
  select,
  score,
  range = [-3, 3, -2.5, 2.5],
  children,
  label,
  drag,
}: {
  X: number[][];
  Y?: number[];
  selected?: number;
  select?: (i: number) => void;
  score?: (x: [number, number]) => number;
  range?: number[];
  children?: ReactNode;
  label: string;
  drag?: (x: number, y: number) => void;
}) {
  const [a, b, c, d] = range,
    px = (x: number) => (500 * (x - a)) / (b - a),
    py = (y: number) => (340 * (d - y)) / (d - c);
  const colors = ["var(--c2)", "var(--gold)", "var(--c3)", "var(--c4)", "var(--c5)"];
  return (
    <svg
      viewBox="0 0 500 340"
      aria-label={label}
      className={"w-full bg-bg2 " + (drag ? "touch-none" : "")}
      onPointerDown={(e) => {
        if (drag) e.currentTarget.setPointerCapture(e.pointerId);
      }}
      onPointerMove={(e) => {
        if (!drag || !e.currentTarget.hasPointerCapture(e.pointerId)) return;
        const r = e.currentTarget.getBoundingClientRect();
        drag(a + ((e.clientX - r.left) / r.width) * (b - a), d - ((e.clientY - r.top) / r.height) * (d - c));
      }}
    >
      {score &&
        Array.from({ length: 50 * 34 }, (_, i) => {
          const x = i % 50,
            y = Math.floor(i / 50),
            k = score([a + ((x + 0.5) * (b - a)) / 50, d - ((y + 0.5) * (d - c)) / 34]);
          return <rect key={i} x={x * 10} y={y * 10} width={10.2} height={10.2} fill={colors[k]} opacity=".19" />;
        })}
      <path d={`M0 ${py(0)}H500 M${px(0)} 0V340`} stroke="var(--line-strong)" />
      {children}
      {X.map(([x, y], i) => {
        const k = Y[i] ?? 0,
          name = `${i} · (${f(x)}, ${f(y)}) · ${k}`;
        return (
          <g
            key={i}
            role={select ? "button" : undefined}
            tabIndex={select ? 0 : undefined}
            aria-label={name}
            onFocus={() => select?.(i)}
            onClick={() => select?.(i)}
            onKeyDown={(e) => {
              if (select && e.key.startsWith("Arrow")) {
                e.preventDefault();
                select(((selected ?? i) + (/Left|Up/.test(e.key) ? X.length - 1 : 1)) % X.length);
              }
            }}
            transform={`translate(${px(x)} ${py(y)})`}
            fill={colors[k % 5] ?? "var(--muted)"}
            stroke="var(--bg)"
            className={select ? "cursor-pointer" : ""}
          >
            <title>{name}</title>
            {i === selected && <circle r={12} stroke="var(--ink)" fill="none" strokeWidth={2} />}
            {k % 3 === 0 ? <circle r={5} /> : k % 3 === 1 ? <rect x={-5} y={-5} width={10} height={10} /> : <path d="M0 -7L6 5H-6Z" />}
          </g>
        );
      })}
    </svg>
  );
}
