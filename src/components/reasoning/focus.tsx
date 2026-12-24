"use client";
import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from "react";
import type { SymbolRegistry, SymbolValues } from "@/lib/reasoning/types";
import { useResearchMode } from "@/stores/research-mode";

export interface FocusApi {
  registry: SymbolRegistry;
  values: SymbolValues;
  /** Symbol under the pointer, else the selected one, else the one the current derivation step points at. */
  active: string | null;
  hover: string | null;
  selected: string | null;
  setHover: (id: string | null) => void;
  select: (id: string | null) => void;
  /** Visual objects highlighted by the active symbol. */
  activeObjects: string[];
  /** When false, results are hidden until the learner has predicted. */
  showValues: boolean;
}

const Ctx = createContext<FocusApi | null>(null);

interface FocusOptions {
  registry: SymbolRegistry;
  values: SymbolValues;
  guide?: string | null;
  showValues?: boolean;
  linked?: boolean;
}

/**
 * Links every representation of one mathematical state. Formulas, canvases and computations
 * read `active` from here, which is what makes highlighting work in both directions.
 * Lessons that draw their own canvas call this hook directly and share the result through SymbolFocusScope.
 */
export function useFocusState({ registry, values, guide = null, showValues = true, linked = true }: FocusOptions): FocusApi {
  const [hoverRaw, setHoverRaw] = useState<string | null>(null);
  const [selectedRaw, setSelectedRaw] = useState<string | null>(null);
  const count = useResearchMode((s) => s.count);
  const known = (id: string | null) => (id && registry[id] ? id : null);
  const hover = linked ? known(hoverRaw) : null;
  const selected = known(selectedRaw);
  const active = hover ?? selected ?? (linked ? known(guide) : null);
  const setHover = useCallback((id: string | null) => setHoverRaw(id), []);
  const select = useCallback(
    (id: string | null) => {
      setSelectedRaw(id);
      if (id) count("interactions");
    },
    [count],
  );
  return useMemo<FocusApi>(
    () => ({ registry, values, active, hover, selected, setHover, select, activeObjects: linked && active ? registry[active].objects : [], showValues }),
    [registry, values, active, hover, selected, setHover, select, linked, showValues],
  );
}

export function SymbolFocusScope({ api, children }: { api: FocusApi; children: ReactNode }) {
  return <Ctx.Provider value={api}>{children}</Ctx.Provider>;
}

export function SymbolFocusProvider({ children, ...options }: FocusOptions & { children: ReactNode }) {
  return <SymbolFocusScope api={useFocusState(options)}>{children}</SymbolFocusScope>;
}

export function useSymbolFocus(): FocusApi {
  const c = useContext(Ctx);
  if (!c) throw new Error("useSymbolFocus must be used inside SymbolFocusProvider");
  return c;
}
