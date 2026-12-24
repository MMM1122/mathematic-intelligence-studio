import { describe, expect, it } from "vitest";
import { matmul, transpose } from "@/lib/linear-algebra/matrix";
import { matTex, num, rel, stripTokens, tidy, tok, vecTex } from "@/lib/reasoning/format";
import { autoExtent, dotScene, hitTest, projectionScene } from "@/lib/reasoning/scene";
import { gramSchmidt, normalEquationProjection, projectOntoColumns, subspaceProjection } from "@/lib/reasoning/subspace";
import { analyzePair, cleanVector, normalize2, objectiveAt, withAngle, withMagnitude } from "@/lib/reasoning/vector-pair";
import type { V2 } from "@/lib/linear-algebra/maps2d";

const pair = (a: V2, b: V2) => analyzePair({ a, b });
const near = (x: number[][], y: number[][]) => x.forEach((r, i) => r.forEach((v, j) => expect(v).toBeCloseTo(y[i][j], 9)));

describe("dot product of a pair", () => {
  it("matches the algebraic and geometric definitions", () => {
    const q = pair([3, 2], [2, 1]);
    expect(q.dot).toBe(8);
    expect(q.na * q.nb * Math.cos(q.theta!)).toBeCloseTo(8, 12);
    expect(q.s! * q.nb).toBeCloseTo(8, 12);
  });
  it("classifies every relation", () => {
    expect(pair([1, 2], [2, 1]).relation).toBe("acute");
    expect(pair([-2, 3], [4, 1]).relation).toBe("obtuse");
    expect(pair([-1, 2], [4, 2]).relation).toBe("orthogonal");
    expect(pair([1, 2], [3, 6]).relation).toBe("parallel");
    expect(pair([1, 2], [-3, -6]).relation).toBe("opposite");
  });
  it("leaves the angle undefined for a zero vector instead of guessing 90°", () => {
    for (const q of [pair([0, 0], [1, 2]), pair([1, 2], [0, 0]), pair([0, 0], [0, 0])]) {
      expect(q.relation).toBe("zero-vector");
      expect(q.theta).toBeNull();
      expect(q.cos).toBeNull();
      expect(q.dot).toBe(0);
    }
  });
  it("treats rounding noise as orthogonal", () => {
    const v = withAngle([1, 0], [0.3, 0.7], Math.PI / 2)!;
    const q = pair(v, [0.3, 0.7]);
    expect(q.relation).toBe("orthogonal");
  });
  it("keeps small angles accurate, where arccos would lose them", () => {
    expect(pair([1, 1e-8], [1, 0]).theta).toBeCloseTo(1e-8, 14);
  });
  it("satisfies the law of cosines for random vectors", () => {
    for (let k = 1; k < 40; k++) {
      const q = pair([Math.sin(k) * 5, Math.cos(3 * k) * 4], [Math.cos(k) * 3, Math.sin(2 * k) * 6]);
      const c2 = (q.a[0] - q.b[0]) ** 2 + (q.a[1] - q.b[1]) ** 2;
      expect(c2).toBeCloseTo(q.aa + q.bb - 2 * q.na * q.nb * Math.cos(q.theta!), 9);
    }
  });
});

