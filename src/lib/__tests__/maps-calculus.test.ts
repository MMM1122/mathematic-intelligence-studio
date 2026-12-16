import { describe, expect, it } from "vitest";
import { apply, coordsInBasis, det2, eig2, mul, norms2, rank2, type M2 } from "@/lib/linear-algebra/maps2d";
import { FIELDS, MAPS, PATHS, chainRuleDerivative, classifyHessian, fdGrad, fdHess, fdJacobian, quadraticModel } from "@/lib/math/multivariable";

describe("2×2 linear maps", () => {
  it("eigenvectors satisfy Av = λv; tr = λ₁+λ₂, det = λ₁λ₂", () => {
    const A: M2 = [[2, 1], [1, 3]];
    const e = eig2(A);
    if (e.kind !== "real") throw new Error();
    e.vectors.forEach((v, i) => {
      const Av = apply(A, v!);
      expect(Av[0]).toBeCloseTo(e.values[i] * v![0], 10);
      expect(Av[1]).toBeCloseTo(e.values[i] * v![1], 10);
    });
    expect(e.values[0] + e.values[1]).toBeCloseTo(5, 10);
    expect(e.values[0] * e.values[1]).toBeCloseTo(det2(A), 10);
  });
  it("rotation has complex eigenvalues; shear is defective", () => {
    expect(eig2([[0, -1], [1, 0]]).kind).toBe("complex");
    const s = eig2([[1, 1], [0, 1]]);
    expect(s.kind === "real" && s.defective).toBe(true);
  });
  it("det(AB) = det A det B; rank detects collapse", () => {
    const A: M2 = [[1, 2], [3, 4]], B: M2 = [[0, 1], [-2, 5]];
    expect(det2(mul(A, B))).toBeCloseTo(det2(A) * det2(B), 10);
    expect(rank2([[1, 2], [2, 4]])).toBe(1);
    expect(rank2([[0, 0], [0, 0]])).toBe(0);
  });
  it("change of basis reconstructs the vector; dependent basis returns null", () => {
    const c = coordsInBasis([1, 1], [-1, 2], [3, 0])!;
    expect(c[0] * 1 + c[1] * -1).toBeCloseTo(3, 12);
    expect(c[0] * 1 + c[1] * 2).toBeCloseTo(0, 12);
    expect(coordsInBasis([1, 2], [2, 4], [1, 0])).toBeNull();
  });
  it("spectral norm ≥ |eigenvalues| and ≤ Frobenius", () => {
    const A: M2 = [[1, 4], [0, 2]];
    const n = norms2(A);
    expect(n.spectral).toBeGreaterThanOrEqual(2);
    expect(n.spectral).toBeLessThanOrEqual(n.frobenius);
    expect(n.spectral * n.min).toBeCloseTo(Math.abs(det2(A)), 10);
  });
});

describe("multivariable calculus", () => {
  it("analytic gradients and Hessians match finite differences", () => {
    for (const F of Object.values(FIELDS))
      for (const [x, y] of [[0.3, -0.7], [1.1, 0.4], [-1.3, 1.9]]) {
        const g = F.grad(x, y), gf = fdGrad(F.f, x, y);
        expect(g[0]).toBeCloseTo(gf[0], 6);
        expect(g[1]).toBeCloseTo(gf[1], 6);
        const H = F.hess(x, y), Hf = fdHess(F.f, x, y);
        for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) expect(H[i][j]).toBeCloseTo(Hf[i][j], 3);
      }
  });
  it("Jacobians match finite differences", () => {
    for (const M of Object.values(MAPS)) {
      const J = M.J(0.8, 0.5), Jf = fdJacobian(M.g, 0.8, 0.5);
      for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) expect(J[i][j]).toBeCloseTo(Jf[i][j], 6);
    }
  });
  it("chain rule equals the derivative of the composition", () => {
    for (const P of Object.values(PATHS)) {
      const t = 0.9, h = 1e-6;
      const comp = (s: number) => FIELDS.waves.f(...P.p(s));
      expect(chainRuleDerivative(FIELDS.waves, P, t)).toBeCloseTo((comp(t + h) - comp(t - h)) / (2 * h), 6);
    }
  });
  it("Hessian classification and the quadratic model is exact for quadratics", () => {
    expect(classifyHessian(FIELDS.bowl.hess(0, 0))).toBe("convex");
    expect(classifyHessian(FIELDS.saddle.hess(0, 0))).toBe("saddle");
    expect(quadraticModel(FIELDS.bowl, [1, 1], [-2, 0.5])).toBeCloseTo(FIELDS.bowl.f(-2, 0.5), 12);
  });
});
