import { expect, it } from "vitest";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { sets } from "@/data/cpsc340/curriculum";
import { fitTree } from "@/lib/ml/classification";
import { bernoulli } from "@/lib/ml/features";
import { residualLoss } from "@/lib/ml/robust";
import { gram, multi } from "@/lib/ml/scores";
import { stress } from "@/lib/ml/manifold";
import { gradientDescentStep } from "@/lib/optimization/gradient-descent";
import { lstsq } from "@/lib/linear-algebra/decompositions";
import { matvec } from "@/lib/linear-algebra/matrix";

it("ships standalone bilingual practice files without reference bodies in starters", () => {
  for (const s of sets) {
    const read = (suffix: string) => readFileSync("public/practice/" + s + suffix + ".py", "utf8");
    expect(read("")).toContain("raise NotImplementedError");
    expect(read("-reference")).not.toContain("raise NotImplementedError");
    expect(read("").split("def check():")[1]).toEqual(read("-reference").split("def check():")[1]);
  }
});
// Keep NumPy optional for the normal npm-only suite. Run with MIM_NUMPY=1.
if (process.env.MIM_NUMPY === "1")
  // A cold Python process may spend several seconds loading NumPy and BLAS.
  it("evaluates the same fixed examples in the Python references and TS", { timeout: 30000 }, () => {
    const out = execFileSync(
      "python3",
      [
        "-c",
        `
import json, numpy as np, runpy
def run(i):
    m=runpy.run_path("public/practice/A%d-reference.py" % i)
    m["check"]()
    return m
a,b,c,d,e,f=[run(i) for i in range(1,7)]
X=np.array([[0.],[1.],[1.]])
V=X[:2]
y=np.array([0.,1.,1.])
loss,grad=c["smooth"](c["basis"](np.array([0.,2.]),1),np.array([0.,1.]),np.zeros(2))
L,G,db=d["multi"](np.array([[1.],[2.]]),np.array([0,2]),np.zeros((1,3)),np.zeros(3))
Z=np.array([[0.,0.],[3.,4.]])
print(json.dumps([*a["stump"](np.arange(1.,5.),np.array([0,0,1,1])),*b["posterior"](np.eye(2),np.array([0,1]),np.array([1,0]),1),loss,*grad,L,*G[0],*db,*e["search"](X,y,V,y[:2]),f["stress"](np.array([[0.,2.],[2.,0.]]),Z),*f["step"](Z,y[:2],np.zeros(2),.2)]))
`,
      ],
      { encoding: "utf8" },
    );
    const tree = fitTree(
      {
        X: [
          [1, 0],
          [2, 0],
          [3, 0],
          [4, 0],
        ],
        y: [0, 0, 1, 1],
      },
      1,
      1,
      "entropy",
    );
    if (tree.leaf) throw Error("Missing stump");
    const nb = bernoulli(["a", "b"], [0, 1], "a", 1);
    const a = residualLoss(0, 2),
      b = residualLoss(-1, 2);
    const m = multi([[1], [2]], [0, 2], [[0, 0, 0]], [0, 0, 0]);
    const X = [[0], [1], [1]],
      V = X.slice(0, 2);
    const grid = [0.5, 1]
      .flatMap((s) =>
        [0.01, 0.1].map((l) => {
          const K = gram(X, X, 2, s).map((r, i) => r.map((v, j) => v + Number(i === j) * l));
          const pred = matvec(gram(V, X, 2, s), lstsq(K, [0, 1, 1]).x);
          return [(pred[0] ** 2 + (pred[1] - 1) ** 2) / 2, s, l];
        }),
      )
      .sort((a, b) => a[0] - b[0]);
    const expected = [
      tree.threshold,
      tree.gain,
      ...nb.posterior!,
      a.loss + b.loss,
      b.derivative,
      2 * b.derivative,
      m.loss,
      ...m.dW[0],
      ...m.db,
      ...grid[0],
      stress(
        [
          [0, 2],
          [2, 0],
        ],
        [
          [0, 0],
          [3, 4],
        ],
      ),
      ...gradientDescentStep([0, 0], [-1.5, -2], 0.2),
    ];
    const python = JSON.parse(out);
    expect(python).toHaveLength(expected.length);
    expected.forEach((x, i) => expect(python[i]).toBeCloseTo(x, 9));
  });
