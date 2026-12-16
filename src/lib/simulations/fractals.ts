/**
 * Escape-time iteration z ← z² + c. Returns a smooth (continuous) iteration count, or
 * Infinity if |z| stayed ≤ R for maxIter steps (treated as "in the set" at this resolution).
 */
export function escapeTime(zx: number, zy: number, cx: number, cy: number, maxIter: number, R = 256): number {
  let x = zx;
  let y = zy;
  for (let i = 0; i < maxIter; i++) {
    const x2 = x * x;
    const y2 = y * y;
    if (x2 + y2 > R * R) {
      // smooth colouring: ν = i + 1 − log₂(log|z|)
      return i + 1 - Math.log2(Math.log(Math.sqrt(x2 + y2)));
    }
    y = 2 * x * y + cy;
    x = x2 - y2 + cx;
  }
  return Infinity;
}

export const mandelbrot = (cx: number, cy: number, maxIter: number) => escapeTime(0, 0, cx, cy, maxIter);
export const julia = (zx: number, zy: number, c: [number, number], maxIter: number) => escapeTime(zx, zy, c[0], c[1], maxIter);

/** Main cardioid / period-2 bulb test (exact membership for those regions). */
export function inMainCardioidOrBulb(cx: number, cy: number): boolean {
  const q = (cx - 0.25) ** 2 + cy * cy;
  if (q * (q + (cx - 0.25)) <= 0.25 * cy * cy) return true;
  return (cx + 1) ** 2 + cy * cy <= 1 / 16;
}

export interface Branch {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  depth: number;
}

/**
 * Binary fractal tree: each branch spawns two children rotated by ±angle (plus an
 * asymmetry offset), scaled by `ratio`. `sway` adds a depth-weighted rotation.
 */
export function fractalTree(depth: number, angle: number, ratio: number, asym = 0, sway = 0, length = 1): Branch[] {
  const out: Branch[] = [];
  const grow = (x: number, y: number, dir: number, len: number, d: number) => {
    const x2 = x + len * Math.cos(dir);
    const y2 = y + len * Math.sin(dir);
    out.push({ x1: x, y1: y, x2, y2, depth: d });
    if (d >= depth) return;
    const s = sway * (d + 1) * 0.15;
    grow(x2, y2, dir + angle + asym + s, len * ratio, d + 1);
    grow(x2, y2, dir - angle + asym + s, len * ratio, d + 1);
  };
  grow(0, 0, Math.PI / 2, length, 0);
  return out;
}

/** Total length of the tree: Σ_{d=0}^{D} 2^d r^d L (exact). */
export function treeLength(depth: number, ratio: number, length = 1): number {
  let s = 0;
  for (let d = 0; d <= depth; d++) s += Math.pow(2 * ratio, d) * length;
  return s;
}
