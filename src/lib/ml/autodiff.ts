// Fixed DAG. A parent can occur twice, so add every edge contribution.
export function autodiff(x: number, y: number, seed: number, step: number, h = 1e-5) {
  const values = [x, y, x * y, (x * y) ** 2, (x * y) ** 2 + x * y];
  const edges: number[][][] = [
    [],
    [],
    [
      [0, y],
      [1, x],
    ],
    [[2, 2 * x * y]],
    [
      [2, 1],
      [3, 1],
    ],
  ];
  const tangent = [+(seed === 0), +(seed === 1), 0, 0, 0],
    adj = [0, 0, 0, 0, Number(step >= 4)];
  for (let i = 2; i <= Math.min(4, 1 + step); i++) for (const [j, d] of edges[i]) tangent[i] += d * tangent[j];
  for (let i = 4; i >= Math.max(2, 9 - step); i--) for (const [j, d] of edges[i]) adj[j] += adj[i] * d;
  const f = (s: number) => {
    const u = seed === 0 ? (x + s) * y : x * (y + s);
    return u * u + u;
  };
  return { values, tangent, adj, diff: (f(h) - f(-h)) / (2 * h) };
}
