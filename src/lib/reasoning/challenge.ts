import type { L } from "@/i18n";
import type { V2 } from "@/lib/linear-algebra/maps2d";
import type { TaskKind } from "./research-log";
import type { PairAnalysis, VectorPair } from "./vector-pair";

export interface ChallengeOption {
  id: string;
  text: L;
}

/** One prediction. The result stays hidden until the learner commits to an answer. */
export interface Challenge {
  id: string;
  task: TaskKind;
  prompt: L;
  hint: L;
  /** Vectors set when the challenge opens. Omit to keep the learner's own. */
  setup?: VectorPair;
  kind: "choice" | "number" | "vector" | "construct" | "explain";
  options?: ChallengeOption[];
  /** Correct option, computed from the live state where it depends on it. */
  correct?: (q: PairAnalysis) => string;
  number?: (q: PairAnalysis) => number | null;
  vector?: (q: PairAnalysis) => V2 | null;
  /** For construct: does the learner's current state satisfy the goal? */
  test?: (q: PairAnalysis) => boolean;
  /** For explain: points to compare one's own explanation with. */
  checklist?: L[];
  explain: L;
  /** Worked numbers shown after revealing. */
  revealTex?: (q: PairAnalysis) => string;
  /** State change played after revealing, to demonstrate the answer. */
  demo?: { label: L; apply: (p: VectorPair) => VectorPair };
}

export type Verdict = "correct" | "incorrect" | "close" | "self";

/** Compare an answer with the computed truth. Numbers allow 1% or 0.01; drawn vectors allow 8% of ‖a‖. */
export function judge(c: Challenge, q: PairAnalysis, answer: { choice?: string; number?: number; vector?: V2 }): Verdict {
  if (c.kind === "choice") return answer.choice === c.correct?.(q) ? "correct" : "incorrect";
  if (c.kind === "number") {
    const truth = c.number?.(q);
    if (truth === null || truth === undefined || answer.number === undefined || !Number.isFinite(answer.number)) return "incorrect";
    return Math.abs(answer.number - truth) <= Math.max(0.01, Math.abs(truth) * 0.01) ? "correct" : "incorrect";
  }
  if (c.kind === "vector") {
    const truth = c.vector?.(q);
    if (!truth || !answer.vector) return "incorrect";
    const d = Math.hypot(answer.vector[0] - truth[0], answer.vector[1] - truth[1]);
    const scale = Math.max(q.na, 1e-9);
    return d <= 0.08 * scale ? "correct" : d <= 0.2 * scale ? "close" : "incorrect";
  }
  if (c.kind === "construct") return c.test?.(q) ? "correct" : "incorrect";
  return "self";
}
