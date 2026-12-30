import { it, expect } from "vitest";
import { logisticTrace, quiet } from "@/lib/ml/trace";
import { logisticGrad, hingeSubgrad } from "@/lib/ml/classification";
import { lectures, sets } from "@/data/cpsc340/curriculum";
import { check, practice } from "@/data/cpsc340/practice";
import { update, recordId } from "@/stores/practice";
import { getConcept } from "@/data/knowledge-graph";
it("uses a mean gradient with an unpenalized intercept", () => {
  const F = [
      [1, 0],
      [1, 2],
    ],
    y = [0, 1];
  const t = logisticTrace(F, y, [0, 0], 0, 0.2, 1);
  expect(t.loss).toBeCloseTo(Math.log(2));
  expect(t.grad).toEqual([0, -0.5]);
  expect(t.next).toEqual([0, 0.1]);
  expect(t.central).toBeCloseTo(-0.5, 8);
  for (const g of [logisticGrad, hingeSubgrad]) {
    const diff = g([2, 3], F, y, 0.5).map((v, j) => v - g([2, 3], F, y, 0)[j]);
    expect(diff).toEqual([0, 1.5]);
  }
});
it("checks collisions, independent of eigenvector sign", () => {
  const q = quiet(1, 1, 0, 7);
  expect(q.ratio).toBeCloseTo(100 / 101, 10);
  expect(q.best).toBe(0.5);
  expect(q.conflict.every(Boolean)).toBe(true);
  expect(quiet(1, 0, 0, 7).best).toBe(1);
  expect(quiet(10, 0, 0, 7).tie).toBe(true);
  expect(quiet(1, 1, 0.2, 7).best).toBe(1);
});
it("distinguishes a viewed solution, first try and a clean variant", () => {
  const key = "pca:quiet",
    id = recordId(key, 0, 0);
  let R = update({}, key, 0, 0, "solution");
  R = update(update(R, key, 0, 0, "retry"), key, 0, 0, "pass");
  expect(R[id]).toMatchObject({ attempts: 2, seen: true, verified: true, independent: false, first: "retry" });
  expect(update(R, key, 1, 0, "pass")[recordId(key, 1, 0)].independent).toBe(true);
  for (const x of ["", "NaN", "∞", "Infinity", "1,"]) expect(check(x, [[1]])).toBe("invalid");
  expect(check("1;2", [[1, 2]])).toBe("shape");
  expect(check("1.000002,200.01", [[1, 200]])).toBe("pass");
});
it("maps lecture numbers and checked exercises", () => {
  expect(lectures.map((l) => l.no)).toEqual(Array.from({ length: 33 }, (_, i) => i + 2));
  expect(new Set(lectures.map((l) => l.set))).toEqual(new Set(sets));
  for (const l of lectures) expect(getConcept(l.concept)).toBeDefined();
  for (const l of Object.values(practice)) {
    expect(l.transfer.zh && l.evidence.en).toBeTruthy();
    for (const v of [0, 1])
      for (const a of l.tasks(v)) {
        expect(a.q.zh && a.rule.en && a.error.zh).toBeTruthy();
        expect(a.answer.flat().every(Number.isFinite)).toBe(true);
      }
  }
});

it("offers a bilingual check and a transfer problem for every lecture", () => {
  for (const l of lectures) {
    expect(
      l.targets.some((k) => Object.hasOwn(practice, k)),
      l.title.en,
    ).toBe(true);
  }
  for (const [key, lesson] of Object.entries(practice)) {
    for (const v of [0, 1])
      for (const step of lesson.tasks(v)) {
        const response = step.answer.map((row) => row.join(",")).join("\n");
        expect(check(response, step.answer), key).toBe("pass");
        for (const text of [step.q, step.error, step.rule, lesson.transfer, lesson.evidence]) {
          expect(text.zh.trim(), key).toBeTruthy();
          expect(text.en.trim(), key).toBeTruthy();
        }
      }
  }
});
