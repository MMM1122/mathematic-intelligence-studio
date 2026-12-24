"use client";
import Link from "next/link";
import { useT, type L } from "@/i18n";
import type { Condition } from "@/lib/reasoning/research-log";
import { useResearchMode } from "@/stores/research-mode";

export const CONDITION_LABEL: Record<Condition, L> = {
  A: { en: "Static text and formulas", zh: "静态文字与公式" },
  B: { en: "Dynamic visualization with explanatory text", zh: "动态可视化与解释文字" },
  C: { en: "Synchronized visualization and formulas", zh: "可视化与公式同步" },
  D: { en: "Synchronized, with prediction and derivation", zh: "同步，并含预测与推导" },
};

export function ResearchBanner() {
  const t = useT();
  const { condition, logging } = useResearchMode();
  return (
    <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1 border-b border-line bg-bg2 px-4 py-2 text-[13px] text-ink-dim">
      <span className="text-ink">{t({ en: "Research Mode", zh: "研究模式" })} · {condition}: {t(CONDITION_LABEL[condition])}</span>
      <span>{logging ? t({ en: "Recording locally in this browser", zh: "正在本浏览器内记录" }) : t({ en: "Not recording", zh: "未记录" })}</span>
      <Link href="/research/representations" className="text-gold underline decoration-line-strong underline-offset-4">{t({ en: "Settings", zh: "设置" })}</Link>
    </div>
  );
}
