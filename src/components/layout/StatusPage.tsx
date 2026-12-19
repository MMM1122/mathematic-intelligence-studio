"use client";
import Link from "next/link";
import type { ReactNode } from "react";
import { useT, type L } from "@/i18n";

/** Shared body for the 404 and error pages: a small, calm notice with a way back. */
export function StatusPage({ code, title, body, action }: { code: string; title: L; body: L; action?: ReactNode }) {
  const t = useT();
  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col justify-center px-6 py-24">
      <p className="font-mono text-[12px] uppercase tracking-[0.18em] text-muted">{code}</p>
      <h1 className="mt-3 font-serif text-[40px] leading-tight text-ink">{t(title)}</h1>
      <p className="mt-4 max-w-lg text-[15.5px] leading-relaxed text-ink-dim">{t(body)}</p>
      <div className="mt-9 flex flex-wrap gap-3">
        {action}
        <Link href="/" className="border border-line-strong px-5 py-2.5 text-[14px] text-ink hover:border-gold hover:text-gold">
          {t({ en: "Back to the studio", zh: "返回首页" })}
        </Link>
        <Link href="/knowledge-map" className="border border-line-strong px-5 py-2.5 text-[14px] text-ink hover:border-gold hover:text-gold">
          {t({ en: "Browse the knowledge map", zh: "浏览知识图谱" })}
        </Link>
      </div>
    </main>
  );
}
