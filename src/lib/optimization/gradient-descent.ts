import type { Vec } from "@/lib/linear-algebra/matrix";
import { norm2 } from "@/lib/linear-algebra/matrix";
import { eigSymmetric } from "@/lib/linear-algebra/decompositions";
import type { Objective } from "./objectives";

export interface OptimizerState {
  iteration: number;
  w: Vec;
  /** Velocity (momentum buffer). Zero for plain gradient descent. */
  v: Vec;
  f: number;
  grad: Vec;
  gradNorm: number;
  /** Cumulative objective and gradient evaluations. */
  fEvals: number;
  gradEvals: number;
  status: "running" | "converged" | "diverged" | "max-iterations";
}

export interface OptimizerConfig {
  lr: number;
  /** Heavy-ball momentum β ∈ [0, 1). β = 0 is plain gradient descent. */
  momentum: number;
  maxIterations: number;
  /** Stop when ‖∇L‖ falls below this value. */
  tolerance: number;
  /** Declare divergence when |L| or ‖w‖ exceed this value. */
  divergenceThreshold: number;
}

export const DEFAULT_CONFIG: OptimizerConfig = {
  lr: 0.1,
  momentum: 0,
  maxIterations: 200,
  tolerance: 1e-6,
  divergenceThreshold: 1e8,
};

/** One plain gradient descent update: w(t+1) = w(t) − η ∇L(w(t)). */
export function gradientDescentStep(w: Vec, grad: Vec, lr: number): Vec {
  return w.map((wi, i) => wi - lr * grad[i]);
}

/** Heavy-ball momentum: v(t+1) = β v(t) − η ∇L(w(t)),  w(t+1) = w(t) + v(t+1). */
export function momentumStep(w: Vec, v: Vec, grad: Vec, lr: number, beta: number): { w: Vec; v: Vec } {
  const vNext = v.map((vi, i) => beta * vi - lr * grad[i]);
  return { w: w.map((wi, i) => wi + vNext[i]), v: vNext };
}

export function initialState(obj: Objective, w0: Vec): OptimizerState {
  const g = obj.grad(w0);
  return {
    iteration: 0,
    w: w0.slice(),
    v: w0.map(() => 0),
    f: obj.f(w0),
    grad: g,
    gradNorm: norm2(g),
    fEvals: 1,
    gradEvals: 1,
    status: "running",
  };
}

/** Advance the optimizer by exactly one iteration. Pure: returns a new state. */
export function advance(obj: Objective, s: OptimizerState, cfg: OptimizerConfig): OptimizerState {
  if (s.status !== "running") return s;
  const { w, v } =
    cfg.momentum > 0 ? momentumStep(s.w, s.v, s.grad, cfg.lr, cfg.momentum) : { w: gradientDescentStep(s.w, s.grad, cfg.lr), v: s.v };
  const f = obj.f(w);
  const g = obj.grad(w);
  const gn = norm2(g);
  const iteration = s.iteration + 1;
  let status: OptimizerState["status"] = "running";
  if (!Number.isFinite(f) || Math.abs(f) > cfg.divergenceThreshold || norm2(w) > cfg.divergenceThreshold || !Number.isFinite(gn))
    status = "diverged";
  else if (gn < cfg.tolerance) status = "converged";
  else if (iteration >= cfg.maxIterations) status = "max-iterations";
  return { iteration, w, v, f, grad: g, gradNorm: gn, fEvals: s.fEvals + 1, gradEvals: s.gradEvals + 1, status };
}

export function runOptimizer(obj: Objective, w0: Vec, cfg: Partial<OptimizerConfig> = {}): OptimizerState[] {
  const c = { ...DEFAULT_CONFIG, ...cfg };
  const states = [initialState(obj, w0)];
  if (states[0].gradNorm < c.tolerance) states[0].status = "converged";
  while (states[states.length - 1].status === "running") {
    states.push(advance(obj, states[states.length - 1], c));
  }
  return states;
}

export interface QuadraticAnalysis {
  lambdaMin: number;
  lambdaMax: number;
  conditionNumber: number;
  /** Fixed-step GD converges on this quadratic iff 0 < η < 2/λ_max. */
  maxStableLr: number;
  /** η* = 2/(λ_min + λ_max) minimises the worst-case contraction factor. */
  optimalLr: number;
  /** Worst-case contraction factor max_i |1 − η λ_i| for the given η. */
  contraction: (lr: number) => number;
}

/**
 * Convergence analysis that is only valid for a positive-definite quadratic
 * L(w) = ½ wᵀHw (+ linear terms): the error evolves as e(t+1) = (I − ηH) e(t).
 */
export function analyzeQuadratic(H: number[][]): QuadraticAnalysis {
  const { values } = eigSymmetric(H);
  const lambdaMax = values[0];
  const lambdaMin = values[values.length - 1];
  if (lambdaMin <= 0) throw new Error("analyzeQuadratic: Hessian must be positive definite");
  return {
    lambdaMin,
    lambdaMax,
    conditionNumber: lambdaMax / lambdaMin,
    maxStableLr: 2 / lambdaMax,
    optimalLr: 2 / (lambdaMin + lambdaMax),
    contraction: (lr) => Math.max(...values.map((l) => Math.abs(1 - lr * l))),
  };
}

export type Regime = "converging-monotone" | "converging-oscillating" | "borderline" | "diverging";

/** Classify fixed-step GD behaviour on a positive-definite quadratic. */
export function classifyQuadraticRegime(H: number[][], lr: number): Regime {
  const a = analyzeQuadratic(H);
  const rho = a.contraction(lr);
  if (Math.abs(rho - 1) < 1e-9) return "borderline";
  if (rho > 1) return "diverging";
  return lr * a.lambdaMax > 1 ? "converging-oscillating" : "converging-monotone";
}
