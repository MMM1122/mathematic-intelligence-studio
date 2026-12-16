export interface Complex {
  re: number;
  im: number;
}

export interface Epicycle {
  /** Integer frequency k (cycles per period). */
  freq: number;
  amp: number;
  phase: number;
  re: number;
  im: number;
}

/**
 * Discrete Fourier transform of a closed path z_n = x_n + i y_n:
 *   c_k = (1/N) Σ_n z_n e^{−2πikn/N},  k = −N/2 … N/2 − 1.
 * Then z(t) = Σ_k c_k e^{2πikt} reproduces the path exactly at the samples.
 */
export function dft(points: Complex[]): Epicycle[] {
  const N = points.length;
  const out: Epicycle[] = [];
  const kMin = -Math.floor(N / 2);
  for (let k = kMin; k < kMin + N; k++) {
    let re = 0;
    let im = 0;
    for (let n = 0; n < N; n++) {
      const ang = (-2 * Math.PI * k * n) / N;
      re += points[n].re * Math.cos(ang) - points[n].im * Math.sin(ang);
      im += points[n].re * Math.sin(ang) + points[n].im * Math.cos(ang);
    }
    re /= N;
    im /= N;
    out.push({ freq: k, re, im, amp: Math.hypot(re, im), phase: Math.atan2(im, re) });
  }
  return out;
}

/** Sort by decreasing amplitude (the order in which epicycles are drawn). */
export function sortByAmplitude(c: Epicycle[]): Epicycle[] {
  return c.slice().sort((a, b) => b.amp - a.amp);
}

/** Evaluate the truncated series at normalised time t ∈ [0, 1). */
export function evaluateSeries(c: Epicycle[], t: number): Complex {
  let re = 0;
  let im = 0;
  for (const e of c) {
    const ang = 2 * Math.PI * e.freq * t + e.phase;
    re += e.amp * Math.cos(ang);
    im += e.amp * Math.sin(ang);
  }
  return { re, im };
}

/** Resample a polyline to N points equally spaced by arc length (closing the loop). */
export function resampleClosed(pts: Complex[], N: number): Complex[] {
  if (pts.length < 2) return pts;
  const loop = [...pts, pts[0]];
  const cum = [0];
  for (let i = 1; i < loop.length; i++) cum.push(cum[i - 1] + Math.hypot(loop[i].re - loop[i - 1].re, loop[i].im - loop[i - 1].im));
  const L = cum[cum.length - 1];
  if (L === 0) return Array.from({ length: N }, () => ({ ...pts[0] }));
  const out: Complex[] = [];
  let j = 1;
  for (let i = 0; i < N; i++) {
    const s = (L * i) / N;
    while (cum[j] < s) j++;
    const t = (s - cum[j - 1]) / (cum[j] - cum[j - 1] || 1);
    out.push({ re: loop[j - 1].re + t * (loop[j].re - loop[j - 1].re), im: loop[j - 1].im + t * (loop[j].im - loop[j - 1].im) });
  }
  return out;
}

/** Square wave partial sum: (4/π) Σ_{k odd ≤ 2K−1} sin(k x)/k. */
export function squareWavePartialSum(x: number, terms: number): number {
  let s = 0;
  for (let i = 0; i < terms; i++) {
    const k = 2 * i + 1;
    s += Math.sin(k * x) / k;
  }
  return (4 / Math.PI) * s;
}

/** Built-in closed shapes for Fourier Studio. */
export function presetShape(name: "heart" | "star" | "square" | "trefoil", N = 256): Complex[] {
  const pts: Complex[] = [];
  for (let i = 0; i < N; i++) {
    const t = (2 * Math.PI * i) / N;
    switch (name) {
      case "heart":
        pts.push({ re: 16 * Math.sin(t) ** 3 / 16, im: (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) / 16 });
        break;
      case "star": {
        const r = 0.55 + 0.45 * Math.cos(5 * t) ** 2 * (Math.cos(5 * t) > 0 ? 1 : 0.3);
        pts.push({ re: r * Math.cos(t), im: r * Math.sin(t) });
        break;
      }
      case "trefoil":
        pts.push({ re: (Math.sin(t) + 2 * Math.sin(2 * t)) / 3, im: (Math.cos(t) - 2 * Math.cos(2 * t)) / 3 });
        break;
      case "square": {
        const side = Math.floor((4 * i) / N);
        const u = ((4 * i) / N) % 1;
        const c = [
          [-1, -1],
          [1, -1],
          [1, 1],
          [-1, 1],
        ];
        const a = c[side];
        const b = c[(side + 1) % 4];
        pts.push({ re: 0.8 * (a[0] + (b[0] - a[0]) * u), im: 0.8 * (a[1] + (b[1] - a[1]) * u) });
        break;
      }
    }
  }
  return pts;
}