describe("projection onto a line", () => {
  it("splits a into p + r with r ⟂ b", () => {
    const q = pair([2, 3], [4, 1]);
    expect(q.tStar).toBeCloseTo(11 / 17, 12);
    expect(q.p![0] + q.r![0]).toBeCloseTo(2, 12);
    expect(q.p![1] + q.r![1]).toBeCloseTo(3, 12);
    expect(q.rDotB).toBe(0);
  });
  it("gives a signed scalar projection", () => {
    expect(pair([-2, 3], [4, 1]).s!).toBeLessThan(0);
  });
  it("does not depend on the length or sign of b", () => {
    const p = pair([2, 3], [4, 1]).p!;
    for (const k of [0.001, -1, 7, 1e4]) {
      const q = pair([2, 3], [4 * k, k]).p!;
      expect(q[0]).toBeCloseTo(p[0], 9);
      expect(q[1]).toBeCloseTo(p[1], 9);
    }
  });
  it("is undefined, not infinite, when b = 0", () => {
    const q = pair([2, 3], [0, 0]);
    expect([q.s, q.tStar, q.p, q.r, q.P]).toEqual([null, null, null, null, null]);
  });
  it("has an idempotent, symmetric matrix that agrees with the vector formula", () => {
    const q = pair([2, 3], [4, 1]);
    near(matmul(q.P!, q.P!), q.P!);
    near(transpose(q.P!), q.P!);
    expect(q.P![0][0] * 2 + q.P![0][1] * 3).toBeCloseTo(q.p![0], 12);
  });
  it("minimises f(t) exactly at t*", () => {
    const q = pair([2, 3], [4, 1]);
    const best = objectiveAt(q, q.tStar!);
    expect(best.d).toBeCloseTo(0, 12);
    expect(best.d2).toBe(34);
    for (const h of [-1, -0.01, 0.01, 1]) expect(objectiveAt(q, q.tStar! + h).f).toBeGreaterThan(best.f);
    const h = 1e-6;
    expect((objectiveAt(q, 0.3 + h).f - objectiveAt(q, 0.3 - h).f) / (2 * h)).toBeCloseTo(objectiveAt(q, 0.3).d, 5);
  });
  it("stays finite at extreme magnitudes", () => {
    for (const s of [1e-9, 1e-4, 1e6]) {
      const q = pair([3 * s, 2 * s], [2 * s, s]);
      for (const x of [q.dot, q.theta, q.s, q.tStar, ...q.p!, ...q.r!, ...q.P!.flat()]) expect(Number.isFinite(x)).toBe(true);
      expect(q.tStar).toBeCloseTo(1.6, 9);
    }
  });
});

describe("editing vectors", () => {
  it("rejects non-finite input and clamps extremes", () => {
    expect(cleanVector([NaN, Infinity])).toEqual([0, 0]);
    expect(cleanVector([1e20, -1e20])).toEqual([1e6, -1e6]);
  });
  it("cannot normalise, rescale or rotate a zero vector", () => {
    expect(normalize2([0, 0])).toBeNull();
    expect(withMagnitude([0, 0], 2)).toBeNull();
    expect(withAngle([0, 0], [1, 0], 1)).toBeNull();
  });
  it("rotates without changing length, and stays on its side", () => {
    const v = withAngle([1, -2], [1, 0], 1)!;
    expect(Math.hypot(...v)).toBeCloseTo(Math.sqrt(5), 12);
    expect(v[1]).toBeLessThan(0);
    expect(pair(v, [1, 0]).theta).toBeCloseTo(1, 12);
  });
});

describe("projection onto a subspace", () => {
  const A = [[2, 0], [0, 2], [0.5, 0.5]];
  it("agrees with the normal-equation formula at full column rank", () => {
    const { P, rank, fullColumnRank } = subspaceProjection(A);
    expect([rank, fullColumnRank]).toEqual([2, true]);
    near(P, normalEquationProjection(A)!);
    near(matmul(P, P), P);
  });
  it("still projects when the columns are dependent", () => {
    const D = [[1, 2], [1, 2], [0, 0]];
    const q = projectOntoColumns(D, [3, 1, 5]);
    expect([q.rank, q.fullColumnRank]).toEqual([1, false]);
    expect(normalEquationProjection(D)).toBeNull();
    [2, 2, 0].forEach((v, i) => expect(q.p[i]).toBeCloseTo(v, 9));
    expect(q.check).toEqual([0, 0]);
  });
  it("projects everything to zero when A = 0", () => {
    const q = projectOntoColumns([[0, 0], [0, 0], [0, 0]], [1, 2, 3]);
    expect(q.rank).toBe(0);
    expect(q.p).toEqual([0, 0, 0]);
  });
  it("leaves a vector of the subspace alone", () => {
    projectOntoColumns(A, [2, 4, 1.5]).r.forEach((x) => expect(x).toBeCloseTo(0, 9));
  });
  it("orthonormalises and reports dependent columns", () => {
    const g = gramSchmidt([[1, 1, 0], [1, 0, 1], [2, 1, 1]]);
    expect(g.q[2]).toBeNull();
    const [u, v] = g.q as number[][];
    expect(u.reduce((s, x, i) => s + x * v[i], 0)).toBeCloseTo(0, 12);
  });
});

