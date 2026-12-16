import { describe, expect, it } from "vitest";
import { createRng } from "@/lib/math/random";
import { ACT, batchGrad, initNet, predict, sgdStep, paramCount, type Net } from "@/lib/ml/neural-net";
import { makeDataset, accuracy } from "@/lib/ml/classification";

const clone = (n: Net): Net => JSON.parse(JSON.stringify(n));

describe("neural network", () => {
  it("activation derivatives match finite differences", () => {
    for (const a of ["tanh", "sigmoid", "relu"] as const)
      for (const z of [-1.3, 0.4, 2.1]) expect(ACT[a].df(z)).toBeCloseTo((ACT[a].f(z + 1e-6) - ACT[a].f(z - 1e-6)) / 2e-6, 5);
  });

  it("backprop gradient equals a finite-difference gradient for every parameter", () => {
    for (const act of ["tanh", "sigmoid"] as const) {
      const net = initNet([2, 4, 3, 1], act, createRng(3));
      const X = [[0.3, -0.7], [1.1, 0.2], [-0.5, 0.9]];
      const y = [1, 0, 1];
      const g = batchGrad(net, X, y, 0.01);
      const h = 1e-6;
      net.layers.forEach((L, l) =>
        L.W.forEach((row, j) =>
          row.forEach((_, k) => {
            const up = clone(net);
            up.layers[l].W[j][k] += h;
            const dn = clone(net);
            dn.layers[l].W[j][k] -= h;
            const fd = (batchGrad(up, X, y, 0.01).loss - batchGrad(dn, X, y, 0.01).loss) / (2 * h);
            expect(g.dW[l][j][k]).toBeCloseTo(fd, 6);
          }),
        ),
      );
      net.layers.forEach((L, l) =>
        L.b.forEach((_, j) => {
          const up = clone(net);
          up.layers[l].b[j] += h;
          const dn = clone(net);
          dn.layers[l].b[j] -= h;
          expect(g.db[l][j]).toBeCloseTo((batchGrad(up, X, y, 0.01).loss - batchGrad(dn, X, y, 0.01).loss) / (2 * h), 6);
        }),
      );
    }
  });

  it("learns XOR, which no linear model can", () => {
    const d = makeDataset("xor", 120, 0.05, createRng(1));
    let net = initNet([2, 8, 1], "tanh", createRng(2));
    for (let t = 0; t < 1500; t++) net = sgdStep(net, batchGrad(net, d.X, d.y), 0.5);
    expect(accuracy(d.X.map((x) => (predict(net, x) >= 0.5 ? 1 : 0)), d.y)).toBeGreaterThan(0.95);
    expect(paramCount(net)).toBe(2 * 8 + 8 + 8 + 1);
  });

  it("sigmoid hidden layers pass back smaller gradients to early layers than tanh (vanishing gradients)", () => {
    const d = makeDataset("moons", 60, 0, createRng(4));
    const sizes = [2, 8, 8, 8, 8, 1];
    const s = batchGrad(initNet(sizes, "sigmoid", createRng(5)), d.X, d.y).layerGradNorm;
    const t = batchGrad(initNet(sizes, "tanh", createRng(5)), d.X, d.y).layerGradNorm;
    expect(s[0] / s[s.length - 1]).toBeLessThan(t[0] / t[t.length - 1]);
  });
});
