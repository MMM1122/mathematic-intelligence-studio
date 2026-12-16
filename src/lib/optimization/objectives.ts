import type { Vec, Mat } from "@/lib/linear-algebra/matrix";

export type ObjectiveId = "isotropic" | "anisotropic" | "rosenbrock" | "saddle" | "multimodal";

export interface Objective {
  id: ObjectiveId;
  /** Objective-specific shape parameter exposed as the "curvature" control. */
  param: number;
  f: (w: Vec) => number;
  grad: (w: Vec) => Vec;
  hessian: (w: Vec) => Mat;
  /** Plot window [xmin, xmax, ymin, ymax]. */
  domain: [number, number, number, number];
  /** Known stationary points for annotation. */
  stationary: { w: Vec; kind: "minimum" | "saddle" | "maximum" }[];
  /** True when f is a positive-definite quadratic (constant Hessian). */
  quadratic: boolean;
  texFormula: string;
}

export interface ObjectiveMeta {
  id: ObjectiveId;
  name: { en: string; zh: string };
  paramLabel: { en: string; zh: string };
  paramRange: [number, number, number];
  defaultParam: number;
  defaultStart: Vec;
  defaultLr: number;
}

export const OBJECTIVES: ObjectiveMeta[] = [
  {
    id: "isotropic",
    name: { en: "Isotropic quadratic", zh: "各向同性二次函数" },
    paramLabel: { en: "Curvature a", zh: "曲率 a" },
    paramRange: [0.2, 4, 0.1],
    defaultParam: 1,
    defaultStart: [2.5, 2],
    defaultLr: 0.3,
  },
  {
    id: "anisotropic",
    name: { en: "Anisotropic quadratic", zh: "各向异性二次函数" },
    paramLabel: { en: "Condition number κ", zh: "条件数 κ" },
    paramRange: [1, 30, 0.5],
    defaultParam: 10,
    defaultStart: [2.6, 1.2],
    defaultLr: 0.15,
  },
  {
    id: "rosenbrock",
    name: { en: "Rosenbrock valley", zh: "Rosenbrock 香蕉谷" },
    paramLabel: { en: "Valley steepness b", zh: "谷壁陡度 b" },
    paramRange: [1, 100, 1],
    defaultParam: 10,
    defaultStart: [-1.4, 1.6],
    defaultLr: 0.01,
  },
  {
    id: "saddle",
    name: { en: "Saddle with two minima", zh: "鞍点与双极小值" },
    paramLabel: { en: "Saddle depth c", zh: "鞍点深度 c" },
    paramRange: [0.2, 3, 0.1],
    defaultParam: 1,
    defaultStart: [2.5, 0.02],
    defaultLr: 0.1,
  },
  {
    id: "multimodal",
    name: { en: "Non-convex, many local minima", zh: "非凸多局部极小值" },
    paramLabel: { en: "Bowl strength s", zh: "碗形强度 s" },
    paramRange: [0.01, 0.5, 0.01],
    defaultParam: 0.05,
    defaultStart: [3.5, 2.8],
    defaultLr: 0.2,
  },
];

export function getObjectiveMeta(id: ObjectiveId): ObjectiveMeta {
  const m = OBJECTIVES.find((o) => o.id === id);
  if (!m) throw new Error(`Unknown objective ${id}`);
  return m;
}

export function makeObjective(id: ObjectiveId, param: number): Objective {
  switch (id) {
    case "isotropic": {
      const a = param;
      return {
        id,
        param,
        f: ([x, y]) => 0.5 * a * (x * x + y * y),
        grad: ([x, y]) => [a * x, a * y],
        hessian: () => [
          [a, 0],
          [0, a],
        ],
        domain: [-3, 3, -3, 3],
        stationary: [{ w: [0, 0], kind: "minimum" }],
        quadratic: true,
        texFormula: `L(w) = \\tfrac{${fmtTex(a)}}{2}\\,(w_1^2 + w_2^2)`,
      };
    }
    case "anisotropic": {
      // eigenvalues 1 and κ : condition number κ
      const k = param;
      return {
        id,
        param,
        f: ([x, y]) => 0.5 * (x * x + k * y * y),
        grad: ([x, y]) => [x, k * y],
        hessian: () => [
          [1, 0],
          [0, k],
        ],
        domain: [-3, 3, -3, 3],
        stationary: [{ w: [0, 0], kind: "minimum" }],
        quadratic: true,
        texFormula: `L(w) = \\tfrac12\\,(w_1^2 + ${fmtTex(k)}\\,w_2^2)`,
      };
    }
    case "rosenbrock": {
      const b = param;
      return {
        id,
        param,
        f: ([x, y]) => (1 - x) ** 2 + b * (y - x * x) ** 2,
        grad: ([x, y]) => [-2 * (1 - x) - 4 * b * x * (y - x * x), 2 * b * (y - x * x)],
        hessian: ([x, y]) => [
          [2 - 4 * b * (y - 3 * x * x), -4 * b * x],
          [-4 * b * x, 2 * b],
        ],
        domain: [-2, 2, -1, 3],
        stationary: [{ w: [1, 1], kind: "minimum" }],
        quadratic: false,
        texFormula: `L(w) = (1-w_1)^2 + ${fmtTex(b)}\\,(w_2 - w_1^2)^2`,
      };
    }
    case "saddle": {
      const c = param;
      const m = Math.sqrt(c);
      return {
        id,
        param,
        f: ([x, y]) => 0.5 * x * x - 0.5 * c * y * y + 0.25 * y ** 4,
        grad: ([x, y]) => [x, -c * y + y ** 3],
        hessian: ([, y]) => [
          [1, 0],
          [0, -c + 3 * y * y],
        ],
        domain: [-3, 3, -2.5, 2.5],
        stationary: [
          { w: [0, 0], kind: "saddle" },
          { w: [0, m], kind: "minimum" },
          { w: [0, -m], kind: "minimum" },
        ],
        quadratic: false,
        texFormula: `L(w) = \\tfrac12 w_1^2 - \\tfrac{${fmtTex(c)}}{2} w_2^2 + \\tfrac14 w_2^4`,
      };
    }
    case "multimodal": {
      const s = param;
      return {
        id,
        param,
        f: ([x, y]) => s * (x * x + y * y) - Math.cos(x) * Math.cos(y),
        grad: ([x, y]) => [2 * s * x + Math.sin(x) * Math.cos(y), 2 * s * y + Math.cos(x) * Math.sin(y)],
        hessian: ([x, y]) => [
          [2 * s + Math.cos(x) * Math.cos(y), -Math.sin(x) * Math.sin(y)],
          [-Math.sin(x) * Math.sin(y), 2 * s + Math.cos(x) * Math.cos(y)],
        ],
        domain: [-4.5, 4.5, -4.5, 4.5],
        stationary: [{ w: [0, 0], kind: "minimum" }],
        quadratic: false,
        texFormula: `L(w) = ${fmtTex(s)}\\,\\|w\\|^2 - \\cos w_1 \\cos w_2`,
      };
    }
  }
}

function fmtTex(x: number): string {
  return Number.isInteger(x) ? String(x) : x.toFixed(2).replace(/0+$/, "");
}

/** Central finite-difference gradient, used to verify analytic gradients. */
export function finiteDifferenceGradient(f: (w: Vec) => number, w: Vec, h = 1e-6): Vec {
  return w.map((_, i) => {
    const wp = w.slice();
    const wm = w.slice();
    wp[i] += h;
    wm[i] -= h;
    return (f(wp) - f(wm)) / (2 * h);
  });
}
