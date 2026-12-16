/**
 * Restricted mathematical expression language.
 *
 * Expressions are parsed with Math.js into an abstract syntax tree, every node is
 * checked against an explicit whitelist, and the tree is compiled into a closure that
 * we wrote ourselves. Math.js `evaluate`, JavaScript `eval` and `Function` are never used.
 */
import { parse, type MathNode } from "mathjs";

export const MAX_EXPRESSION_LENGTH = 300;
export const MAX_NODES = 250;
export const MAX_PARAMETERS = 8;

type Fn = (...a: number[]) => number;

const FUNCTIONS: Record<string, { fn: Fn; arity: [number, number] }> = {
  sin: { fn: Math.sin, arity: [1, 1] },
  cos: { fn: Math.cos, arity: [1, 1] },
  tan: { fn: Math.tan, arity: [1, 1] },
  asin: { fn: Math.asin, arity: [1, 1] },
  acos: { fn: Math.acos, arity: [1, 1] },
  atan: { fn: Math.atan, arity: [1, 1] },
  atan2: { fn: Math.atan2, arity: [2, 2] },
  sinh: { fn: Math.sinh, arity: [1, 1] },
  cosh: { fn: Math.cosh, arity: [1, 1] },
  tanh: { fn: Math.tanh, arity: [1, 1] },
  exp: { fn: Math.exp, arity: [1, 1] },
  log: { fn: (x, b) => (b === undefined ? Math.log(x) : Math.log(x) / Math.log(b)), arity: [1, 2] },
  ln: { fn: Math.log, arity: [1, 1] },
  log10: { fn: Math.log10, arity: [1, 1] },
  log2: { fn: Math.log2, arity: [1, 1] },
  sqrt: { fn: Math.sqrt, arity: [1, 1] },
  cbrt: { fn: Math.cbrt, arity: [1, 1] },
  abs: { fn: Math.abs, arity: [1, 1] },
  sign: { fn: Math.sign, arity: [1, 1] },
  floor: { fn: Math.floor, arity: [1, 1] },
  ceil: { fn: Math.ceil, arity: [1, 1] },
  round: { fn: Math.round, arity: [1, 1] },
  min: { fn: Math.min, arity: [2, 4] },
  max: { fn: Math.max, arity: [2, 4] },
  pow: { fn: Math.pow, arity: [2, 2] },
  mod: { fn: (a, b) => a - b * Math.floor(a / b), arity: [2, 2] },
};

const CONSTANTS: Record<string, number> = {
  pi: Math.PI,
  PI: Math.PI,
  "π": Math.PI,
  e: Math.E,
  tau: 2 * Math.PI,
  "τ": 2 * Math.PI,
  phi: (1 + Math.sqrt(5)) / 2,
};

const OPERATORS: Record<string, Fn> = {
  add: (a, b) => a + b,
  subtract: (a, b) => a - b,
  multiply: (a, b) => a * b,
  divide: (a, b) => a / b,
  pow: (a, b) => Math.pow(a, b),
  mod: (a, b) => a - b * Math.floor(a / b),
  unaryMinus: (a) => -a,
  unaryPlus: (a) => a,
};

export const ALLOWED_FUNCTIONS = Object.keys(FUNCTIONS);
const PARAM_NAME = /^[A-Za-z][A-Za-z0-9_]{0,11}$/;

export type Evaluator = (scope: Record<string, number>) => number;

export interface CompiledExpression {
  source: string;
  evaluate: Evaluator;
  /** Free symbols that are neither constants nor the declared variables. */
  parameters: string[];
  /** Variables actually referenced. */
  variables: string[];
  tex: string;
}

export class ExpressionError extends Error {}

/**
 * Validate and compile an expression.
 * @param variables Names supplied by the caller (e.g. ["x", "time"]).
 */
