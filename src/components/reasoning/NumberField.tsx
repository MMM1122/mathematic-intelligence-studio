"use client";
import { useState, type ReactNode } from "react";

const show = (v: number) => String(Number(v.toPrecision(6)));

/**
 * Number input that tolerates half-typed text ("-", "1.") without pushing invalid values into the
 * mathematical state. The typed text is kept only while the field has focus.
 */
export function NumberField({ label, ariaLabel, value, onChange, disabled, step = 0.1, width = "w-16" }: { label: ReactNode; ariaLabel: string; value: number; onChange: (v: number) => void; disabled?: boolean; step?: number; width?: string }) {
  const [draft, setDraft] = useState<string | null>(null);
  return (
    <label className="inline-flex items-center gap-1 text-[12.5px] text-ink-dim">
      <span>{label}</span>
      <input
        type="number"
        step={step}
        aria-label={ariaLabel}
        disabled={disabled}
        value={draft ?? show(value)}
        onFocus={() => setDraft(show(value))}
        onBlur={() => setDraft(null)}
        onChange={(e) => {
          setDraft(e.target.value);
          const v = Number(e.target.value);
          if (e.target.value.trim() !== "" && Number.isFinite(v)) onChange(v);
        }}
        className={`${width} border border-line-strong bg-bg2 px-1.5 py-1 font-mono text-[12.5px] text-ink disabled:opacity-50`}
      />
    </label>
  );
}
