"use client";
import { useT, type L } from "@/i18n";
import { Btn, Slider } from "@/components/controls";
import { degrees } from "@/lib/reasoning/format";
import { normalize2, withAngle, withMagnitude, type PairAnalysis } from "@/lib/reasoning/vector-pair";
import type { Preset } from "@/data/reasoning/dot-product";
import type { V2 } from "@/lib/linear-algebra/maps2d";
import type { VectorName } from "@/stores/vector-pair";
import { NumberField } from "./NumberField";
import { ROLE_VAR } from "./roles";

/** Components, lengths, angle, locks and presets for the shared pair (a, b). */
export function VectorControls({ q, locked, onSet, onLock, presets, onPreset, showMeasures }: { q: PairAnalysis; locked: VectorName | null; onSet: (w: VectorName, v: V2) => void; onLock: (w: VectorName | null) => void; presets: Preset[]; onPreset: (p: Preset) => void; showMeasures: boolean }) {
  const t = useT();
  const note = presets.find((p) => p.pair.a.every((x, i) => x === q.a[i]) && p.pair.b.every((x, i) => x === q.b[i]));
  // the angle slider turns whichever vector is free
  const mover: VectorName = locked === "a" ? "b" : "a";
  const zero: L = { en: "A zero vector has no direction, so its length and angle cannot be set here. Type components or drag its tip.", zh: "零向量没有方向，无法在此设置长度或角度。请输入分量或拖动端点。" };
  return (
    <div className="space-y-3 border-b border-line px-4 py-3">
      <div className="grid gap-x-8 gap-y-3 sm:grid-cols-2">
        {(["a", "b"] as const).map((w) => {
          const v = q[w];
          const len = w === "a" ? q.na : q.nb;
          const lock = locked === w;
          return (
            <div key={w} className="border-l-2 pl-3" style={{ borderColor: ROLE_VAR[w] }}>
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                <span className="font-serif text-[17px] font-semibold" style={{ color: ROLE_VAR[w] }}>{w}</span>
                <NumberField label="(" ariaLabel={`${w}₁`} value={v[0]} disabled={lock} onChange={(x) => onSet(w, [x, v[1]])} />
                <NumberField label="," ariaLabel={`${w}₂`} value={v[1]} disabled={lock} onChange={(y) => onSet(w, [v[0], y])} />
                <span className="text-ink-dim">)</span>
                <Btn active={lock} onClick={() => onLock(lock ? null : w)} title={t({ en: `Lock ${w}`, zh: `锁定 ${w}` })}>{lock ? t({ en: "Locked", zh: "已锁定" }) : t({ en: "Lock", zh: "锁定" })}</Btn>
                <Btn disabled={lock || len === 0} onClick={() => { const u = normalize2(v); if (u) onSet(w, u); }} title={t({ en: `Normalise ${w}`, zh: `单位化 ${w}` })}>{t({ en: "Normalise", zh: "单位化" })}</Btn>
              </div>
              {showMeasures && len > 0 && !lock && (
                <Slider label={`‖${w}‖`} value={len} min={0.1} max={Math.max(10, Math.ceil(len))} step={0.1} onChange={(m) => { const r = m > 0 ? withMagnitude(v, m) : null; if (r) onSet(w, r); }} />
              )}
            </div>
          );
        })}
      </div>
      {showMeasures && (q.theta !== null ? (
        <Slider label={t({ en: `Angle θ in degrees (turns ${mover})`, zh: `夹角 θ（度，转动 ${mover}）` })} value={Number(degrees(q.theta).toFixed(4))} min={0} max={180} step={1} onChange={(d) => { const r = withAngle(q[mover], q[mover === "a" ? "b" : "a"], (Math.min(180, Math.max(0, d)) * Math.PI) / 180); if (r) onSet(mover, r); }} />
      ) : <p className="text-[12.5px] text-danger">{t(zero)}</p>)}
      <div>
        <div className="flex flex-wrap gap-1" role="group" aria-label={t({ en: "Examples", zh: "示例" })}>
          {presets.map((p) => <Btn key={p.id} active={note?.id === p.id} onClick={() => onPreset(p)}>{t(p.label)}</Btn>)}
        </div>
        {note && showMeasures && <p className="mt-1 px-2.5 text-[12.5px] text-ink-dim">{t(note.note)}</p>}
      </div>
    </div>
  );
}
