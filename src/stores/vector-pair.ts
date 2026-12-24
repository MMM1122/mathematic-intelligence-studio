"use client";
import { create } from "zustand";
import type { V2 } from "@/lib/linear-algebra/maps2d";
import { cleanVector } from "@/lib/reasoning/vector-pair";

export type VectorName = "a" | "b";

/**
 * Shared mathematical state for the Dot Product and Projection modules. Every mode, formula,
 * canvas and computation reads from here, so switching modes or modules never loses the vectors.
 */
interface VectorPairState {
  a: V2;
  b: V2;
  /** Trial coefficient in f(t) = ‖a − tb‖². */
  t: number;
  locked: VectorName | null;
  set: (which: VectorName, v: V2) => void;
  setPair: (a: V2, b: V2) => void;
  setT: (t: number) => void;
  setLocked: (w: VectorName | null) => void;
}

export const useVectorPair = create<VectorPairState>()((set) => ({
  a: [3, 2],
  b: [2, 1],
  t: 0.5,
  locked: null,
  set: (which, v) => set((s) => (s.locked === which ? s : { ...s, [which]: cleanVector(v) })),
  setPair: (a, b) => set({ a: cleanVector(a), b: cleanVector(b) }),
  setT: (t) => set({ t: Number.isFinite(t) ? Math.min(1e6, Math.max(-1e6, t)) : 0 }),
  setLocked: (locked) => set({ locked }),
}));
