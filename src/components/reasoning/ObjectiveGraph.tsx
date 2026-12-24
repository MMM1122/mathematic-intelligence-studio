"use client";
import { useRef } from "react";
import { useT } from "@/i18n";
import { Btn, Slider } from "@/components/controls";
import { num } from "@/lib/reasoning/format";
import { objectiveAt, type PairAnalysis } from "@/lib/reasoning/vector-pair";
import { useSymbolFocus } from "./focus";

const W = 560;
const H = 190;
const PAD = { l: 44, r: 14, t: 14, b: 26 };

/** f(t) = ‖a − tb‖² with its tangent and minimum, sharing t with the vector canvas. */
export function ObjectiveGraph({ q, t: tv, onT }: { q: PairAnalysis; t: number; onT: (t: number) => void }) {
  const t = useT();
  const { active, setHover, select } = useSymbolFocus();
  const svg = useRef<SVGSVGElement>(null);
  if (q.tStar === null) return <p className="border-b border-line px-4 py-3 text-[13.5px] text-danger">{t({ en: "b = 0: the candidate point never moves, so f is constant and has no unique minimum.", zh: "b = 0：候选点不动，f 为常数，没有唯一最小点。" })}</p>;
  const half = Math.max(1.5, (1.3 * q.na) / q.nb);
  const c = Number(q.tStar.toPrecision(3));
  const t0 = c - half;
  const t1 = c + half;
  const f = (x: number) => objectiveAt(q, x).f;
  const top = Math.max(f(t0), f(t1)) * 1.05 || 1;
  const X = (x: number) => PAD.l + ((x - t0) / (t1 - t0)) * (W - PAD.l - PAD.r);
  const Y = (y: number) => H - PAD.b - (y / top) * (H - PAD.t - PAD.b);
  const path = Array.from({ length: 81 }, (_, i) => t0 + ((t1 - t0) * i) / 80).map((x, i) => `${i ? "L" : "M"}${X(x).toFixed(2)},${Y(f(x)).toFixed(2)}`).join("");
  const o = objectiveAt(q, tv);
  const inside = tv >= t0 && tv <= t1;
  const span = half * 0.35;
  const move = (e: React.PointerEvent) => {
    const r = svg.current?.getBoundingClientRect();
    if (!r) return;
    const x = t0 + (((e.clientX - r.left) / r.width) * W - PAD.l) / (W - PAD.l - PAD.r) * (t1 - t0);
    onT(Number(Math.min(t1, Math.max(t0, x)).toFixed(3)));
  };
  const hot = (id: string) => (active === id ? 3.4 : 2);
  const min = f(q.tStar);
  return (
    <figure className="border-b border-line px-4 py-3">
      <svg ref={svg} viewBox={`0 0 ${W} ${H}`} className="mx-auto block max-h-[190px] w-full touch-none" role="img" aria-label={t({ en: `Parabola of squared distance f(t). At t = ${num(tv, 3).text}, f = ${num(o.f, 3).text} and the slope is ${num(o.d, 3).text}. The minimum is at t = ${num(q.tStar, 3).text}.`, zh: `距离平方 f(t) 的抛物线。t = ${num(tv, 3).text} 时 f = ${num(o.f, 3).text}，斜率 ${num(o.d, 3).text}。最小点在 t = ${num(q.tStar, 3).text}。` })}
        onPointerDown={(e) => { e.currentTarget.setPointerCapture?.(e.pointerId); move(e); }}
        onPointerMove={(e) => { if (e.buttons) move(e); }}>
        <line x1={PAD.l} x2={W - PAD.r} y1={Y(0)} y2={Y(0)} stroke="var(--line-strong)" />
        <line x1={PAD.l} x2={PAD.l} y1={PAD.t} y2={Y(0)} stroke="var(--line-strong)" />
        <text x={PAD.l - 6} y={Y(0) + 4} textAnchor="end" fontSize="11" fill="var(--muted)">0</text>
        <text x={PAD.l - 6} y={PAD.t + 6} textAnchor="end" fontSize="11" fill="var(--muted)">{num(top, 1).text}</text>
        <text x={PAD.l} y={H - 8} fontSize="11" fill="var(--muted)">{num(t0, 2).text}</text>
        <text x={W - PAD.r} y={H - 8} textAnchor="end" fontSize="11" fill="var(--muted)">t = {num(t1, 2).text}</text>
        <path d={path} fill="none" stroke="var(--sem-transform)" strokeWidth={hot("f")} onPointerEnter={() => setHover("f")} onPointerLeave={() => setHover(null)} onClick={() => select("f")} />
        <line x1={X(q.tStar)} x2={X(q.tStar)} y1={Y(min)} y2={Y(0)} stroke="var(--sem-projection)" strokeDasharray="4 4" strokeWidth={hot("tstar")} />
        <circle cx={X(q.tStar)} cy={Y(min)} r={active === "tstar" ? 7 : 5} fill="var(--sem-projection)" onPointerEnter={() => setHover("tstar")} onPointerLeave={() => setHover(null)} />
        <text x={X(q.tStar)} y={H - 8} textAnchor="middle" fontSize="12" fill="var(--sem-projection)">t* = {num(q.tStar, 3).text}</text>
        {inside && (
          <>
            <line x1={X(tv - span)} x2={X(tv + span)} y1={Y(o.f - o.d * span)} y2={Y(o.f + o.d * span)} stroke="var(--gold)" strokeWidth={hot("df")} strokeDasharray="8 4" onPointerEnter={() => setHover("df")} onPointerLeave={() => setHover(null)} />
            <circle cx={X(tv)} cy={Y(o.f)} r={7} fill="var(--bg)" stroke="var(--sem-transform)" strokeWidth={3} />
          </>
        )}
      </svg>
      <figcaption className="mt-1 flex flex-wrap items-center gap-x-5 gap-y-1 text-[12.5px] text-ink-dim">
        <span>f(t) = <span className="font-mono text-ink">{num(o.f, 3).text}</span></span>
        <span>{t({ en: "slope", zh: "斜率" })} f′(t) = <span className="font-mono text-ink">{num(o.d, 3).text}</span></span>
        <Btn variant="outline" onClick={() => onT(q.tStar!)}>{t({ en: "Go to the minimum", zh: "移到最小点" })}</Btn>
      </figcaption>
      <Slider label="t" value={inside ? tv : Math.min(t1, Math.max(t0, tv))} min={Number(t0.toFixed(3))} max={Number(t1.toFixed(3))} step={0.01} onChange={onT} />
    </figure>
  );
}
