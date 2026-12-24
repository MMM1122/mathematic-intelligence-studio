import type { L } from "@/i18n";

/** Semantic colour roles. Each role also has its own line style and label, so colour is never the only cue. */
export type Role = "a" | "b" | "projection" | "residual" | "transform" | "neutral";

export type MathType = "scalar" | "vector" | "unit vector" | "matrix" | "function" | "operator" | "space" | "expression";

/** A live value. Undefined quantities always carry a reason, so the interface never prints NaN or ∞. */
export type SymbolValue = { kind: "value"; tex: string; exact: boolean } | { kind: "undefined"; reason: L };

export interface SymbolDef {
  id: string;
  tex: string;
  name: L;
  type: MathType;
  role: Role;
  definition: L;
  geometry: L;
  /** Ids of related symbols. */
  related: string[];
  /** Ids of the visual objects this symbol corresponds to. Empty when nothing on the canvas represents it. */
  objects: string[];
  /** For subexpressions: why this piece appears in the formula. */
  why?: L;
}

export type SymbolRegistry = Record<string, SymbolDef>;
export type SymbolValues = Record<string, SymbolValue>;

export type EquationStage = "general" | "given" | "substitution" | "intermediate" | "result" | "interpretation";

export interface EquationRow {
  stage: EquationStage;
  tex?: string;
  text?: L;
}

export interface EquationBlock {
  id: string;
  title: L;
  rows: EquationRow[];
}

export interface DerivationStep {
  id: string;
  /** Expression after this step (may contain interactive tokens). */
  tex: string;
  operation: L;
  rule: string;
  why: L;
  visual?: L;
  assumptions?: L[];
  /** Symbol to highlight while this step is shown. */
  focus?: string;
  /** Visual objects revealed up to and including this step; undefined shows everything. */
  reveal?: string[];
  /** The same step evaluated at the learner's current values. */
  live?: string;
}

export interface Derivation {
  id: string;
  title: L;
  goal: L;
  /** Starting expression. */
  start: string;
  assumptions: L[];
  steps: DerivationStep[];
  /** Present when the derivation can be read backwards. */
  reverse?: { title: L; prompt: L };
  /** When set, the numbers cannot be evaluated at the current state. */
  blocked?: L;
}
