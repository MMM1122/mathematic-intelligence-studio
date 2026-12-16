/** Multivariable calculus on ℝ² → ℝ and ℝ² → ℝ²: analytic derivatives with finite-difference checks. */
export type V2 = [number, number];
export type H2 = [[number, number], [number, number]];

export interface ScalarField {
  id: string;
  tex: string;
  f: (x: number, y: number) => number;
  grad: (x: number, y: number) => V2;
  hess: (x: number, y: number) => H2;
  domain: [number, number, number, number];
}

export const FIELDS: Record<string, ScalarField> = {
  bowl: {
    id: "bowl", tex: "f(x,y) = x^2 + 2y^2", domain: [-3, 3, -3, 3],
    f: (x, y) => x * x + 2 * y * y, grad: (x, y) => [2 * x, 4 * y], hess: () => [[2, 0], [0, 4]],
  },
  saddle: {
    id: "saddle", tex: "f(x,y) = x^2 - y^2", domain: [-3, 3, -3, 3],
    f: (x, y) => x * x - y * y, grad: (x, y) => [2 * x, -2 * y], hess: () => [[2, 0], [0, -2]],
  },
  waves: {
    id: "waves", tex: "f(x,y) = \\sin x \\cos y", domain: [-3.5, 3.5, -3.5, 3.5],
    f: (x, y) => Math.sin(x) * Math.cos(y),
    grad: (x, y) => [Math.cos(x) * Math.cos(y), -Math.sin(x) * Math.sin(y)],
    hess: (x, y) => [[-Math.sin(x) * Math.cos(y), -Math.cos(x) * Math.sin(y)], [-Math.cos(x) * Math.sin(y), -Math.sin(x) * Math.cos(y)]],
  },
  quartic: {
    id: "quartic", tex: "f(x,y) = x^4 - 2x^2 + y^2 + xy", domain: [-2.2, 2.2, -2.2, 2.2],
    f: (x, y) => x ** 4 - 2 * x * x + y * y + x * y,
    grad: (x, y) => [4 * x ** 3 - 4 * x + y, 2 * y + x],
    hess: (x) => [[12 * x * x - 4, 1], [1, 2]],
  },
};

export function fdGrad(f: (x: number, y: number) => number, x: number, y: number, h = 1e-5): V2 {
  return [(f(x + h, y) - f(x - h, y)) / (2 * h), (f(x, y + h) - f(x, y - h)) / (2 * h)];
}
export function fdHess(f: (x: number, y: number) => number, x: number, y: number, h = 1e-4): H2 {
  const fxx = (f(x + h, y) - 2 * f(x, y) + f(x - h, y)) / (h * h);
  const fyy = (f(x, y + h) - 2 * f(x, y) + f(x, y - h)) / (h * h);
  const fxy = (f(x + h, y + h) - f(x + h, y - h) - f(x - h, y + h) + f(x - h, y - h)) / (4 * h * h);
  return [[fxx, fxy], [fxy, fyy]];
}
/** Eigenvalues of a symmetric 2×2 matrix (ascending). */
export function symEig(H: H2): [number, number] {
  const m = (H[0][0] + H[1][1]) / 2;
  const r = Math.hypot((H[0][0] - H[1][1]) / 2, H[0][1]);
  return [m - r, m + r];
}
export type Curvature = "convex" | "concave" | "saddle" | "degenerate";
export function classifyHessian(H: H2, tol = 1e-9): Curvature {
  const [a, b] = symEig(H);
  if (a > tol) return "convex";
  if (b < -tol) return "concave";
  if (a < -tol && b > tol) return "saddle";
  return "degenerate";
}
/** Second-order Taylor model of f around p, evaluated at q. */
export function quadraticModel(F: ScalarField, p: V2, q: V2): number {
  const g = F.grad(p[0], p[1]);
  const H = F.hess(p[0], p[1]);
  const d: V2 = [q[0] - p[0], q[1] - p[1]];
  return F.f(p[0], p[1]) + g[0] * d[0] + g[1] * d[1] + 0.5 * (d[0] * (H[0][0] * d[0] + H[0][1] * d[1]) + d[1] * (H[1][0] * d[0] + H[1][1] * d[1]));
}

// ---------- vector maps ℝ² → ℝ² and their Jacobians
export interface VectorMap {
  id: string;
  tex: string;
  g: (u: number, v: number) => V2;
  J: (u: number, v: number) => H2;
  domain: [number, number, number, number];
}
export const MAPS: Record<string, VectorMap> = {
  polar: {
    id: "polar", tex: "(r,\\theta) \\mapsto (r\\cos\\theta,\\, r\\sin\\theta)", domain: [0.2, 2.2, -1.5, 1.5],
    g: (r, th) => [r * Math.cos(th), r * Math.sin(th)],
    J: (r, th) => [[Math.cos(th), -r * Math.sin(th)], [Math.sin(th), r * Math.cos(th)]],
  },
  swirl: {
    id: "swirl", tex: "(u,v) \\mapsto (u + 0.4\\sin v,\; v + 0.4\\sin u)", domain: [-2, 2, -2, 2],
    g: (u, v) => [u + 0.4 * Math.sin(v), v + 0.4 * Math.sin(u)],
    J: (u, v) => [[1, 0.4 * Math.cos(v)], [0.4 * Math.cos(u), 1]],
  },
  square: {
    id: "square", tex: "(u,v) \\mapsto (u^2 - v^2,\; 2uv)", domain: [-1.4, 1.4, -1.4, 1.4],
    g: (u, v) => [u * u - v * v, 2 * u * v],
    J: (u, v) => [[2 * u, -2 * v], [2 * v, 2 * u]],
  },
};
export function fdJacobian(g: (u: number, v: number) => V2, u: number, v: number, h = 1e-6): H2 {
  const a = g(u + h, v), b = g(u - h, v), c = g(u, v + h), d = g(u, v - h);
  return [[(a[0] - b[0]) / (2 * h), (c[0] - d[0]) / (2 * h)], [(a[1] - b[1]) / (2 * h), (c[1] - d[1]) / (2 * h)]];
}

// ---------- chain rule along a path t ↦ (x(t), y(t))
export interface Path {
  id: string;
  tex: string;
  p: (t: number) => V2;
  dp: (t: number) => V2;
}
export const PATHS: Record<string, Path> = {
  circle: { id: "circle", tex: "(2\\cos t,\\, 2\\sin t)", p: (t) => [2 * Math.cos(t), 2 * Math.sin(t)], dp: (t) => [-2 * Math.sin(t), 2 * Math.cos(t)] },
  line: { id: "line", tex: "(t - 3,\\, 0.5t - 1.5)", p: (t) => [t - 3, 0.5 * t - 1.5], dp: () => [1, 0.5] },
  lissajous: { id: "lissajous", tex: "(2\\sin t,\\, 1.5\\sin 2t)", p: (t) => [2 * Math.sin(t), 1.5 * Math.sin(2 * t)], dp: (t) => [2 * Math.cos(t), 3 * Math.cos(2 * t)] },
};
/** d/dt f(p(t)) = ∇f(p(t)) · p′(t). */
export function chainRuleDerivative(F: ScalarField, P: Path, t: number): number {
  const [x, y] = P.p(t);
  const g = F.grad(x, y);
  const d = P.dp(t);
  return g[0] * d[0] + g[1] * d[1];
}
