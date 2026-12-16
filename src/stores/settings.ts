"use client";
import { create } from "zustand";
import { persist } from "zustand/middleware";

export type Theme = "forest" | "ivory" | "universe";

interface SettingsState {
  theme: Theme;
  lang: "en" | "zh";
  /** User override; null means follow the OS reduced-motion preference. */
  reducedMotion: boolean | null;
  soundEnabled: boolean;
  volume: number;
  setTheme: (t: Theme) => void;
  setLang: (l: "en" | "zh") => void;
  setReducedMotion: (v: boolean | null) => void;
  setSound: (v: boolean) => void;
  setVolume: (v: number) => void;
}

export const useSettings = create<SettingsState>()(
  persist(
    (set) => ({
      theme: "forest",
      lang: "en",
      reducedMotion: null,
      soundEnabled: false,
      volume: 0.4,
      setTheme: (theme) => set({ theme }),
      setLang: (lang) => set({ lang }),
      setReducedMotion: (reducedMotion) => set({ reducedMotion }),
      setSound: (soundEnabled) => set({ soundEnabled }),
      setVolume: (volume) => set({ volume }),
    }),
    { name: "mim.settings.v1", version: 1 },
  ),
);
