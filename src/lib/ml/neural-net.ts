import type { Rng } from "@/lib/math/random";

/** A small fully-connected network for 2-D binary classification, written out explicitly. */
export type Activation = "tanh" | "relu" | "sigmoid";

export const ACT: Record<Activation, { f: (z: number) => number; df: (z: number) => number }> = {
  tanh: { f: Math.tanh, df: (z) => 1 - Math.tanh(z) ** 2 },
  relu: { f: (z) => (z > 0 ? z : 0), df: (z) => (z > 0 ? 1 : 0) },
  sigmoid: { f: (z) => 1 / (1 + Math.exp(-z)), df: (z) => { const s = 1 / (1 + Math.exp(-z)); return s * (1 - s); } },
};

export interface Layer {
  /** W[j][i]: weight from input i to unit j. */
  W: number[][];
  b: number[];
}

export interface Net {
  sizes: number[]; // e.g. [2, 8, 8, 1]
  layers: Layer[];
  act: Activation;
}

/** Glorot-style uniform initialisation (He-style scale for ReLU). */
export function initNet(sizes: number[], act: Activation, rng: Rng): Net {
  const layers: Layer[] = [];
  for (let l = 1; l < sizes.length; l++) {
    const fanIn = sizes[l - 1];
    const fanOut = sizes[l];
    const lim = act === "relu" ? Math.sqrt(6 / fanIn) : Math.sqrt(6 / (fanIn + fanOut));
    layers.push({
      W: Array.from({ length: fanOut }, () => Array.from({ length: fanIn }, () => rng.uniform(-lim, lim))),
      b: new Array(fanOut).fill(act === "relu" ? 0.01 : 0),
    });
  }
  return { sizes, layers, act };
}

export interface Trace {
  /** Pre-activations z^(l) and activations a^(l) for every layer; a[0] = input. */
  z: number[][];
  a: number[][];
}

/** Forward pass. Hidden layers use the chosen activation; the output unit uses the sigmoid. */
export function forward(net: Net, x: number[]): Trace {
  const a: number[][] = [x];
  const z: number[][] = [x];
  net.layers.forEach((L, l) => {
    const last = l === net.layers.length - 1;
    const zl = L.W.map((row, j) => row.reduce((s, w, i) => s + w * a[l][i], L.b[j]));
    z.push(zl);
    a.push(zl.map((v) => (last ? ACT.sigmoid.f(v) : ACT[net.act].f(v))));
  });
  return { z, a };
}

export const predict = (net: Net, x: number[]) => forward(net, x).a[net.sizes.length - 1][0];

/** Binary cross-entropy, computed stably from the output pre-activation. */
export function bce(zOut: number, y: number): number {
  return (zOut > 0 ? zOut + Math.log1p(Math.exp(-zOut)) : Math.log1p(Math.exp(zOut))) - y * zOut;
}

export interface Grads {
  dW: number[][][];
  db: number[][];
  /** δ^(l) = ∂L/∂z^(l) for the traced example (index 0 = first hidden layer). */
  delta: number[][];
}

/** Backpropagation for one example: reverse-mode chain rule through the trace. */
export function backward(net: Net, tr: Trace, y: number): Grads {
  const Lc = net.layers.length;
  const delta: number[][] = new Array(Lc);
  // sigmoid output + cross-entropy: ∂L/∂z_out = a_out − y
  delta[Lc - 1] = [tr.a[Lc][0] - y];
  for (let l = Lc - 2; l >= 0; l--) {
    const next = net.layers[l + 1];
    delta[l] = tr.z[l + 1].map((zj, j) => ACT[net.act].df(zj) * next.W.reduce((s, row, k) => s + row[j] * delta[l + 1][k], 0));
  }
  const dW = net.layers.map((L, l) => L.W.map((row, j) => row.map((_, i) => delta[l][j] * tr.a[l][i])));
  const db = delta.map((d) => d.slice());
  return { dW, db, delta };
}

export interface BatchResult {
  loss: number;
  dW: number[][][];
  db: number[][];
  /** Mean ‖∂L/∂W^(l)‖_F per layer: shows how strongly each layer is being updated. */
  layerGradNorm: number[];
}

/** Mean loss and gradient over a batch, plus (λ/2)Σ‖W‖² weight decay. */
export function batchGrad(net: Net, X: number[][], y: number[], lambda = 0): BatchResult {
  const dW = net.layers.map((L) => L.W.map((r) => r.map(() => 0)));
  const db = net.layers.map((L) => L.b.map(() => 0));
  let loss = 0;
  const n = X.length;
  for (let i = 0; i < n; i++) {
    const tr = forward(net, X[i]);
    loss += bce(tr.z[tr.z.length - 1][0], y[i]) / n;
    const g = backward(net, tr, y[i]);
    g.dW.forEach((Wl, l) => Wl.forEach((row, j) => row.forEach((v, k) => (dW[l][j][k] += v / n))));
    g.db.forEach((bl, l) => bl.forEach((v, j) => (db[l][j] += v / n)));
  }
  net.layers.forEach((L, l) =>
    L.W.forEach((row, j) =>
      row.forEach((w, k) => {
        dW[l][j][k] += lambda * w;
        loss += (lambda / 2) * w * w;
      }),
    ),
  );
  const layerGradNorm = dW.map((Wl) => Math.sqrt(Wl.flat().reduce((s, v) => s + v * v, 0)));
  return { loss, dW, db, layerGradNorm };
}

export function sgdStep(net: Net, g: { dW: number[][][]; db: number[][] }, lr: number): Net {
  return {
    ...net,
    layers: net.layers.map((L, l) => ({
      W: L.W.map((row, j) => row.map((w, k) => w - lr * g.dW[l][j][k])),
      b: L.b.map((b, j) => b - lr * g.db[l][j]),
    })),
  };
}

export const paramCount = (net: Net) => net.layers.reduce((s, L) => s + L.W.length * (L.W[0]?.length ?? 0) + L.b.length, 0);
