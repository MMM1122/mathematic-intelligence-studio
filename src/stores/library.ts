"use client";
import { create } from "zustand";
import { persist } from "zustand/middleware";
import { LIBRARY_VERSION, STORAGE_KEY, mergeItems, newId, type LibraryItem } from "@/lib/storage/library";

interface LibraryState {
  items: LibraryItem[];
  add: (item: Omit<LibraryItem, "id" | "createdAt" | "updatedAt">) => LibraryItem;
  update: (id: string, patch: Partial<LibraryItem>) => void;
  remove: (id: string) => void;
  importItems: (items: LibraryItem[]) => void;
  clear: () => void;
}

export const useLibrary = create<LibraryState>()(
  persist(
    (set) => ({
      items: [],
      add: (partial) => {
        const now = new Date().toISOString();
        const item: LibraryItem = { ...partial, id: newId(), createdAt: now, updatedAt: now };
        set((s) => ({ items: [item, ...s.items] }));
        return item;
      },
      update: (id, patch) =>
        set((s) => ({ items: s.items.map((i) => (i.id === id ? { ...i, ...patch, id, updatedAt: new Date().toISOString() } : i)) })),
      remove: (id) => set((s) => ({ items: s.items.filter((i) => i.id !== id) })),
      importItems: (incoming) => set((s) => ({ items: mergeItems(s.items, incoming) })),
      clear: () => set({ items: [] }),
    }),
    { name: STORAGE_KEY, version: LIBRARY_VERSION },
  ),
);