describe("number formatting", () => {
  it("separates exact decimals from rounded ones", () => {
    expect(num(0.5)).toMatchObject({ tex: "0.5", exact: true });
    expect(num(1 / 3)).toMatchObject({ tex: "0.3333", exact: false });
    expect(rel(0.5, 2)).toBe("=");
    expect(rel(0.5, 1 / 3)).toBe("\\approx");
    expect(num(0.1 + 0.2).tex).toBe("0.3");
  });
  it("never prints NaN, Infinity or a negative zero", () => {
    for (const x of [NaN, Infinity, -Infinity, -0]) expect(num(x).tex).not.toMatch(/NaN|Infinity|-0/);
    expect(vecTex([NaN, 1])).not.toContain("NaN");
    expect(tidy(0.1 + 0.2 - 0.3)).toBe(0);
  });
  it("uses scientific notation for extreme values", () => {
    expect(num(1e9).tex).toContain("10^{9}");
    expect(num(2.5e-7).tex).toContain("10^{-7}");
  });
  it("removes symbol tokens cleanly", () => {
    expect(stripTokens(`${tok("a", "\\mathbf a")}\\cdot${tok("n", `\\|${tok("b", "\\mathbf b")}\\|`)}`)).toBe("\\mathbf a\\cdot\\|\\mathbf b\\|");
    expect(matTex([[1, 2]])).toBe("\\begin{bmatrix} 1 & 2 \\end{bmatrix}");
  });
});

describe("the drawn scene", () => {
  const view = { toPx: (x: number, y: number): [number, number] => [200 + 40 * x, 200 - 40 * y] };
  it("sweeps the angle arc from b to a, on either side", () => {
    for (const [a, b] of [[[2, 3], [4, 1]], [[4, 1], [2, 3]], [[-2, 3], [4, 1]], [[-1, -2], [3, 1]]] as [V2, V2][]) {
      const arc = dotScene(pair(a, b)).find((o) => o.id === "theta")!.shape;
      if (arc.type !== "arc") throw new Error("expected an arc");
      expect(Math.cos(arc.to - Math.atan2(a[1], a[0]))).toBeCloseTo(1, 12);
      expect(Math.cos(arc.from - Math.atan2(b[1], b[0]))).toBeCloseTo(1, 12);
    }
  });
  it("puts the scalar-projection bracket on the side of the line away from a", () => {
    for (const [a, b] of [[[2, 3], [4, 1]], [[4, 1], [2, 3]]] as [V2, V2][]) {
      const s = dotScene(pair(a, b)).find((o) => o.id === "s")!.shape;
      if (s.type !== "bracket") throw new Error("expected a bracket");
      expect(s.normal[0] * a[0] + s.normal[1] * a[1]).toBeLessThan(0);
    }
  });
  it("finds the object under the pointer", () => {
    const objects = dotScene(pair([2, 3], [4, 1]));
    expect(hitTest(objects, view, view.toPx(1.5, 2.25))?.id).toBe("a");
    expect(hitTest(objects, view, view.toPx(-3, 3))).toBeNull();
  });
  it("draws nothing undefined for zero vectors", () => {
    for (const lens of ["geometry", "optimization", "matrix"] as const) {
      const scene = projectionScene(pair([2, 3], [0, 0]), 0.5, lens, 4);
      expect(scene.map((o) => o.id)).toEqual(["a"]);
    }
    expect(dotScene(pair([0, 0], [0, 0]))).toEqual([]);
  });
  it("chooses a view that contains every point", () => {
    for (const m of [1e-6, 0.3, 4, 77, 1e6]) {
      const e = autoExtent([[m, 0], [0, -m]]);
      expect(e).toBeGreaterThanOrEqual(m);
      expect(Number.isFinite(e)).toBe(true);
    }
    expect(autoExtent([[0, 0]])).toBe(4);
  });
});
