import { describe, expect, it } from "vitest";
import { det, diag, identity, matmul, matvec, maxAbsDiff, transpose, type Mat } from "@/lib/linear-algebra/matrix";
import { eigSymmetric, lstsq, rank, svd, svd2x2 } from "@/lib/linear-algebra/decompositions";
import { createRng } from "@/lib/math/random";

const recon = (A: Mat) => {
  const { U, S, V } = svd(A);
  return matmul(matmul(U, diag(S)), transpose(V));
};

describe("matrix transformations", () => {
  it("rotation by 90° maps e1 to e2 and preserves length", () => {
    const R = [
      [0, -1],
      [1, 0],
    ];
    expect(matvec(R, [1, 0])).toEqual([0, 1]);
    expect(det(R)).toBeCloseTo(1, 12);
  });
  it("reflection has determinant −1", () => {
    expect(det([[1, 0], [0, -1]])).toBeCloseTo(-1, 12);
  });
  it("shear has determinant 1 and projection has determinant 0", () => {
    expect(det([[1, 1.5], [0, 1]])).toBeCloseTo(1, 12);
    expect(det([[1, 0], [0, 0]])).toBe(0);
  });
  it("composition order: (AB)x = A(Bx)", () => {
    const A = [[2, 1], [0, 1]];
    const B = [[0, -1], [1, 0]];
    const x = [0.3, -1.7];
    const lhs = matvec(matmul(A, B), x);
    const rhs = matvec(A, matvec(B, x));
    lhs.forEach((v, i) => expect(v).toBeCloseTo(rhs[i], 12));
  });
});

describe("SVD", () => {
  const rng = createRng(7);
  const cases: Mat[] = [
    [[2, 1], [1, 3]],
    [[1, 0], [0, -1]],
    [[0, 1], [1, 0]],
    [[1, 2], [2, 4]],
    [[0, 0], [0, 0]],
    [[3, 0], [0, 0.001]],
    Array.from({ length: 5 }, () => Array.from({ length: 3 }, () => rng.normal())),
    Array.from({ length: 3 }, () => Array.from({ length: 6 }, () => rng.normal())),
  ];
  it.each(cases.map((c, i) => [i, c] as const))("reconstructs A = UΣVᵀ (case %i)", (_, A) => {
    expect(maxAbsDiff(recon(A), A)).toBeLessThan(1e-10);
  });
  it.each(cases.map((c, i) => [i, c] as const))("U and V have orthonormal columns (case %i)", (_, A) => {
    const { U, V } = svd(A);
    const r = U[0].length;
    expect(maxAbsDiff(matmul(transpose(U), U), identity(r))).toBeLessThan(1e-10);
    expect(maxAbsDiff(matmul(transpose(V), V), identity(V[0].length))).toBeLessThan(1e-10);
  });
  it("singular values are non-negative and sorted", () => {
    for (const A of cases) {
      const { S } = svd(A);
      S.forEach((s, i) => {
        expect(s).toBeGreaterThanOrEqual(0);
        if (i > 0) expect(s).toBeLessThanOrEqual(S[i - 1] + 1e-12);
      });
    }
  });
  it("|det A| equals the product of singular values for 2×2", () => {
    const A = [[1.3, -0.4], [0.7, 2.2]];
    const { S } = svd(A);
    expect(S[0] * S[1]).toBeCloseTo(Math.abs(det(A)), 10);
  });
  it("svd2x2 chooses V as a proper rotation and puts reflections in U", () => {
    const A = [[1, 0.5], [0.2, -1]];
    const { U, S, V } = svd2x2(A);
    expect(det(V)).toBeCloseTo(1, 10);
    expect(Math.sign(det(U))).toBe(Math.sign(det(A)));
    expect(maxAbsDiff(matmul(matmul(U, diag(S)), transpose(V)), A)).toBeLessThan(1e-10);
  });
  it("detects rank of singular matrices", () => {
    expect(rank([[1, 2], [2, 4]])).toBe(1);
    expect(rank([[0, 0], [0, 0]])).toBe(0);
    expect(rank([[1, 0], [0, 1]])).toBe(2);
  });
});

describe("symmetric eigendecomposition", () => {
  it("satisfies S v = λ v with orthonormal vectors", () => {
    const S = [[4, 1, 0.5], [1, 3, 0.2], [0.5, 0.2, 1]];
    const { values, vectors } = eigSymmetric(S);
    for (let k = 0; k < 3; k++) {
      const v = vectors.map((r) => r[k]);
      const Sv = matvec(S, v);
      Sv.forEach((x, i) => expect(x).toBeCloseTo(values[k] * v[i], 10));
    }
    expect(maxAbsDiff(matmul(transpose(vectors), vectors), identity(3))).toBeLessThan(1e-10);
    expect(values[0]).toBeGreaterThanOrEqual(values[1]);
  });
});

describe("least squares", () => {
  it("matches the exact solution of a consistent system", () => {
    const A = [[1, 1], [1, 2], [1, 3]];
    const b = [3, 5, 7]; // 1 + 2x
    const { x } = lstsq(A, b);
    expect(x[0]).toBeCloseTo(1, 10);
    expect(x[1]).toBeCloseTo(2, 10);
  });
  it("residual is orthogonal to the column space (normal equations hold)", () => {
    const rng = createRng(3);
    const A = Array.from({ length: 20 }, () => [1, rng.normal(), rng.normal()]);
    const b = A.map(() => rng.normal());
    const { x } = lstsq(A, b);
    const r = b.map((bi, i) => bi - A[i].reduce((s, a, j) => s + a * x[j], 0));
    const Atr = matvec(transpose(A), r);
    Atr.forEach((v) => expect(Math.abs(v)).toBeLessThan(1e-9));
  });
  it("falls back to the minimum-norm solution when rank deficient", () => {
    const A = [[1, 1], [2, 2], [3, 3]];
    const b = [2, 4, 6];
    const res = lstsq(A, b);
    expect(res.method).toBe("svd");
    expect(res.x[0]).toBeCloseTo(1, 8);
    expect(res.x[1]).toBeCloseTo(1, 8);
  });
});
