"use client";
import { create } from "zustand";
import { persist } from "zustand/middleware";

export type ConceptStatus = "understood" | "review" | "none";

interface ProgressState {
  concepts: Record<string, ConceptStatus>;
  setStatus: (id: string, s: ConceptStatus) => void;
}

export const useProgress = create<ProgressState>()(
  persist(
    (set) => ({
      concepts: {},
      setStatus: (id, st) =>
        set((s) => {
          const next = { ...s.concepts };
          if (st === "none") delete next[id];
          else next[id] = st;
          return { concepts: next };
        }),
    }),
    { name: "mim.progress.v1", version: 1 },
  ),
);
