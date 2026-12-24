"use client";
import { useT } from "@/i18n";
import { DISCOVERIES } from "@/data/reasoning/discoveries";
import { useDiscoveries } from "@/stores/discoveries";

/** A quiet margin note shown once, the first time exploration turns up something worth knowing. */
export function DiscoveryNote() {
  const t = useT();
  const { current, dismiss } = useDiscoveries();
  const d = current ? DISCOVERIES[current] : null;
  return (
    <div role="status">
      {d && (
        <div className="step-in fixed bottom-4 left-4 right-4 z-30 border border-line-strong bg-surface px-4 py-3 sm:left-auto sm:w-[380px]">
          <div className="flex items-baseline justify-between gap-3">
            <h2 className="font-serif text-[17px] italic text-gold">{t(d.title)}</h2>
            <button type="button" onClick={dismiss} className="text-[12.5px] text-ink-dim hover:text-ink">{t({ en: "close", zh: "关闭" })}</button>
          </div>
          <p className="mt-1 text-[13.5px] leading-relaxed text-ink">{t(d.insight)}</p>
        </div>
      )}
    </div>
  );
}
