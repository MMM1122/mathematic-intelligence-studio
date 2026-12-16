"use client";
import { useSettings } from "@/stores/settings";

/** Bilingual text. Chinese explanations keep English mathematical terminology. */
export interface L {
  en: string;
  zh?: string;
}

export type Lang = "en" | "zh";

export function pick(l: L | string, lang: Lang): string {
  if (typeof l === "string") return l;
  return lang === "zh" && l.zh ? l.zh : l.en;
}

export function useT() {
  const lang = useSettings((s) => s.lang);
  return (l: L | string) => pick(l, lang);
}

export function useLang(): Lang {
  return useSettings((s) => s.lang);
}
