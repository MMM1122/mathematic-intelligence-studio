/**
 * State-vector simulation of one or two qubits. Amplitudes are complex numbers [re, im].
 * Two-qubit basis order: |q1 q0⟩ = |00⟩, |01⟩, |10⟩, |11⟩ (index = 2·q1 + q0).
 */
import type { Rng } from "@/lib/math/random";
export type C = [number, number];
export type State = C[];
export type Gate2 = [[C, C], [C, C]];

export const c = (re: number, im = 0): C => [re, im];
export const cmul = (a: C, b: C): C => [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]];
export const cadd = (a: C, b: C): C => [a[0] + b[0], a[1] + b[1]];
export const cconj = (a: C): C => [a[0], -a[1]];
export const abs2 = (a: C): number => a[0] * a[0] + a[1] * a[1];
const s2 = Math.SQRT1_2;

export const GATES: Record<string, Gate2> = {
  I: [[c(1), c(0)], [c(0), c(1)]],
  X: [[c(0), c(1)], [c(1), c(0)]],
  Y: [[c(0), c(0, -1)], [c(0, 1), c(0)]],
  Z: [[c(1), c(0)], [c(0), c(-1)]],
  H: [[c(s2), c(s2)], [c(s2), c(-s2)]],
  S: [[c(1), c(0)], [c(0), c(0, 1)]],
  T: [[c(1), c(0)], [c(0), c(s2, s2)]],
};
export function rot(axis: "x" | "y" | "z", theta: number): Gate2 {
  const co = Math.cos(theta / 2), si = Math.sin(theta / 2);
  if (axis === "x") return [[c(co), c(0, -si)], [c(0, -si), c(co)]];
  if (axis === "y") return [[c(co), c(-si)], [c(si), c(co)]];
  return [[c(co, -si), c(0)], [c(0), c(co, si)]];
}

export function zeroState(nQubits: 1 | 2): State {
  const s: State = Array.from({ length: 1 << nQubits }, () => c(0));
  s[0] = c(1);
  return s;
}
/** Apply a single-qubit gate to qubit k (0 = rightmost). */
export function applyGate(s: State, G: Gate2, k: number): State {
  const out: State = s.map(() => c(0));
  const bit = 1 << k;
  for (let i = 0; i < s.length; i++) {
    if (i & bit) continue;
    const j = i | bit;
    out[i] = cadd(cmul(G[0][0], s[i]), cmul(G[0][1], s[j]));
    out[j] = cadd(cmul(G[1][0], s[i]), cmul(G[1][1], s[j]));
  }
  return out;
}
/** CNOT with control qubit `ctrl` and target `tgt`. */
export function cnot(s: State, ctrl: number, tgt: number): State {
  const out = s.slice();
  for (let i = 0; i < s.length; i++) if (i & (1 << ctrl) && !(i & (1 << tgt))) {
    const j = i | (1 << tgt);
    [out[i], out[j]] = [s[j], s[i]];
  }
  return out;
}
export function probabilities(s: State): number[] {
  return s.map(abs2);
}
export function norm(s: State): number {
  return Math.sqrt(probabilities(s).reduce((a, b) => a + b, 0));
}
export function measureAll(s: State, rng: Rng): number {
  const u = rng.next();
  let acc = 0;
  const p = probabilities(s);
  for (let i = 0; i < p.length; i++) {
    acc += p[i];
    if (u < acc) return i;
  }
  return p.length - 1;
}
/** Bloch vector of a (possibly mixed) single-qubit reduced state ρ = ½(I + r·σ). */
export function blochFromRho(rho: [[C, C], [C, C]]): [number, number, number] {
  return [2 * rho[0][1][0] + 0, -2 * rho[0][1][1] + 0, rho[0][0][0] - rho[1][1][0] + 0];
}
export function rho1(s: State): [[C, C], [C, C]] {
  const [a, b] = s;
  return [[c(abs2(a)), cmul(a, cconj(b))], [cmul(b, cconj(a)), c(abs2(b))]];
}
/** Reduced density matrix of qubit k in a two-qubit pure state (partial trace over the other). */
export function reduced(s: State, k: 0 | 1): [[C, C], [C, C]] {
  const rho: [[C, C], [C, C]] = [[c(0), c(0)], [c(0), c(0)]];
  const other = 1 - k;
  for (let o = 0; o < 2; o++)
    for (let a = 0; a < 2; a++)
      for (let b = 0; b < 2; b++) {
        const ia = (a << k) | (o << other), ib = (b << k) | (o << other);
        rho[a][b] = cadd(rho[a][b], cmul(s[ia], cconj(s[ib])));
      }
  return rho;
}
/** Concurrence of a pure two-qubit state: 2|α₀₀α₁₁ − α₀₁α₁₀| (0 = product, 1 = maximally entangled). */
export function concurrence(s: State): number {
  const d = cadd(cmul(s[0], s[3]), cmul(c(-1), cmul(s[1], s[2])));
  return 2 * Math.sqrt(abs2(d));
}
