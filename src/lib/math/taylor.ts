/** Taylor polynomials with exact derivative formulas for a few standard functions. */
export type TaylorFn = "sin" | "cos" | "exp" | "log1p" | "geometric";

export const TAYLOR_FUNCTIONS: Record<TaylorFn, { label: string; tex: string; f: (x: number) => number; deriv: (k: number, a: number) => number; domain: [number, number]; radius: (a: number) => number }> = {
  sin: { label: "sin x", tex: "\\sin x", f: Math.sin, deriv: (k, a) => Math.sin(a + (k * Math.PI) / 2), domain: [-10, 10], radius: () => Infinity },
  cos: { label: "cos x", tex: "\\cos x", f: Math.cos, deriv: (k, a) => Math.cos(a + (k * Math.PI) / 2), domain: [-10, 10], radius: () => Infinity },
  exp: { label: "eˣ", tex: "e^x", f: Math.exp, deriv: (_k, a) => Math.exp(a), domain: [-5, 4], radius: () => Infinity },
  log1p: {
    label: "ln(1 + x)",
    tex: "\\ln(1+x)",
    f: (x) => (x > -1 ? Math.log1p(x) : NaN),
    deriv: (k, a) => (k === 0 ? Math.log1p(a) : ((k % 2 === 1 ? 1 : -1) * factorial(k - 1)) / Math.pow(1 + a, k)),
    domain: [-1.5, 4],
    radius: (a) => 1 + a,
  },
  geometric: {
    label: "1/(1 − x)",
    tex: "\\frac{1}{1-x}",
    f: (x) => (x !== 1 ? 1 / (1 - x) : NaN),
    deriv: (k, a) => factorial(k) / Math.pow(1 - a, k + 1),
    domain: [-3, 3],
    radius: (a) => Math.abs(1 - a),
  },
};

export function factorial(n: number): number {
  let r = 1;
  for (let i = 2; i <= n; i++) r *= i;
  return r;
}

/** Coefficients c_k = f^(k)(a)/k! for k = 0..n. */
export function taylorCoefficients(fn: TaylorFn, a: number, n: number): number[] {
  return Array.from({ length: n + 1 }, (_, k) => TAYLOR_FUNCTIONS[fn].deriv(k, a) / factorial(k));
}

export function evalTaylor(coefs: number[], a: number, x: number): number {
  // Horner's rule in (x − a)
  const h = x - a;
  let s = 0;
  for (let k = coefs.length - 1; k >= 0; k--) s = s * h + coefs[k];
  return s;
}
