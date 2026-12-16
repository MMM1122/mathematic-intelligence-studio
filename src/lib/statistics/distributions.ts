/** Probability distributions: exact pmf/pdf/moments plus seeded samplers. */
import type { Rng } from "@/lib/math/random";
import { logGamma } from "@/lib/ml/high-dim";

export type DistId = "bernoulli" | "binomial" | "poisson" | "geometric" | "uniform" | "normal" | "exponential" | "beta";

export interface DistSpec {
  id: DistId;
  discrete: boolean;
  params: { key: string; label: string; min: number; max: number; step: number; def: number }[];
  tex: string;
}

export const DISTS: Record<DistId, DistSpec> = {
  bernoulli: { id: "bernoulli", discrete: true, tex: "P(X=1)=p,\\ P(X=0)=1-p", params: [{ key: "p", label: "p", min: 0, max: 1, step: 0.01, def: 0.3 }] },
  binomial: { id: "binomial", discrete: true, tex: "P(X=k)=\\binom{n}{k}p^k(1-p)^{n-k}", params: [{ key: "n", label: "n", min: 1, max: 60, step: 1, def: 20 }, { key: "p", label: "p", min: 0, max: 1, step: 0.01, def: 0.3 }] },
  poisson: { id: "poisson", discrete: true, tex: "P(X=k)=e^{-\\lambda}\\lambda^k/k!", params: [{ key: "lambda", label: "\\lambda", min: 0.1, max: 25, step: 0.1, def: 4 }] },
  geometric: { id: "geometric", discrete: true, tex: "P(X=k)=(1-p)^{k-1}p,\\ k\\ge1", params: [{ key: "p", label: "p", min: 0.02, max: 1, step: 0.01, def: 0.25 }] },
  uniform: { id: "uniform", discrete: false, tex: "f(x)=\\tfrac{1}{b-a},\\ a\\le x\\le b", params: [{ key: "a", label: "a", min: -5, max: 4, step: 0.1, def: -1 }, { key: "b", label: "b", min: -4, max: 5, step: 0.1, def: 2 }] },
  normal: { id: "normal", discrete: false, tex: "f(x)=\\tfrac{1}{\\sigma\\sqrt{2\\pi}}e^{-(x-\\mu)^2/2\\sigma^2}", params: [{ key: "mu", label: "\\mu", min: -3, max: 3, step: 0.05, def: 0 }, { key: "sigma", label: "\\sigma", min: 0.2, max: 3, step: 0.05, def: 1 }] },
  exponential: { id: "exponential", discrete: false, tex: "f(x)=\\lambda e^{-\\lambda x},\\ x\\ge0", params: [{ key: "lambda", label: "\\lambda", min: 0.1, max: 4, step: 0.05, def: 1 }] },
  beta: { id: "beta", discrete: false, tex: "f(x)=\\tfrac{x^{\\alpha-1}(1-x)^{\\beta-1}}{B(\\alpha,\\beta)}", params: [{ key: "alpha", label: "\\alpha", min: 0.3, max: 10, step: 0.1, def: 2 }, { key: "beta", label: "\\beta", min: 0.3, max: 10, step: 0.1, def: 5 }] },
};

export type P = Record<string, number>;

const logChoose = (n: number, k: number) => logGamma(n + 1) - logGamma(k + 1) - logGamma(n - k + 1);
export function logBeta(a: number, b: number): number {
  return logGamma(a) + logGamma(b) - logGamma(a + b);
}

