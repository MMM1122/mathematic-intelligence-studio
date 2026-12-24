"use client";
import { useT, type L } from "@/i18n";
import { Tex } from "@/components/learning/Tex";
import type { MathType, SymbolValue } from "@/lib/reasoning/types";
import { useSymbolFocus } from "./focus";
import { ROLE_VAR } from "./roles";

const TYPE_LABEL: Record<MathType, L> = {
  scalar: { en: "scalar (a number)", zh: "标量（一个数）" },
  vector: { en: "vector", zh: "向量" },
  "unit vector": { en: "unit vector (length 1)", zh: "单位向量（长度为 1）" },
  matrix: { en: "matrix (a linear map)", zh: "矩阵（线性映射）" },
  function: { en: "function", zh: "函数" },
  operator: { en: "operator", zh: "算子" },
  space: { en: "space", zh: "空间" },
  expression: { en: "expression", zh: "表达式" },
};

export function ValueView({ value }: { value: SymbolValue | undefined }) {
  const t = useT();
  if (!value) return <span className="text-muted">—</span>;
  if (value.kind === "undefined") return <span className="text-danger">{t({ en: "undefined: ", zh: "无定义：" })}{t(value.reason)}</span>;
  return (
    <span className="text-ink">
      <Tex math={`${value.exact ? "=" : "\\approx"} ${value.tex}`} />
      <span className="ml-2 text-[11px] text-muted">{value.exact ? t({ en: "exact", zh: "精确" }) : t({ en: "rounded", zh: "近似" })}</span>
    </span>
  );
}

/** What the selected symbol is, what it is worth now, and how it connects to the rest. */
export function SymbolInspector() {
  const t = useT();
  const { registry, values, active, selected, select, showValues } = useSymbolFocus();
  const def = active ? registry[active] : null;
  if (!def)
    return (
      <p className="py-2 text-[12.5px] leading-relaxed text-muted">
        {t({ en: "Hover or select any symbol, subexpression or drawn object. Its twin lights up, and its meaning appears here.", zh: "悬停或选择任意符号、子表达式或图形对象，对应的另一表示会同时高亮，并在此显示含义。" })}
      </p>
    );
  return (
    <div className="border-l-2 py-1 pl-3" style={{ borderColor: ROLE_VAR[def.role] }} data-testid="symbol-inspector">
      <div className="flex items-baseline justify-between gap-2">
        <h3 className="font-serif text-[17px] text-ink">
          <Tex math={def.tex} /> <span className="ml-1">{t(def.name)}</span>
        </h3>
        {selected && (
          <button type="button" className="text-[12px] text-muted hover:text-ink" onClick={() => select(null)}>
            {t({ en: "clear", zh: "清除" })}
          </button>
        )}
      </div>
      <dl className="mt-1 grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-[12.5px] leading-relaxed text-ink-dim">
        <dt className="text-muted">{t({ en: "Type", zh: "类型" })}</dt>
        <dd>{t(TYPE_LABEL[def.type])}</dd>
        <dt className="text-muted">{t({ en: "Value now", zh: "当前值" })}</dt>
        <dd>{showValues ? <ValueView value={values[def.id]} /> : t({ en: "hidden until you predict", zh: "预测后显示" })}</dd>
        <dt className="text-muted">{t({ en: "Meaning", zh: "含义" })}</dt>
        <dd>{t(def.definition)}</dd>
        <dt className="text-muted">{t({ en: "On the canvas", zh: "图中" })}</dt>
        <dd>{t(def.geometry)}</dd>
        {def.why && (
          <>
            <dt className="text-muted">{t({ en: "Why it is here", zh: "为何出现" })}</dt>
            <dd className="text-ink">{t(def.why)}</dd>
          </>
        )}
        {def.related.some((r) => registry[r]) && (
          <>
            <dt className="text-muted">{t({ en: "Linked to", zh: "关联" })}</dt>
            <dd className="flex flex-wrap gap-x-3">
              {def.related.filter((r) => registry[r]).map((r) => (
                <button key={r} type="button" onClick={() => select(r)} className="text-ink underline decoration-line-strong underline-offset-4 hover:text-gold" aria-label={t(registry[r].name)}>
                  <Tex math={registry[r].tex} />
                </button>
              ))}
            </dd>
          </>
        )}
      </dl>
    </div>
  );
}
