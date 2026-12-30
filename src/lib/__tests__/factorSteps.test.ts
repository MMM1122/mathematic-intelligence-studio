import { it, expect } from "vitest";
import { eigenSteps, orthogonalSteps } from "@/lib/linear-algebra/factorSteps";
import { type M2 } from "@/lib/linear-algebra/maps2d";
import { dot, matvec, vadd } from "@/lib/linear-algebra/matrix";
import { conceptImplStatus, experimentsForConcept } from "@/data/knowledge-graph/status";
import { conceptHref, href } from "@/data/cpsc340/curriculum";
import { lessonFor, topic } from "@/data/cpsc340/practice";

it("maps the six foundation topics to their real experiment and bilingual practice", () => {
  for (const [concept, key] of [
    ["span", "basis-change"],
    ["gram-schmidt", "basis-change:gram-schmidt"],
    ["qr", "basis-change:qr"],
    ["diagonalization", "eigen-determinant:diagonalization"],
    ["spectral-decomposition", "eigen-determinant:spectral-decomposition"],
    ["centered-data", "pca:centered-data"],
  ]) {
    const id = key.split(":")[0];
    expect(conceptImplStatus(concept)).toBe("implemented");
    expect(experimentsForConcept(concept).some((e) => e.id === id)).toBe(true);
    expect(conceptHref(id, concept)).toBe(href(key));
    expect(topic(key)?.concept).toBe(concept);
    expect(lessonFor(key)?.second?.[1].zh).toBeTruthy();
  }
});
it("subtracts the projection before normalizing and reconstructs both columns", () => {
  for (const a of [
    [
      [1, 3],
      [1, 1],
    ],
    [
      [1, 2],
      [1, 2.01],
    ],
    [
      [-1, 0],
      [0, 3],
    ],
  ] as M2[]) {
    const s = orthogonalSteps(a);
    if (s.stop) throw Error(s.stop);
    expect(dot(s.q1, s.u)).toBeCloseTo(0, 11);
    expect(s.error).toBeLessThan(1e-11);
    expect(s.ortho).toBeLessThan(1e-10);
    expect(s.R[1][0]).toBe(0);
    expect(s.qrError).toBeLessThan(1e-11);
  }
});
it("allows Householder QR even if Gram–Schmidt cannot find a second direction", () => {
  const a = orthogonalSteps([
    [1, 2],
    [1, 2],
  ]);
  expect(a.stop).toBe("residual");
  expect(a.qrError).toBeLessThan(1e-11);
  const z = orthogonalSteps([
    [0, 1],
    [0, 2],
  ]);
  expect(z.stop).toBe("first");
  expect(z.qrError).toBeLessThan(1e-11);
});
it("uses the inverse for an oblique eigenbasis and distinguishes real failures", () => {
  const a = eigenSteps(
    [
      [2, 1],
      [0, 1],
    ],
    [3, 1],
  );
  if (a.stop) throw Error(a.stop);
  expect(a.ortho).toBeGreaterThan(0.5);
  expect(a.error).toBeLessThan(1e-12);
  expect(a.result[0]).toBeCloseTo(7, 12);
  expect(
    eigenSteps(
      [
        [1, 1],
        [0, 1],
      ],
      [2, 0],
    ).stop,
  ).toBe("defective");
  expect(
    eigenSteps(
      [
        [0, -1],
        [1, 0],
      ],
      [2, 0],
    ).stop,
  ).toBe("complex");
});
it("sums orthogonal spectral contributions even with zeros, repeated or negative eigenvalues", () => {
  for (const a of [
    [
      [0, 0],
      [0, 0],
    ],
    [
      [1, 0],
      [0, 1],
    ],
    [
      [1, 1],
      [1, 1],
    ],
    [
      [0, 1],
      [1, 0],
    ],
    [
      [1, -3],
      [-3, 2],
    ],
  ] as M2[]) {
    const s = eigenSteps(a, [2, -1]);
    if (s.stop) throw Error(s.stop);
    expect(s.error).toBeLessThan(1e-11);
    expect(s.ortho).toBeLessThan(1e-11);
    const sum = vadd(s.components[0], s.components[1]);
    matvec(a, [2, -1]).forEach((v, j) => expect(sum[j]).toBeCloseTo(v, 11));
  }
});