export function compileExpression(source: string, variables: string[]): CompiledExpression {
  const text = source.trim();
  if (!text) throw new ExpressionError("Expression is empty.");
  if (text.length > MAX_EXPRESSION_LENGTH) throw new ExpressionError(`Expression is longer than ${MAX_EXPRESSION_LENGTH} characters.`);
  // Reject characters that never appear in a valid formula of this language.
  if (/[=;{}[\]"'`\\:?!<>&|@#$]/.test(text)) throw new ExpressionError("Only arithmetic, whitelisted functions, variables and parameters are allowed.");
  let root: MathNode;
  try {
    root = parse(text);
  } catch (e) {
    throw new ExpressionError(`Syntax error: ${(e as Error).message}`);
  }
  let count = 0;
  const params = new Set<string>();
  const used = new Set<string>();
  const varSet = new Set(variables);

  const build = (node: MathNode, depth: number): Evaluator => {
    if (++count > MAX_NODES) throw new ExpressionError("Expression is too complex.");
    if (depth > 60) throw new ExpressionError("Expression is nested too deeply.");
    switch (node.type) {
      case "ConstantNode": {
        const v = (node as unknown as { value: unknown }).value;
        if (typeof v !== "number" || !Number.isFinite(v)) throw new ExpressionError("Only finite real number literals are allowed.");
        return () => v;
      }
      case "SymbolNode": {
        const name = (node as unknown as { name: string }).name;
        if (varSet.has(name)) {
          used.add(name);
          return (s) => (Object.prototype.hasOwnProperty.call(s, name) ? s[name] : NaN);
        }
        if (Object.prototype.hasOwnProperty.call(CONSTANTS, name)) {
          const c = CONSTANTS[name];
          return () => c;
        }
        if (Object.prototype.hasOwnProperty.call(FUNCTIONS, name)) throw new ExpressionError(`"${name}" is a function and needs parentheses.`);
        if (!PARAM_NAME.test(name) || name in Object.prototype || name.startsWith("__"))
          throw new ExpressionError(`"${name}" is not an allowed name.`);
        params.add(name);
        if (params.size > MAX_PARAMETERS) throw new ExpressionError(`At most ${MAX_PARAMETERS} parameters are supported.`);
        return (s) => (Object.prototype.hasOwnProperty.call(s, name) ? s[name] : 0);
      }
      case "ParenthesisNode":
        return build((node as unknown as { content: MathNode }).content, depth + 1);
      case "OperatorNode": {
        const op = node as unknown as { fn: string; args: MathNode[] };
        const f = Object.prototype.hasOwnProperty.call(OPERATORS, op.fn) ? OPERATORS[op.fn] : undefined;
        if (!f) throw new ExpressionError(`Operator "${op.fn}" is not allowed.`);
        const args = op.args.map((a) => build(a, depth + 1));
        if (args.length === 1) {
          const [a] = args;
          return (s) => f(a(s));
        }
        if (args.length === 2) {
          const [a, b] = args;
          return (s) => f(a(s), b(s));
        }
        throw new ExpressionError("Unexpected operator arity.");
      }
      case "FunctionNode": {
        const fnNode = node as unknown as { fn: MathNode; args: MathNode[] };
        if (fnNode.fn.type !== "SymbolNode") throw new ExpressionError("Only direct calls of whitelisted functions are allowed.");
        const name = (fnNode.fn as unknown as { name: string }).name;
        const spec = Object.prototype.hasOwnProperty.call(FUNCTIONS, name) ? FUNCTIONS[name] : undefined;
        if (!spec) throw new ExpressionError(`Function "${name}" is not allowed. Allowed: ${ALLOWED_FUNCTIONS.join(", ")}.`);
        const [lo, hi] = spec.arity;
        if (fnNode.args.length < lo || fnNode.args.length > hi) throw new ExpressionError(`${name} expects ${lo === hi ? lo : `${lo}–${hi}`} argument(s).`);
        const args = fnNode.args.map((a) => build(a, depth + 1));
        return (s) => spec.fn(...args.map((a) => a(s)));
      }
      default:
        throw new ExpressionError(`${node.type.replace("Node", "")} expressions are not allowed (no assignment, property access, matrices, conditionals or definitions).`);
    }
  };

  const evaluate = build(root, 0);
  let tex = text;
  try {
    tex = root.toTex({ parenthesis: "keep", implicit: "hide" });
  } catch {
    /* keep raw text */
  }
  return { source: text, evaluate, parameters: [...params].sort(), variables: [...used], tex };
}

/** Evaluate safely: returns NaN for non-finite or exploding values instead of throwing. */
export function safeEval(ev: Evaluator, scope: Record<string, number>, limit = 1e6): number {
  let v: number;
  try {
    v = ev(scope);
  } catch {
    return NaN;
  }
  if (!Number.isFinite(v) || Math.abs(v) > limit) return NaN;
  return v;
}
