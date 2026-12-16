/**
 * Deterministic pseudo-random number generation.
 * mulberry32: a small, fast 32-bit generator. Identical seeds always produce
 * identical sequences, which makes every stochastic experiment reproducible.
 */
export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return function next() {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export interface Rng {
  /** Uniform in [0, 1). */
  next(): number;
  uniform(a: number, b: number): number;
  /** Standard normal via Box–Muller (deterministic given the seed). */
  normal(mean?: number, sd?: number): number;
  int(maxExclusive: number): number;
  seed: number;
}

export function createRng(seed: number): Rng {
  const base = mulberry32(seed);
  let spare: number | null = null;
  return {
    seed,
    next: base,
    uniform(a, b) {
      return a + (b - a) * base();
    },
    normal(mean = 0, sd = 1) {
      if (spare !== null) {
        const s = spare;
        spare = null;
        return mean + sd * s;
      }
      let u = 0;
      while (u <= Number.EPSILON) u = base();
      const v = base();
      const r = Math.sqrt(-2 * Math.log(u));
      spare = r * Math.sin(2 * Math.PI * v);
      return mean + sd * r * Math.cos(2 * Math.PI * v);
    },
    int(maxExclusive) {
      return Math.floor(base() * maxExclusive);
    },
  };
}

/** A fresh random seed for the "Randomize" control (not used inside simulations). */
export function randomSeed(): number {
  return Math.floor(Math.random() * 1_000_000);
}
