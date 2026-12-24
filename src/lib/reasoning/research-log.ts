/** Types and pure helpers for the optional, local-only representation study mode. */
export type Condition = "A" | "B" | "C" | "D";
export type TaskKind = "conceptual" | "numerical" | "reconstruction" | "near-transfer" | "far-transfer" | "error-identification";

export interface TaskRecord {
  sessionId: string;
  condition: Condition;
  module: string;
  taskId: string;
  taskKind: TaskKind;
  /** Null for self-assessed answers that the software cannot score. */
  correct: boolean | null;
  selfRated: boolean;
  responseTimeMs: number;
  hints: number;
  derivationSteps: number;
  interactions: number;
}

/** What each presentation condition shows. The mathematical content is identical in all four. */
export const CONDITION_PARTS: Record<Condition, { canvas: boolean; formulas: boolean; linked: boolean; reasoning: boolean }> = {
  A: { canvas: false, formulas: true, linked: false, reasoning: false },
  B: { canvas: true, formulas: false, linked: false, reasoning: false },
  C: { canvas: true, formulas: true, linked: true, reasoning: false },
  D: { canvas: true, formulas: true, linked: true, reasoning: true },
};

export function toRows(records: TaskRecord[]): Record<string, unknown>[] {
  return records.map((r) => ({
    session_id: r.sessionId,
    condition: r.condition,
    module: r.module,
    task_id: r.taskId,
    task_kind: r.taskKind,
    correct: r.correct === null ? "" : r.correct,
    self_rated: r.selfRated,
    response_time_ms: Math.round(r.responseTimeMs),
    hints: r.hints,
    derivation_steps_viewed: r.derivationSteps,
    representation_interactions: r.interactions,
  }));
}
