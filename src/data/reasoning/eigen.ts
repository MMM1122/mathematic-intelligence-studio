import type { L } from "@/i18n";
import { apply, det2, eig2, trace2, type M2, type V2 } from "@/lib/linear-algebra/maps2d";
import { matTex, n, num, pn, rel, sn, tidy, tok, vecTex } from "@/lib/reasoning/format";
import type { Derivation, EquationBlock, SymbolRegistry, SymbolValue, SymbolValues } from "@/lib/reasoning/types";

const A = tok("A", "A");
const V = tok("v", "\\mathbf v");
const LAM = tok("lambda", "\\lambda");
const TR = tok("trace", "\\operatorname{tr}A");
const DET = tok("det", "\\det A");
const SHIFT = tok("shift", `${A} - ${LAM}I`);
const DISC = tok("disc", `(${TR})^2 - 4\\,${DET}`);

export const EIGEN_FORMULAS: { id: string; title: L; tex: string }[] = [
  { id: "eigen", title: { en: "Directions the map only stretches", zh: "只被拉伸的方向" }, tex: `${A}\\,${V} = ${LAM}\\,${V},\\qquad ${V} \\neq \\mathbf 0` },
  { id: "characteristic", title: { en: "Characteristic equation", zh: "特征方程" }, tex: `\\det(${SHIFT}) = ${LAM}^2 - (${TR})\\,${LAM} + ${DET} = 0` },
  { id: "determinant", title: { en: "Determinant as signed area", zh: "行列式即带符号面积" }, tex: `${DET} = a_{11}a_{22} - a_{12}a_{21} = ${LAM}_1${LAM}_2` },
];

export const EIGEN_SYMBOLS: SymbolRegistry = {
  A: { id: "A", tex: "A", name: { en: "The matrix (a linear map)", zh: "矩阵（线性映射）" }, type: "matrix", role: "neutral", definition: { en: "The full map shown on the canvas. When two matrices are composed, this is their product.", zh: "画布上显示的完整映射。复合两个矩阵时，它是二者的乘积。" }, geometry: { en: "It carries the unit square onto the parallelogram and bends no straight line.", zh: "它把单位正方形映为平行四边形，不会弯曲直线。" }, related: ["det", "trace", "v"], objects: ["cell"] },
  v: { id: "v", tex: "\\mathbf v", name: { en: "Eigenvector", zh: "特征向量" }, type: "vector", role: "a", definition: { en: "A nonzero vector whose image stays on its own line.", zh: "像仍落在自身所在直线上的非零向量。" }, geometry: { en: "Arrows along the dashed lines. They keep their line while the plane moves.", zh: "沿虚线的箭头。平面移动时，它们始终在自己的直线上。" }, related: ["lambda", "A"], objects: ["eig1", "eig2"], why: { en: "Zero is excluded because A0 = λ0 holds for every λ and would say nothing.", zh: "排除零向量，因为 A0 = λ0 对任意 λ 都成立，没有信息。" } },
  lambda: { id: "lambda", tex: "\\lambda", name: { en: "Eigenvalue", zh: "特征值" }, type: "scalar", role: "projection", definition: { en: "The stretch factor along an eigenvector. A negative value also reverses the arrow.", zh: "沿特征向量的伸缩倍数。负值还会使箭头反向。" }, geometry: { en: "How long the arrow on a dashed line becomes, starting from length 1.", zh: "虚线上的箭头从长度 1 变成多长。" }, related: ["v", "trace", "det", "disc"], objects: ["eig1", "eig2"] },
  trace: { id: "trace", tex: "\\operatorname{tr}A", name: { en: "Trace", zh: "迹" }, type: "scalar", role: "b", definition: { en: "a₁₁ + a₂₂. It equals the sum of the eigenvalues.", zh: "a₁₁ + a₂₂，等于特征值之和。" }, geometry: { en: "No single object shows it. It is the sum of the two stretch factors.", zh: "没有单一图形对应它，它是两个伸缩倍数之和。" }, related: ["lambda", "det"], objects: [] },
  det: { id: "det", tex: "\\det A", name: { en: "Determinant", zh: "行列式" }, type: "scalar", role: "transform", definition: { en: "The factor by which signed area changes. It equals the product of the eigenvalues.", zh: "带符号面积的变化倍数，等于特征值之积。" }, geometry: { en: "The signed area of the shaded parallelogram, the image of the unit square.", zh: "阴影平行四边形（单位正方形的像）的带符号面积。" }, related: ["lambda", "trace", "A"], objects: ["cell"] },
  shift: { id: "shift", tex: "A - \\lambda I", name: { en: "Shifted matrix", zh: "平移后的矩阵" }, type: "matrix", role: "residual", definition: { en: "A with λ subtracted on the diagonal. It sends eigenvectors for λ to zero.", zh: "在对角线上减去 λ 的 A。它把 λ 的特征向量映为零。" }, geometry: { en: "It measures how far Av is from λv.", zh: "它度量 Av 与 λv 的差。" }, related: ["A", "lambda"], objects: ["eig1", "eig2"], why: { en: "The identity I is needed because a number cannot be subtracted from a matrix.", zh: "需要单位矩阵 I，因为不能从矩阵中直接减去一个数。" } },
  disc: { id: "disc", tex: "(\\operatorname{tr}A)^2 - 4\\det A", name: { en: "Discriminant", zh: "判别式" }, type: "scalar", role: "residual", definition: { en: "Its sign decides the number of real eigenvalues: positive two, zero one repeated, negative none.", zh: "其符号决定实特征值个数：正为两个，零为一个重根，负则没有。" }, geometry: { en: "When it is negative, the dashed lines disappear: the map turns every direction.", zh: "为负时虚线消失：映射使每个方向都转动。" }, related: ["trace", "det", "lambda"], objects: ["eig1", "eig2"] },
};

