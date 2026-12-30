import { apply, det2, eig2, fromColumns, inv2, mul, trace2, type M2, type V2 } from "./maps2d";
import { eigSymmetric, qr } from "./decompositions";
import { column, dot, frobenius, identity, sub, transpose, vscale, vsub } from "./matrix";

export function orthogonalSteps(A: M2) {
  const a = column(A, 0),
    b = column(A, 1);
  const r11 = Math.hypot(...a);
  const tol = 1e-10 * Math.max(r11, Math.hypot(...b));
  // A zero residual stops unpivoted Gram–Schmidt. Householder QR remains defined.
  const house = qr(A);
  const H = identity(2).map(house.applyQt) as M2;
  const qrError = frobenius(sub(A, mul(H, house.R as M2)));
  const base = { a, b, r11, H, R: house.R, qrError };
  if (r11 <= tol) return { ...base, stop: "first" as const };
  const q1 = vscale(a, 1 / r11) as V2;
  const r12 = dot(q1, b),
    projection = vscale(q1, r12);
  const u = vsub(b, projection),
    r22 = Math.hypot(...u);
  const first = { ...base, q1, r12, projection, u, r22 };
  if (r22 <= tol) return { ...first, stop: "residual" as const };
  const q2 = vscale(u, 1 / r22) as V2;
  const Q = fromColumns(q1, q2),
    R: M2 = [
      [r11, r12],
      [0, r22],
    ];
  return {
    ...first,
    stop: null,
    q2,
    Q,
    R,
    ortho: frobenius(sub(mul(transpose(Q) as M2, Q), identity(2))),
    error: frobenius(sub(A, mul(Q, R))),
  };
}

export function eigenSteps(A: M2, x: V2) {
  const base = { y: apply(A, x), det: det2(A), tr: trace2(A) };
  const symmetric = A[0][1] === A[1][0];
  let S: M2, values: V2;
  if (symmetric) {
    const e = eigSymmetric(A);
    S = e.vectors as M2;
    values = e.values as V2;
  } else {
    const e = eig2(A);
    if (e.kind === "complex") return { ...base, stop: "complex" as const, re: e.re, im: e.im };
    const [v, w] = e.vectors;
    if (!v || !w || e.defective) return { ...base, stop: "defective" as const, lambda: e.values[0], v };
    S = fromColumns(v, w);
    values = e.values;
  }
  const inverse = symmetric ? (transpose(S) as M2) : inv2(S);
  if (!inverse) return { ...base, stop: "unstable" as const };
  const D: M2 = [
    [values[0], 0],
    [0, values[1]],
  ];
  const c = apply(inverse, x),
    scaled = apply(D, c);
  const components = scaled.map((d, i) => vscale(column(S, i), d));
  const reconstructed = mul(mul(S, D), inverse);
  return {
    ...base,
    stop: null,
    S,
    inverse,
    D,
    values,
    c,
    scaled,
    components,
    ortho: frobenius(sub(mul(transpose(S) as M2, S), identity(2))),
    error: frobenius(sub(A, reconstructed)),
    result: apply(S, scaled),
  };
}
