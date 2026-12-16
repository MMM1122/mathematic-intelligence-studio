import type { Vec } from "@/lib/linear-algebra/matrix";
import { createRng } from "@/lib/math/random";
import { makeObjective, getObjectiveMeta, type ObjectiveId } from "@/lib/optimization/objectives";
import { runOptimizer, type OptimizerState } from "@/lib/optimization/gradient-descent";

/**
 * Controlled comparison: plain gradient descent vs heavy-ball momentum.
 * Independent variable: the method. Controlled: objective, shape parameter,
 * learning rate, tolerance, iteration budget and — per trial — the start point.
 * Dependent variables: iterations to reach ‖∇L‖ < tol, final loss, evaluations, failures.
 */
export interface RaceConfig {
  objective: ObjectiveId;
  param: number;
  lr: number;
  beta: number;
  maxIterations: number;
  tolerance: number;
  trials: number;
  seed: number;
  /** Half-width of the uniform box around the default start used to sample starts. */
  startSpread: number;
}

export type Method = "gd" | "momentum";

export interface RaceRun {
  trial: number;
  method: Method;
  start: Vec;
  iterations: number;
  status: OptimizerState["status"];
  finalLoss: number;
  finalGradNorm: number;
  gradEvals: number;
  fEvals: number;
  /** Full trajectory (kept for the first trials only, for drawing). */
  path?: Vec[];
  losses?: number[];
}

export interface MethodSummary {
  method: Method;
  runs: number;
  converged: number;
  diverged: number;
  hitBudget: number;
  /** Median iterations over converged runs only (NaN if none converged). */
  medianIterations: number;
  meanFinalLoss: number;
}

export interface RaceResult {
  config: RaceConfig;
  runs: RaceRun[];
  summary: Record<Method, MethodSummary>;
  /** Paired comparison over trials where both methods converged. */
  paired: { bothConverged: number; momentumFaster: number; gdFaster: number; ties: number };
}

export function median(xs: number[]): number {
  if (xs.length === 0) return NaN;
  const s = [...xs].sort((a, b) => a - b);
  const m = s.length >> 1;
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
}

export function sampleStarts(cfg: Pick<RaceConfig, "objective" | "trials" | "seed" | "startSpread">): Vec[] {
  const rng = createRng(cfg.seed);
  const base = getObjectiveMeta(cfg.objective).defaultStart;
  return Array.from({ length: cfg.trials }, (_, i) =>
    i === 0 ? base.slice() : base.map((b) => b + rng.uniform(-cfg.startSpread, cfg.startSpread)),
  );
}

function summarize(method: Method, runs: RaceRun[]): MethodSummary {
  const mine = runs.filter((r) => r.method === method);
  const conv = mine.filter((r) => r.status === "converged");
  const finite = mine.filter((r) => Number.isFinite(r.finalLoss) && r.status !== "diverged");
  return {
    method,
    runs: mine.length,
    converged: conv.length,
    diverged: mine.filter((r) => r.status === "diverged").length,
    hitBudget: mine.filter((r) => r.status === "max-iterations").length,
    medianIterations: median(conv.map((r) => r.iterations)),
    meanFinalLoss: finite.length ? finite.reduce((s, r) => s + r.finalLoss, 0) / finite.length : NaN,
  };
}

export function runRace(cfg: RaceConfig, keepPaths = 8): RaceResult {
  const obj = makeObjective(cfg.objective, cfg.param);
  const starts = sampleStarts(cfg);
  const runs: RaceRun[] = [];
  starts.forEach((start, trial) => {
    for (const method of ["gd", "momentum"] as Method[]) {
      const states = runOptimizer(obj, start, {
        lr: cfg.lr,
        momentum: method === "gd" ? 0 : cfg.beta,
        maxIterations: cfg.maxIterations,
        tolerance: cfg.tolerance,
      });
      const last = states[states.length - 1];
      runs.push({
        trial,
        method,
        start,
        iterations: last.iteration,
        status: last.status,
        finalLoss: last.f,
        finalGradNorm: last.gradNorm,
        gradEvals: last.gradEvals,
        fEvals: last.fEvals,
        ...(trial < keepPaths ? { path: states.map((s) => s.w), losses: states.map((s) => s.f) } : {}),
      });
    }
  });
  const paired = { bothConverged: 0, momentumFaster: 0, gdFaster: 0, ties: 0 };
  for (let t = 0; t < starts.length; t++) {
    const g = runs[2 * t];
    const m = runs[2 * t + 1];
    if (g.status === "converged" && m.status === "converged") {
      paired.bothConverged++;
      if (m.iterations < g.iterations) paired.momentumFaster++;
      else if (g.iterations < m.iterations) paired.gdFaster++;
      else paired.ties++;
    }
  }
  return { config: cfg, runs, summary: { gd: summarize("gd", runs), momentum: summarize("momentum", runs) }, paired };
}

/** Rows suitable for CSV export (one row per trial × method; no trajectories). */
export function raceRows(r: RaceResult): Record<string, unknown>[] {
  return r.runs.map(({ path: _p, losses: _l, start, ...rest }) => ({ ...rest, start_x: start[0], start_y: start[1] }));
}