const NO_REAL: L = { en: "The discriminant is negative, so no real number works and no real direction is preserved.", zh: "判别式为负，没有实数满足条件，也没有实方向保持不变。" };
const val = (x: number): SymbolValue => ({ kind: "value", tex: num(x).tex, exact: num(x).exact });

const parts = (M: M2) => {
  const T = tidy(trace2(M));
  const D = tidy(det2(M));
  const disc = T * T - 4 * D;
  const E = eig2(M);
  if (E.kind === "real") {
    E.values = [tidy(E.values[0]), tidy(E.values[1])];
    E.vectors = [E.vectors[0]?.map(tidy) as V2 ?? null, E.vectors[1]?.map(tidy) as V2 ?? null];
  }
  // eig2 treats a discriminant this small as zero; print the value it used
  return { T, D, disc: Math.abs(disc) < 1e-10 ? 0 : disc, E };
};

export function eigenValues(M: M2): SymbolValues {
  const { T, D, disc, E } = parts(M);
  const u: SymbolValue = { kind: "undefined", reason: NO_REAL };
  const every: SymbolValue = { kind: "undefined", reason: { en: "Not a single direction. This matrix scales the whole plane equally, so every nonzero vector is an eigenvector.", zh: "并非某个特定方向。该矩阵对整个平面等比缩放，任何非零向量都是特征向量。" } };
  const scalar = E.kind === "real" && !E.defective && E.values[0] === E.values[1];
  const vs = E.kind === "real" ? E.vectors.filter((x) => x !== null) : [];
  return {
    A: { kind: "value", tex: matTex(M), exact: M.flat().every((x) => num(x).exact) },
    trace: val(T),
    det: val(D),
    disc: val(disc),
    lambda: E.kind === "real" ? { kind: "value", tex: E.values.map((x) => num(x).tex).join(",\\; "), exact: E.values.every((x) => num(x).exact) } : u,
    v: scalar ? every : vs.length ? { kind: "value", tex: vs.map((x) => vecTex(x)).join(",\\; "), exact: vs.flat().every((x) => num(x).exact) } : u,
    shift: E.kind === "real" ? { kind: "value", tex: matTex([[M[0][0] - E.values[0], M[0][1]], [M[1][0], M[1][1] - E.values[0]]]), exact: [E.values[0], ...M.flat()].every((x) => num(x).exact) } : u,
  };
}

export function eigenEquations(M: M2): EquationBlock[] {
  const { T, D, disc, E } = parts(M);
  const m = M.flat();
  const rows: EquationBlock["rows"] = [
    { stage: "general", tex: "\\lambda = \\frac{\\operatorname{tr}A \\pm \\sqrt{(\\operatorname{tr}A)^2 - 4\\det A}}{2}" },
    { stage: "given", tex: `A ${rel(...m)} ${matTex(M)}` },
    { stage: "substitution", tex: `\\operatorname{tr}A ${rel(...m, T)} ${n(M[0][0])} + ${sn(M[1][1])} ${rel(...m, T)} ${n(T)}` },
    { stage: "substitution", tex: `\\det A ${rel(...m, D)} ${pn(M[0][0])}${pn(M[1][1])} - ${pn(M[0][1])}${pn(M[1][0])} ${rel(...m, D)} ${n(D)}` },
    { stage: "intermediate", tex: `(\\operatorname{tr}A)^2 - 4\\det A ${rel(T, D, disc)} ${pn(T)}^2 - 4${pn(D)} ${rel(T, D, disc)} ${n(disc)}` },
  ];
  if (E.kind === "complex")
    rows.push(
      { stage: "result", tex: `\\lambda ${rel(E.re, E.im)} ${n(E.re)} \\pm ${n(E.im)}\\,i` },
      { stage: "interpretation", text: { en: "The square root of a negative number is not real. The map turns every direction, so no arrow stays on its own line.", zh: "负数没有实平方根。映射使每个方向都转动，没有箭头留在自身直线上。" } },
    );
  else {
    const [l1, l2] = E.values;
    rows.push({ stage: "result", tex: `\\lambda_1 ${rel(l1)} ${n(l1)},\\quad \\lambda_2 ${rel(l2)} ${n(l2)}` });
    const v = E.vectors[0];
    if (v) {
      const w = apply(M, v).map(tidy);
      rows.push({ stage: "result", tex: `A\\mathbf v_1 ${rel(...m, ...v, ...w)} ${vecTex(w)} ${rel(...v, l1, ...w)} ${n(l1)}\\,${vecTex(v)}` });
    }
    rows.push({
      stage: "interpretation",
      text: E.defective
        ? { en: "One repeated eigenvalue with a single direction. The matrix cannot be diagonalised.", zh: "一个重特征值，只有一个方向，矩阵不可对角化。" }
        : l1 === l2
          ? { en: "Both eigenvalues agree and every direction is kept: the map scales the plane uniformly.", zh: "两个特征值相同且所有方向保持不变：映射对平面作均匀缩放。" }
          : { en: "Along each dashed line the map is only a stretch by its eigenvalue. The product of the two stretches is the area factor det A.", zh: "沿每条虚线，映射只是按特征值伸缩。两个倍数之积就是面积倍数 det A。" },
    });
  }
  return [{ id: "eigenvalues", title: { en: "Find the eigenvalues", zh: "求特征值" }, rows }];
}

