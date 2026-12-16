import type { L } from "@/i18n";

export interface MathBlock {
  title: L;
  tex?: string;
  text?: L;
}

export interface CodeBlock {
  title: L;
  python: string;
  /** Maps code lines to the mathematics they implement. */
  mapping?: { math: string; code: string; geometry?: L }[];
}

export type QuestionKind = "what-if" | "predict" | "failure" | "conditions" | "falsify";

export interface Question {
  kind: QuestionKind;
  prompt: L;
  answer: L;
}

export interface LearningContent {
  intuition: L;
  mechanism: L[];
  math: MathBlock[];
  code: CodeBlock[];
  experiment: Question[];
}
