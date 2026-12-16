/**
 * Versioned local persistence for the Personal Library.
 * Everything stays in the browser (localStorage); export/import uses JSON files.
 */
export const LIBRARY_SCHEMA = "math-in-motion/library";
export const LIBRARY_VERSION = 1;
export const STORAGE_KEY = "mim.library.v1";

export type LibraryKind = "experiment" | "artwork" | "equation" | "note" | "hypothesis" | "result" | "concept" | "composition";

export interface LibraryItem {
  id: string;
  kind: LibraryKind;
  title: string;
  createdAt: string;
  updatedAt: string;
  /** Registry id of the experiment this item belongs to or links to. */
  experimentId?: string;
  /** Exact parameters needed to reproduce the experiment state. */
  params?: Record<string, unknown>;
  /** Free text (notes, hypotheses). */
  body?: string;
  /** Arbitrary result data (tables, metrics). */
  data?: unknown;
  tags?: string[];
}

export interface LibraryFile {
  schema: typeof LIBRARY_SCHEMA;
  version: number;
  exportedAt: string;
  items: LibraryItem[];
}

const KINDS: LibraryKind[] = ["experiment", "artwork", "equation", "note", "hypothesis", "result", "concept", "composition"];

export function newId(): string {
  const r = typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(36).slice(2)}`;
  return r;
}

export function isLibraryItem(x: unknown): x is LibraryItem {
  if (!x || typeof x !== "object") return false;
  const o = x as Record<string, unknown>;
  return (
    typeof o.id === "string" &&
    typeof o.title === "string" &&
    typeof o.kind === "string" &&
    KINDS.includes(o.kind as LibraryKind) &&
    typeof o.createdAt === "string" &&
    typeof o.updatedAt === "string"
  );
}

/** Upgrade older file layouts to the current schema. Version 0 was a bare array of items. */
export function migrate(raw: unknown): LibraryFile {
  if (Array.isArray(raw)) {
    return { schema: LIBRARY_SCHEMA, version: LIBRARY_VERSION, exportedAt: new Date().toISOString(), items: raw.filter(isLibraryItem) };
  }
  if (!raw || typeof raw !== "object") throw new Error("Not a Math in Motion library file.");
  const o = raw as Partial<LibraryFile>;
  if (o.schema !== LIBRARY_SCHEMA) throw new Error("Unknown file schema.");
  if (typeof o.version !== "number" || o.version > LIBRARY_VERSION) throw new Error(`Unsupported library version ${String(o.version)}.`);
  const items = Array.isArray(o.items) ? o.items.filter(isLibraryItem) : [];
  return { schema: LIBRARY_SCHEMA, version: LIBRARY_VERSION, exportedAt: o.exportedAt ?? new Date().toISOString(), items };
}

export function serialize(items: LibraryItem[]): string {
  const file: LibraryFile = { schema: LIBRARY_SCHEMA, version: LIBRARY_VERSION, exportedAt: new Date().toISOString(), items };
  return JSON.stringify(file, null, 2);
}

export function parseLibrary(text: string): LibraryFile {
  return migrate(JSON.parse(text));
}

/** Merge imported items: newer updatedAt wins on id collision. */
export function mergeItems(existing: LibraryItem[], incoming: LibraryItem[]): LibraryItem[] {
  const map = new Map(existing.map((i) => [i.id, i]));
  for (const it of incoming) {
    const cur = map.get(it.id);
    if (!cur || cur.updatedAt < it.updatedAt) map.set(it.id, it);
  }
  return [...map.values()].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}