export function eigenDerivation(M: M2): Derivation {
  const { T, D, disc, E } = parts(M);
  return {
    id: "eigen",
    title: { en: "From “stays on its line” to a quadratic", zh: "从“留在自身直线上”到二次方程" },
    goal: { en: "Turn a geometric question about directions into an equation for one number.", zh: "把关于方向的几何问题化为关于一个数的方程。" },
    start: `${A}\\,${V} = ${LAM}\\,${V},\\qquad ${V} \\neq \\mathbf 0`,
    assumptions: [{ en: "A is a real 2×2 matrix and v is not the zero vector.", zh: "A 是实 2×2 矩阵，v 不是零向量。" }],
    steps: [
      { id: "collect", tex: `(${SHIFT})\\,${V} = \\mathbf 0`, operation: { en: "Move λv to the left and factor out v", zh: "把 λv 移到左边并提出 v" }, rule: "algebra", why: { en: "Write λv as λIv first, so that both terms are a matrix times v. Then the distributive law lets v factor out on the right.", zh: "先把 λv 写成 λIv，使两项都是矩阵乘 v，再用分配律从右侧提出 v。" }, focus: "shift" },
      { id: "singular", tex: `\\det(${SHIFT}) = 0`, operation: { en: "Demand a nonzero solution", zh: "要求存在非零解" }, rule: "determinant", why: { en: "If A − λI were invertible, the only solution would be v = 0, which is excluded. So it must be singular. The unknown v has disappeared from the equation.", zh: "若 A − λI 可逆，唯一解是 v = 0，已被排除，因此它必须奇异。未知量 v 从方程中消失了。" }, assumptions: [{ en: "v ≠ 0", zh: "v ≠ 0" }], focus: "v" },
      { id: "expand", tex: `(a_{11} - ${LAM})(a_{22} - ${LAM}) - a_{12}a_{21} = 0`, operation: { en: "Write out the 2×2 determinant", zh: "写出 2×2 行列式" }, rule: "definition", why: { en: "The determinant of a 2×2 matrix is the product of the diagonal minus the product of the off-diagonal. Subtracting λI changes only the diagonal.", zh: "2×2 行列式是主对角线之积减去副对角线之积。减去 λI 只改变对角线。" }, focus: "lambda", live: `(${n(M[0][0])} - \\lambda)(${n(M[1][1])} - \\lambda) - ${pn(M[0][1])}${pn(M[1][0])} = 0` },
      { id: "group", tex: `${LAM}^2 - (${TR})\\,${LAM} + ${DET} = 0`, operation: { en: "Multiply out and group powers of λ", zh: "展开并按 λ 的幂次整理" }, rule: "algebra", why: { en: "The λ terms give −(a₁₁ + a₂₂)λ and the constants give a₁₁a₂₂ − a₁₂a₂₁. These are the trace and the determinant.", zh: "含 λ 的项给出 −(a₁₁ + a₂₂)λ，常数项给出 a₁₁a₂₂ − a₁₂a₂₁，正是迹与行列式。" }, focus: "det", live: `\\lambda^2 - ${pn(T)}\\lambda + ${sn(D)} = 0` },
      { id: "solve", tex: `${LAM} = \\frac{${TR} \\pm \\sqrt{${DISC}}}{2}`, operation: { en: "Solve the quadratic", zh: "求解二次方程" }, rule: "quadratic-formula", why: { en: "The sign of the discriminant decides whether real eigenvalues exist. A symmetric matrix always has a discriminant that is zero or positive.", zh: "判别式的符号决定实特征值是否存在。对称矩阵的判别式总是非负。" }, focus: "disc", live: E.kind === "real" ? `\\lambda_1 ${rel(E.values[0])} ${n(E.values[0])},\\quad \\lambda_2 ${rel(E.values[1])} ${n(E.values[1])}` : `(\\operatorname{tr}A)^2 - 4\\det A ${rel(disc)} ${n(disc)} < 0` },
    ],
  };
}
