/** Information theory: entropy, divergences and Huffman coding (bits, log base 2). */
export function entropy(p: number[]): number {
  return -p.reduce((s, v) => (v > 0 ? s + v * Math.log2(v) : s), 0);
}
export function crossEntropy(p: number[], q: number[]): number {
  return -p.reduce((s, v, i) => (v > 0 ? s + v * Math.log2(q[i]) : s), 0);
}
/** KL(p‖q) = H(p, q) − H(p) ≥ 0, infinite when q = 0 where p > 0. */
export function kl(p: number[], q: number[]): number {
  return p.reduce((s, v, i) => (v > 0 ? s + v * Math.log2(v / q[i]) : s), 0);
}
export function normalize(w: number[]): number[] {
  const s = w.reduce((a, b) => a + b, 0);
  return s > 0 ? w.map((v) => v / s) : w.map(() => 1 / w.length);
}
export function symbolCounts(text: string): Map<string, number> {
  const m = new Map<string, number>();
  for (const ch of text) m.set(ch, (m.get(ch) ?? 0) + 1);
  return m;
}

export interface HuffNode { weight: number; symbol?: string; left?: HuffNode; right?: HuffNode }
/** Huffman tree (deterministic tie-breaking by insertion order). */
export function huffman(weights: [string, number][]): { root: HuffNode | null; codes: Map<string, string> } {
  if (!weights.length) return { root: null, codes: new Map() };
  let nodes: (HuffNode & { order: number })[] = weights.map(([symbol, weight], i) => ({ symbol, weight, order: i }));
  let order = nodes.length;
  while (nodes.length > 1) {
    nodes.sort((a, b) => a.weight - b.weight || a.order - b.order);
    const [a, b] = nodes;
    nodes = [...nodes.slice(2), { weight: a.weight + b.weight, left: a, right: b, order: order++ }];
  }
  const codes = new Map<string, string>();
  const walk = (n: HuffNode, code: string) => {
    if (n.symbol !== undefined) codes.set(n.symbol, code || "0");
    if (n.left) walk(n.left, code + "0");
    if (n.right) walk(n.right, code + "1");
  };
  walk(nodes[0], "");
  return { root: nodes[0], codes };
}
export function expectedLength(p: Map<string, number>, codes: Map<string, string>): number {
  let s = 0;
  for (const [sym, pr] of p) s += pr * (codes.get(sym)?.length ?? 0);
  return s;
}
/** Binary entropy H(p). */
export function h2(p: number): number {
  return entropy([p, 1 - p]);
}
/** Mutual information of a 2×2 joint table. */
export function mutualInformation(joint: number[][]): number {
  const px = joint.map((r) => r[0] + r[1]);
  const py = [joint[0][0] + joint[1][0], joint[0][1] + joint[1][1]];
  let s = 0;
  for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) if (joint[i][j] > 0) s += joint[i][j] * Math.log2(joint[i][j] / (px[i] * py[j]));
  return s;
}
