"use client";
import { create } from "zustand";
import { persist } from "zustand/middleware";
import { newId } from "@/lib/storage/library";
import type { NoteKind, ScratchEntry } from "@/lib/reasoning/notes-markdown";

interface ScratchpadState {
  entries: ScratchEntry[];
  add: (e: Omit<ScratchEntry, "id" | "createdAt">) => void;
  remove: (id: string) => void;
  has: (kind: NoteKind, title: string) => boolean;
}

/** Personal notes, saved configurations and bookmarks. Stored only in this browser. */
export const useScratchpad = create<ScratchpadState>()(
  persist(
    (set, get) => ({
      entries: [],
      add: (e) => set((s) => ({ entries: [{ ...e, id: newId(), createdAt: new Date().toISOString() }, ...s.entries] })),
      remove: (id) => set((s) => ({ entries: s.entries.filter((x) => x.id !== id) })),
      has: (kind, title) => get().entries.some((x) => x.kind === kind && x.title === title),
    }),
    { name: "mim.scratchpad.v1", version: 1 },
  ),
);
