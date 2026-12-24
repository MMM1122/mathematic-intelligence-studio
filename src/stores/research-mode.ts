"use client";
import { create } from "zustand";
import { persist } from "zustand/middleware";
import { newId } from "@/lib/storage/library";
import type { Condition, TaskRecord } from "@/lib/reasoning/research-log";

interface ResearchModeState {
  /** Off by default. When off, no workspace changes its presentation and nothing is counted. */
  enabled: boolean;
  condition: Condition;
  /** A second, separate opt-in. */
  logging: boolean;
  sessionId: string | null;
  records: TaskRecord[];
  counters: { steps: number; interactions: number };
  setEnabled: (v: boolean) => void;
  setCondition: (c: Condition) => void;
  setLogging: (v: boolean) => void;
  record: (r: Omit<TaskRecord, "sessionId" | "condition" | "derivationSteps" | "interactions">) => void;
  count: (k: "steps" | "interactions") => void;
  resetCounters: () => void;
  clear: () => void;
}

export const useResearchMode = create<ResearchModeState>()(
  persist(
    (set) => ({
      enabled: false,
      condition: "D",
      logging: false,
      sessionId: null,
      records: [],
      counters: { steps: 0, interactions: 0 },
      setEnabled: (enabled) => set(enabled ? { enabled } : { enabled, logging: false }),
      setCondition: (condition) => set({ condition, counters: { steps: 0, interactions: 0 } }),
      setLogging: (logging) => set((s) => ({ logging: logging && s.enabled, sessionId: logging ? (s.sessionId ?? newId()) : s.sessionId, counters: { steps: 0, interactions: 0 } })),
      record: (r) =>
        set((s) => {
          if (!s.enabled || !s.logging || !s.sessionId) return s;
          return { records: [...s.records, { ...r, sessionId: s.sessionId, condition: s.condition, derivationSteps: s.counters.steps, interactions: s.counters.interactions }], counters: { steps: 0, interactions: 0 } };
        }),
      count: (k) => set((s) => (s.enabled && s.logging ? { counters: { ...s.counters, [k]: s.counters[k] + 1 } } : s)),
      resetCounters: () => set({ counters: { steps: 0, interactions: 0 } }),
      clear: () => set({ records: [], sessionId: null, logging: false, counters: { steps: 0, interactions: 0 } }),
    }),
    { name: "mim.research-mode.v1", version: 1, partialize: ({ enabled, condition, logging, sessionId, records }) => ({ enabled, condition, logging, sessionId, records }) },
  ),
);
