import { describe, expect, it } from "vitest";
import { createRng } from "@/lib/math/random";
import { brownianStep, distStep, meanSquaredDisplacement, rowNormalize, stationary, walkDistribution, walkStep } from "@/lib/simulations/probability";
import { crossEntropy, entropy, expectedLength, huffman, kl, mutualInformation } from "@/lib/info/information";
import { caesar, crackCaesar, crackVigenere, factor, keyLengthScores, modPow, rsaKey, vigenere } from "@/lib/info/crypto";
import { GATES, applyGate, blochFromRho, cnot, concurrence, norm, probabilities, reduced, rho1, rot, zeroState } from "@/lib/quantum/qubit";

const TEXT = "It was the best of times, it was the worst of times, it was the age of wisdom, it was the age of foolishness, it was the epoch of belief, it was the epoch of incredulity, it was the season of light, it was the season of darkness, it was the spring of hope, it was the winter of despair.";

describe("probability universe", () => {
  it("walk distribution sums to 1 with variance t for a fair walk; simulated variance matches", () => {
    const d = walkDistribution(50, 0.5);
    expect(d.reduce((s, q) => s + q.prob, 0)).toBeCloseTo(1, 10);
    expect(d.reduce((s, q) => s + q.prob * q.x * q.x, 0)).toBeCloseTo(50, 8);
    let pos: Int32Array = new Int32Array(5000);
    const rng = createRng(1);
    for (let t = 0; t < 50; t++) pos = walkStep(pos, 0.5, rng);
    const v = Array.from(pos).reduce((s, x) => s + x * x, 0) / pos.length;
    expect(Math.abs(v - 50)).toBeLessThan(4);
  });
  it("Brownian MSD ≈ 4Dt in 2D", () => {
    const rng = createRng(2);
    const o = Array.from({ length: 4000 }, () => ({ x: 0, y: 0 }));
    let ps = o;
    for (let i = 0; i < 100; i++) ps = brownianStep(ps, 0.5, 0.1, rng);
    expect(meanSquaredDisplacement(ps, o) / (4 * 0.5 * 10)).toBeCloseTo(1, 1);
  });
  it("Markov chain converges to its stationary distribution", () => {
    const P = rowNormalize([[0.9, 0.1, 0], [0.2, 0.6, 0.2], [0.1, 0.3, 0.6]]);
    const pi = stationary(P)!;
    const piP = distStep(pi, P);
    pi.forEach((v, i) => expect(piP[i]).toBeCloseTo(v, 12));
    let d = [1, 0, 0];
    for (let i = 0; i < 300; i++) d = distStep(d, P);
    d.forEach((v, i) => expect(v).toBeCloseTo(pi[i], 8));
  });
});

describe("information theory", () => {
  it("entropy bounds, Gibbs' inequality and Huffman within one bit of H", () => {
    expect(entropy([0.25, 0.25, 0.25, 0.25])).toBeCloseTo(2, 12);
    const p = [0.5, 0.2, 0.2, 0.1], q = [0.25, 0.25, 0.25, 0.25];
    expect(kl(p, q)).toBeGreaterThan(0);
    expect(crossEntropy(p, q) - entropy(p)).toBeCloseTo(kl(p, q), 12);
    const { codes } = huffman([["a", 0.5], ["b", 0.2], ["c", 0.2], ["d", 0.1]]);
    const L = expectedLength(new Map([["a", 0.5], ["b", 0.2], ["c", 0.2], ["d", 0.1]]), codes);
    expect(L).toBeGreaterThanOrEqual(entropy(p) - 1e-12);
    expect(L).toBeLessThan(entropy(p) + 1);
    const cw = [...codes.values()];
    for (const a of cw) for (const b of cw) if (a !== b) expect(b.startsWith(a)).toBe(false); // prefix-free
  });
  it("mutual information is 0 for independence and 1 bit for a copied fair bit", () => {
    expect(mutualInformation([[0.25, 0.25], [0.25, 0.25]])).toBeCloseTo(0, 12);
    expect(mutualInformation([[0.5, 0], [0, 0.5]])).toBeCloseTo(1, 12);
  });
});

describe("cryptography", () => {
  it("Caesar and Vigenère round-trip and are cracked by frequency analysis", () => {
    expect(caesar(caesar(TEXT, 7), -7)).toBe(TEXT);
    expect(crackCaesar(caesar(TEXT, 11)).shift).toBe(11);
    const key = "LEMON";
    const ct = vigenere(TEXT, key);
    expect(vigenere(ct, key, true)).toBe(TEXT);
    const scores = keyLengthScores(ct, 8);
    expect(scores.indexOf(Math.max(...scores)) + 1).toBeGreaterThanOrEqual(5);
    expect(crackVigenere(ct, 5)).toBe(key);
  });
  it("textbook RSA: decrypt(encrypt(m)) = m and toy n factors instantly", () => {
    const k = rsaKey(61, 53, 17);
    if ("error" in k) throw new Error(k.error);
    expect(k.d).toBe(2753n);
    for (const m of [0n, 65n, 1234n, 3232n]) expect(modPow(modPow(m, k.e, k.n), k.d, k.n)).toBe(m);
    expect(factor(k.n)).toEqual([53n, 61n]);
    expect("error" in rsaKey(61, 53, 4)).toBe(true);
  });
});

describe("quantum", () => {
  it("gates are unitary on samples; H|0⟩ gives 50/50; HZH = X", () => {
    let s = applyGate(zeroState(1), GATES.H, 0);
    expect(probabilities(s)[0]).toBeCloseTo(0.5, 12);
    for (const g of Object.values(GATES)) expect(norm(applyGate(s, g, 0))).toBeCloseTo(1, 12);
    s = applyGate(applyGate(applyGate(zeroState(1), GATES.H, 0), GATES.Z, 0), GATES.H, 0);
    expect(probabilities(s)[1]).toBeCloseTo(1, 12);
  });
  it("Bloch vectors: |0⟩ → +z, H|0⟩ → +x, Ry(θ)|0⟩ → (sin θ, 0, cos θ)", () => {
    expect(blochFromRho(rho1(zeroState(1)))).toEqual([0, 0, 1]);
    const b = blochFromRho(rho1(applyGate(zeroState(1), GATES.H, 0)));
    expect(b[0]).toBeCloseTo(1, 12);
    const r = blochFromRho(rho1(applyGate(zeroState(1), rot("y", 0.7), 0)));
    expect(r[0]).toBeCloseTo(Math.sin(0.7), 12);
    expect(r[2]).toBeCloseTo(Math.cos(0.7), 12);
  });
  it("H then CNOT makes a Bell state: concurrence 1, reduced Bloch vector 0", () => {
    const bell = cnot(applyGate(zeroState(2), GATES.H, 0), 0, 1);
    const p = probabilities(bell);
    expect(p[0]).toBeCloseTo(0.5, 12);
    expect(p[3]).toBeCloseTo(0.5, 12);
    expect(concurrence(bell)).toBeCloseTo(1, 12);
    expect(Math.hypot(...blochFromRho(reduced(bell, 0)))).toBeCloseTo(0, 12);
    const prod = applyGate(applyGate(zeroState(2), GATES.H, 0), GATES.H, 1);
    expect(concurrence(prod)).toBeCloseTo(0, 12);
    expect(Math.hypot(...blochFromRho(reduced(prod, 1)))).toBeCloseTo(1, 12);
  });
});