/** pmf for discrete, pdf for continuous. */
export function density(id: DistId, p: P, x: number): number {
  switch (id) {
    case "bernoulli": return x === 1 ? p.p : x === 0 ? 1 - p.p : 0;
    case "binomial": {
      if (!Number.isInteger(x) || x < 0 || x > p.n) return 0;
      if (p.p === 0) return x === 0 ? 1 : 0;
      if (p.p === 1) return x === p.n ? 1 : 0;
      return Math.exp(logChoose(p.n, x) + x * Math.log(p.p) + (p.n - x) * Math.log(1 - p.p));
    }
    case "poisson": return Number.isInteger(x) && x >= 0 ? Math.exp(-p.lambda + x * Math.log(p.lambda) - logGamma(x + 1)) : 0;
    case "geometric": return Number.isInteger(x) && x >= 1 ? Math.pow(1 - p.p, x - 1) * p.p : 0;
    case "uniform": return p.b > p.a && x >= p.a && x <= p.b ? 1 / (p.b - p.a) : 0;
    case "normal": return Math.exp(-((x - p.mu) ** 2) / (2 * p.sigma ** 2)) / (p.sigma * Math.sqrt(2 * Math.PI));
    case "exponential": return x >= 0 ? p.lambda * Math.exp(-p.lambda * x) : 0;
    case "beta": return x > 0 && x < 1 ? Math.exp((p.alpha - 1) * Math.log(x) + (p.beta - 1) * Math.log(1 - x) - logBeta(p.alpha, p.beta)) : 0;
  }
}

export function moments(id: DistId, p: P): { mean: number; variance: number } {
  switch (id) {
    case "bernoulli": return { mean: p.p, variance: p.p * (1 - p.p) };
    case "binomial": return { mean: p.n * p.p, variance: p.n * p.p * (1 - p.p) };
    case "poisson": return { mean: p.lambda, variance: p.lambda };
    case "geometric": return { mean: 1 / p.p, variance: (1 - p.p) / (p.p * p.p) };
    case "uniform": return { mean: (p.a + p.b) / 2, variance: (p.b - p.a) ** 2 / 12 };
    case "normal": return { mean: p.mu, variance: p.sigma ** 2 };
    case "exponential": return { mean: 1 / p.lambda, variance: 1 / p.lambda ** 2 };
    case "beta": {
      const s = p.alpha + p.beta;
      return { mean: p.alpha / s, variance: (p.alpha * p.beta) / (s * s * (s + 1)) };
    }
  }
}

/** Sample with explicit, inspectable constructions (inverse CDF or counting). */
export function sample(id: DistId, p: P, rng: Rng): number {
  switch (id) {
    case "bernoulli": return rng.next() < p.p ? 1 : 0;
    case "binomial": { let k = 0; for (let i = 0; i < p.n; i++) if (rng.next() < p.p) k++; return k; }
    case "poisson": { const L = Math.exp(-p.lambda); let k = 0, q = 1; do { k++; q *= rng.next(); } while (q > L); return k - 1; }
    case "geometric": { let k = 1; while (rng.next() >= p.p && k < 10000) k++; return k; }
    case "uniform": return rng.uniform(p.a, p.b);
    case "normal": return rng.normal(p.mu, p.sigma);
    case "exponential": return -Math.log(1 - rng.next()) / p.lambda;
    case "beta": {
      // ratio of gammas via Marsaglia–Tsang
      const ga = gammaSample(p.alpha, rng), gb = gammaSample(p.beta, rng);
      return ga / (ga + gb);
    }
  }
}

export function gammaSample(a: number, rng: Rng): number {
  if (a < 1) return gammaSample(a + 1, rng) * Math.pow(rng.next() || 1e-12, 1 / a);
  const d = a - 1 / 3, c = 1 / Math.sqrt(9 * d);
  for (;;) {
    const x = rng.normal();
    const v = (1 + c * x) ** 3;
    if (v <= 0) continue;
    const u = rng.next();
    if (Math.log(u || 1e-300) < 0.5 * x * x + d - d * v + d * Math.log(v)) return d * v;
  }
}

/** Correlated bivariate normal: (x, ρx + √(1−ρ²) z). */
export function bivariateNormal(n: number, rho: number, rng: Rng, sx = 1, sy = 1): [number, number][] {
  return Array.from({ length: n }, () => {
    const a = rng.normal(), b = rng.normal();
    return [sx * a, sy * (rho * a + Math.sqrt(1 - rho * rho) * b)];
  });
}
