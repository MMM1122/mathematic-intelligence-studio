import { lstsq } from "@/lib/linear-algebra/decompositions";
export function residualLoss(r: number, kind: number, weight = 1) {
  const a = Math.abs(r);
  if (kind === 2) return { loss: a + Math.log1p(Math.exp(-2 * a)), derivative: Math.tanh(r) };
  if (kind === 3 && a > 1) return { loss: a - 0.5, derivative: Math.sign(r) };
  const s = kind === 1 ? weight : 1;
  return { loss: (s * r * r) / 2, derivative: s * r };
}
export function robust(X: number[][], kind: number, w = X.map(() => 1)) {
  if (!X.length || (kind === 1 && (!w.some((x) => x > 0) || w.some((x) => x < 0)))) return null;
  let b = 0,
    m = 0;
  for (let k = 0; k < (kind < 2 ? 1 : 50); k++) {
    const scales = X.map(([x, y], i) => {
      const r = b + m * x - y;
      return Math.sqrt(kind === 1 ? w[i] : Math.abs(r) < 1e-10 ? 1 : residualLoss(r, kind).derivative / r);
    });
    const fit = lstsq(
      X.map(([x], i) => [scales[i], x * scales[i]]),
      X.map(([, y], i) => y * scales[i]),
    );
    if (fit.rank < 2) return null;
    [b, m] = fit.x;
  }
  return {
    b,
    m,
    rows: X.map(([x, y], i) => {
      const r = b + m * x - y,
        { loss, derivative } = residualLoss(r, kind, w[i]);
      return [x, y, r, loss, x * derivative];
    }),
  };
}
