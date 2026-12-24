"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { useT } from "@/i18n";
import { useSettings, type Theme } from "@/stores/settings";

const NAV = [
  { href: "/foundations", label: { en: "Foundations", zh: "数学基础" } },
  { href: "/machine-learning", label: { en: "ML Lab", zh: "机器学习" } },
  { href: "/equations", label: { en: "Equations", zh: "方程工作室" } },
  { href: "/art", label: { en: "Art", zh: "数学艺术" } },
  { href: "/research", label: { en: "Research", zh: "研究" } },
  { href: "/composer", label: { en: "Composer", zh: "作曲器" } },
  { href: "/counterexamples", label: { en: "Counterexamples", zh: "反例" } },
  { href: "/knowledge-map", label: { en: "Knowledge Map", zh: "知识图谱" } },
  { href: "/library", label: { en: "Library", zh: "个人库" } },
];

const THEMES: { id: Theme; label: { en: string; zh: string }; swatch: string }[] = [
  { id: "forest", label: { en: "Forest Laboratory", zh: "森林实验室" }, swatch: "#345A46" },
  { id: "ivory", label: { en: "Ivory Gallery", zh: "象牙画廊" }, swatch: "#E6E9DD" },
  { id: "universe", label: { en: "Deep Universe", zh: "深空宇宙" }, swatch: "#111729" },
];

export function ThemeSync() {
  const theme = useSettings((s) => s.theme);
  const lang = useSettings((s) => s.lang);
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);
  useEffect(() => {
    document.documentElement.lang = lang === "zh" ? "zh-CN" : "en";
  }, [lang]);
  return null;
}

export function SiteHeader() {
  const t = useT();
  const path = usePathname();
  const { theme, setTheme, lang, setLang } = useSettings();
  const [open, setOpen] = useState(false);
  return (
    <header className="site-chrome sticky top-0 z-40 border-b border-line bg-bg/90 backdrop-blur">
      <div className="mx-auto flex h-14 max-w-[1800px] items-center gap-4 px-4">
        <Link href="/" className="flex items-baseline gap-2" onClick={() => setOpen(false)}>
          <span aria-hidden className="font-serif text-[20px] italic text-gold">∂</span>
          <span className="font-serif text-[18px] tracking-tight text-ink">Math in Motion</span>
        </Link>
        <nav aria-label="Main" className="ml-4 hidden items-center gap-0.5 xl:flex">
          {NAV.map((n) => {
            const active = path === n.href || path.startsWith(n.href + "/");
            return (
              <Link key={n.href} href={n.href} className={`px-2.5 py-1 text-[13px] ${active ? "text-gold" : "text-ink-dim hover:text-ink"}`} aria-current={active ? "page" : undefined}>
                {t(n.label)}
              </Link>
            );
          })}
        </nav>
        <div className="ml-auto flex items-center gap-2">
          <div role="radiogroup" aria-label="Theme" className="flex items-center gap-1">
            {THEMES.map((th) => (
              <button
                key={th.id}
                role="radio"
                aria-checked={theme === th.id}
                aria-label={t(th.label)}
                title={t(th.label)}
                onClick={() => setTheme(th.id)}
                className={`h-4 w-4 rounded-full border ${theme === th.id ? "border-gold ring-1 ring-gold ring-offset-1 ring-offset-bg" : "border-line-strong"}`}
                style={{ background: th.swatch }}
              />
            ))}
          </div>
          <button onClick={() => setLang(lang === "en" ? "zh" : "en")} className="border border-line px-2 py-0.5 font-mono text-[11.5px] text-ink-dim hover:text-ink" aria-label={`${lang === "en" ? "中文" : "EN"}: switch language / 切换语言`}>
            {lang === "en" ? "中文" : "EN"}
          </button>
          <button className="px-2 text-ink-dim xl:hidden" aria-expanded={open} aria-controls="mobile-nav" onClick={() => setOpen((o) => !o)} aria-label="Menu">
            ☰
          </button>
        </div>
      </div>
      {open && (
        <nav id="mobile-nav" aria-label="Main mobile" className="grid grid-cols-2 gap-1 border-t border-line px-4 py-3 xl:hidden">
          {NAV.map((n) => (
            <Link key={n.href} href={n.href} onClick={() => setOpen(false)} className="py-1.5 text-[14px] text-ink-dim hover:text-ink">
              {t(n.label)}
            </Link>
          ))}
        </nav>
      )}
    </header>
  );
}

export function SiteFooter() {
  const t = useT();
  return (
    <footer className="site-chrome mt-auto border-t border-line">
      <div className="mx-auto flex max-w-[1800px] flex-wrap items-center justify-between gap-2 px-4 py-5 text-[12px] text-muted">
        <span className="font-serif italic">{t({ en: "See the invisible. Understand the abstract.", zh: "看见不可见，理解抽象。" })}</span>
        <span>{t({ en: "All computation runs locally in your browser. No accounts, no ads, no external AI.", zh: "所有计算均在浏览器本地运行：无账户、无广告、无外部 AI。" })}</span>
      </div>
    </footer>
  );
}
