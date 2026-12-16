/**
 * Classical ciphers, frequency analysis and textbook RSA with tiny numbers.
 * Educational only: none of this is secure.
 */
export const ENGLISH_FREQ = [8.17, 1.49, 2.78, 4.25, 12.7, 2.23, 2.02, 6.09, 6.97, 0.15, 0.77, 4.03, 2.41, 6.75, 7.51, 1.93, 0.1, 5.99, 6.33, 9.06, 2.76, 0.98, 2.36, 0.15, 1.97, 0.07].map((x) => x / 100);
const A = 65;

const shiftChar = (c: string, k: number) => {
  const code = c.charCodeAt(0);
  if (code >= 65 && code <= 90) return String.fromCharCode(((code - 65 + k) % 26 + 26) % 26 + 65);
  if (code >= 97 && code <= 122) return String.fromCharCode(((code - 97 + k) % 26 + 26) % 26 + 97);
  return c;
};
export function caesar(text: string, k: number): string {
  return [...text].map((c) => shiftChar(c, k)).join("");
}
export function vigenere(text: string, key: string, decrypt = false): string {
  const ks = key.toUpperCase().replace(/[^A-Z]/g, "");
  if (!ks) return text;
  let j = 0;
  return [...text]
    .map((c) => {
      if (!/[a-z]/i.test(c)) return c;
      const k = ks.charCodeAt(j++ % ks.length) - A;
      return shiftChar(c, decrypt ? -k : k);
    })
    .join("");
}
export function letterFreq(text: string): number[] {
  const f = new Array(26).fill(0);
  let n = 0;
  for (const c of text.toUpperCase()) {
    const i = c.charCodeAt(0) - A;
    if (i >= 0 && i < 26) { f[i]++; n++; }
  }
  return n ? f.map((v) => v / n) : f;
}
/** χ² distance of observed letter frequencies from English, for a candidate shift. */
export function chiSquared(freq: number[], shift: number): number {
  let s = 0;
  for (let i = 0; i < 26; i++) {
    const e = ENGLISH_FREQ[i];
    const o = freq[(i + shift) % 26];
    s += (o - e) ** 2 / e;
  }
  return s;
}
export function crackCaesar(cipher: string): { shift: number; scores: number[] } {
  const f = letterFreq(cipher);
  const scores = Array.from({ length: 26 }, (_, k) => chiSquared(f, k));
  return { shift: scores.indexOf(Math.min(...scores)), scores };
}
export function indexOfCoincidence(text: string): number {
  const letters = text.toUpperCase().replace(/[^A-Z]/g, "");
  const n = letters.length;
  if (n < 2) return 0;
  const c = new Array(26).fill(0);
  for (const ch of letters) c[ch.charCodeAt(0) - A]++;
  return c.reduce((s, v) => s + v * (v - 1), 0) / (n * (n - 1));
}
/** Average IoC of the columns for each key length 1..maxLen (English ≈ 0.066, random ≈ 0.038). */
export function keyLengthScores(cipher: string, maxLen = 12): number[] {
  const letters = cipher.toUpperCase().replace(/[^A-Z]/g, "");
  return Array.from({ length: maxLen }, (_, i) => {
    const L = i + 1;
    let s = 0;
    for (let c = 0; c < L; c++) s += indexOfCoincidence(letters.split("").filter((_, j) => j % L === c).join(""));
    return s / L;
  });
}
export function crackVigenere(cipher: string, keyLen: number): string {
  const letters = cipher.toUpperCase().replace(/[^A-Z]/g, "");
  let key = "";
  for (let c = 0; c < keyLen; c++) key += String.fromCharCode(A + crackCaesar(letters.split("").filter((_, j) => j % keyLen === c).join("")).shift);
  return key;
}

// ---------- number theory and RSA (BigInt)
export function gcd(a: bigint, b: bigint): bigint {
  while (b) [a, b] = [b, a % b];
  return a < 0n ? -a : a;
}
export function modPow(b: bigint, e: bigint, m: bigint): bigint {
  let r = 1n;
  b %= m;
  if (b < 0n) b += m;
  while (e > 0n) {
    if (e & 1n) r = (r * b) % m;
    b = (b * b) % m;
    e >>= 1n;
  }
  return r;
}
export function modInverse(a: bigint, m: bigint): bigint | null {
  let [r0, r1] = [((a % m) + m) % m, m];
  let [s0, s1] = [1n, 0n];
  while (r1) {
    const q = r0 / r1;
    [r0, r1] = [r1, r0 - q * r1];
    [s0, s1] = [s1, s0 - q * s1];
  }
  return r0 === 1n ? ((s0 % m) + m) % m : null;
}
export function isPrime(n: number): boolean {
  if (n < 2 || !Number.isInteger(n)) return false;
  for (let d = 2; d * d <= n; d++) if (n % d === 0) return false;
  return true;
}
export interface RsaKey { p: bigint; q: bigint; n: bigint; phi: bigint; e: bigint; d: bigint }
export function rsaKey(p: number, q: number, e: number): RsaKey | { error: string } {
  if (!isPrime(p) || !isPrime(q)) return { error: "p and q must be prime" };
  if (p === q) return { error: "p and q must differ" };
  const P = BigInt(p), Q = BigInt(q), n = P * Q, phi = (P - 1n) * (Q - 1n), E = BigInt(e);
  if (E <= 1n || E >= phi || gcd(E, phi) !== 1n) return { error: "e must satisfy 1 < e < φ(n) and gcd(e, φ(n)) = 1" };
  return { p: P, q: Q, n, phi, e: E, d: modInverse(E, phi)! };
}
/** Trial-division factoring: instant for toy n, which is why real RSA uses 2048-bit n. */
export function factor(n: bigint): [bigint, bigint] | null {
  for (let d = 2n; d * d <= n; d++) if (n % d === 0n) return [d, n / d];
  return null;
}
