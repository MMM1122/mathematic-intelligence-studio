"use client";
import { useId, type ReactNode } from "react";
import { Tex } from "@/components/learning/Tex";
import { texToPlainText } from "@/lib/a11y/tex-label";

export function Section({ title, children, aside }: { title: ReactNode; children: ReactNode; aside?: ReactNode }) {
  return (
    <section className="border-b border-line px-4 py-3 last:border-b-0">
      <div className="mb-2 flex items-center justify-between gap-2">
        <h3 className="font-mono text-[10.5px] uppercase tracking-[0.14em] text-muted">{title}</h3>
        {aside}
      </div>
      <div className="space-y-2.5">{children}</div>
    </section>
  );
}

export function Slider({
  label,
  value,
  min,
  max,
  step,
  onChange,
  format,
  tex,
}: {
  label: ReactNode;
  value: number;
  min: number;
  max: number;
  step: number;
  onChange: (v: number) => void;
  format?: (v: number) => string;
  tex?: boolean;
}) {
  const id = useId();
  const name = typeof label === "string" ? (tex ? texToPlainText(label) : label) : undefined;
  return (
    <div>
      <div className="flex items-baseline justify-between gap-2 text-[12.5px]">
        <label htmlFor={id} className="text-ink-dim">
          {tex && typeof label === "string" ? <Tex math={label} /> : label}
        </label>
        <input
          aria-label={name ? `${name} value` : "value"}
          className="w-20 rounded-sm border border-transparent bg-transparent text-right font-mono text-[12px] text-ink hover:border-line focus:border-line-strong"
          type="number"
          value={Number(value.toPrecision(6))}
          step={step}
          onChange={(e) => {
            const v = parseFloat(e.target.value);
            if (Number.isFinite(v)) onChange(v);
          }}
        />
      </div>
      <input id={id} type="range" aria-label={name} min={min} max={max} step={step} value={value} onChange={(e) => onChange(parseFloat(e.target.value))} aria-valuetext={format ? format(value) : String(value)} />
    </div>
  );
}

export function Select<T extends string>({ label, value, options, onChange }: { label: ReactNode; value: T; options: { value: T; label: string }[]; onChange: (v: T) => void }) {
  const id = useId();
  return (
    <div className="flex items-center justify-between gap-3 text-[12.5px]">
      <label htmlFor={id} className="shrink-0 text-ink-dim">
        {label}
      </label>
      <select id={id} value={value} onChange={(e) => onChange(e.target.value as T)} className="min-w-0 flex-1 rounded-sm border border-line bg-bg2 px-2 py-1 text-ink">
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </div>
  );
}

export function Toggle({ label, checked, onChange }: { label: ReactNode; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="flex cursor-pointer items-center justify-between gap-3 text-[12.5px] text-ink-dim">
      <span>{label}</span>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={`relative h-4 w-7 rounded-full border transition-colors ${checked ? "border-gold bg-gold/30" : "border-line-strong bg-transparent"}`}
      >
        <span className={`absolute top-[1px] h-3 w-3 rounded-full transition-all ${checked ? "left-[13px] bg-gold" : "left-[1px] bg-muted"}`} />
      </button>
    </label>
  );
}

export function Readout({ rows }: { rows: [ReactNode, ReactNode][] }) {
  return (
    <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-[12px]">
      {rows.map(([k, v], i) => (
        <div key={i} className="contents">
          <dt className="text-ink-dim">{k}</dt>
          <dd className="text-right font-mono text-ink tabular-nums">{v}</dd>
        </div>
      ))}
    </dl>
  );
}

export function Btn({
  children,
  onClick,
  active,
  title,
  disabled,
  variant = "ghost",
  className = "",
  type = "button",
}: {
  children: ReactNode;
  onClick?: () => void;
  active?: boolean;
  title?: string;
  disabled?: boolean;
  variant?: "ghost" | "solid" | "outline";
  className?: string;
  type?: "button" | "submit";
}) {
  const base = "inline-flex items-center justify-center gap-1.5 rounded-sm px-2.5 py-1.5 text-[12.5px] transition-colors disabled:cursor-not-allowed disabled:opacity-40";
  const styles =
    variant === "solid"
      ? "bg-gold text-bg hover:brightness-110"
      : variant === "outline"
        ? "border border-line-strong text-ink hover:border-gold hover:text-gold"
        : active
          ? "bg-surface2 text-gold"
          : "text-ink-dim hover:bg-surface2 hover:text-ink";
  return (
    <button type={type} title={title} aria-label={title} aria-pressed={active} disabled={disabled} onClick={onClick} className={`${base} ${styles} ${className}`}>
      {children}
    </button>
  );
}

export function Segmented<T extends string>({ value, options, onChange, ariaLabel }: { value: T; options: { value: T; label: ReactNode }[]; onChange: (v: T) => void; ariaLabel: string }) {
  return (
    <div role="radiogroup" aria-label={ariaLabel} className="inline-flex flex-wrap border border-line">
      {options.map((o) => (
        <button
          key={o.value}
          role="radio"
          aria-checked={value === o.value}
          type="button"
          onClick={() => onChange(o.value)}
          className={`px-2.5 py-1 text-[12px] ${value === o.value ? "bg-surface2 text-gold" : "text-ink-dim hover:text-ink"}`}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function Note({ children, tone = "info" }: { children: ReactNode; tone?: "info" | "warn" | "ok" }) {
  const c = tone === "warn" ? "border-danger/50 text-danger" : tone === "ok" ? "border-ok/50 text-ok" : "border-line-strong text-ink-dim";
  return <div className={`border-l-2 py-1 pl-3 text-[12px] leading-relaxed ${c}`}>{children}</div>;
}
