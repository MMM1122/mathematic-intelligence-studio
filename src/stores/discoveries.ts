"use client";
import { create } from "zustand";
import { persist } from "zustand/middleware";

interface DiscoveryState {
  found: Record<string, string>;
  /** The one just found, shown until dismissed. */
  current: string | null;
  discover: (id: string) => void;
  dismiss: () => void;
}

/** Mathematical Discoveries: short insights revealed by exploring. No scores and no ranking. */
export const useDiscoveries = create<DiscoveryState>()(
  persist(
    (set) => ({
      found: {},
      current: null,
      discover: (id) => set((s) => (s.found[id] ? s : { found: { ...s.found, [id]: new Date().toISOString() }, current: id })),
      dismiss: () => set({ current: null }),
    }),
    { name: "mim.discoveries.v1", version: 1, partialize: ({ found }) => ({ found }) },
  ),
);
