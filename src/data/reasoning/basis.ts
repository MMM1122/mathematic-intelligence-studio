import type { L } from "@/i18n";
import { coordsInBasis, det2, fromColumns, type V2 } from "@/lib/linear-algebra/maps2d";
import { matTex, n, num, pn, rel, sn, tidy, tok, vecTex } from "@/lib/reasoning/format";
import type { Derivation, EquationBlock, SymbolRegistry, SymbolValue, SymbolValues } from "@/lib/reasoning/types";

export interface BasisState {
  b1: V2;
  b2: V2;
  v: V2;
}

const V = tok("v", "\\mathbf v");
const B1 = tok("b1", "\\mathbf b_1");
const B2 = tok("b2", "\\mathbf b_2");
const C1 = tok("c1", "c_1");
const C2 = tok("c2", "c_2");
const B = tok("B", "B");
const C = tok("c", "\\mathbf c");
const BINV = tok("Binv", "B^{-1}");
const DET = tok("det", "\\det B");

export const BASIS_FORMULAS: { id: string; title: L; tex: string }[] = [
  { id: "combination", title: { en: "Coordinates are weights", zh: "坐标就是权重" }, tex: `${V} = ${C1}\\,${B1} + ${C2}\\,${B2}` },
  { id: "matrix", title: { en: "The same statement with a matrix", zh: "同一事实的矩阵写法" }, tex: `${V} = ${B}\\,${C},\\qquad ${C} = ${BINV}\\,${V}` },
  { id: "determinant", title: { en: "When this works", zh: "成立的条件" }, tex: `${DET} = b_{11}b_{22} - b_{12}b_{21} \\neq 0` },
];

export const BASIS_SYMBOLS: SymbolRegistry = {
  v: { id: "v", tex: "\\mathbf v", name: { en: "The vector v", zh: "向量 v" }, type: "vector", role: "a", definition: { en: "One arrow in the plane. Changing the basis changes its coordinates, never the arrow.", zh: "平面中的一支箭头。换基改变它的坐标，不改变箭头本身。" }, geometry: { en: "The arrow labelled v.", zh: "标为 v 的箭头。" }, related: ["c", "B"], objects: ["v"] },
  b1: { id: "b1", tex: "\\mathbf b_1", name: { en: "First basis vector", zh: "第一个基向量" }, type: "vector", role: "b", definition: { en: "The first ruler. It is the first column of B.", zh: "第一把标尺，即 B 的第一列。" }, geometry: { en: "The arrow b₁ and the lattice lines parallel to it.", zh: "箭头 b₁ 及与之平行的格线。" }, related: ["c1", "b2", "B"], objects: ["b1"] },
  b2: { id: "b2", tex: "\\mathbf b_2", name: { en: "Second basis vector", zh: "第二个基向量" }, type: "vector", role: "transform", definition: { en: "The second ruler. It is the second column of B.", zh: "第二把标尺，即 B 的第二列。" }, geometry: { en: "The arrow b₂ and the lattice lines parallel to it.", zh: "箭头 b₂ 及与之平行的格线。" }, related: ["c2", "b1", "B"], objects: ["b2"] },
  c1: { id: "c1", tex: "c_1", name: { en: "First coordinate", zh: "第一个坐标" }, type: "scalar", role: "b", definition: { en: "How many copies of b₁ the path to v uses. Negative means walking backwards.", zh: "到达 v 的路径用了多少个 b₁。负数表示反向走。" }, geometry: { en: "The first leg of the path, from the origin.", zh: "从原点出发的第一段路径。" }, related: ["b1", "c", "c2"], objects: ["leg1"] },
  c2: { id: "c2", tex: "c_2", name: { en: "Second coordinate", zh: "第二个坐标" }, type: "scalar", role: "transform", definition: { en: "How many copies of b₂ finish the path to v.", zh: "再用多少个 b₂ 才能到达 v。" }, geometry: { en: "The second leg of the path, ending at v.", zh: "终止于 v 的第二段路径。" }, related: ["b2", "c", "c1"], objects: ["leg2"] },
  B: { id: "B", tex: "B", name: { en: "Basis matrix", zh: "基矩阵" }, type: "matrix", role: "neutral", definition: { en: "The matrix whose columns are b₁ and b₂. It turns new coordinates into standard ones.", zh: "以 b₁、b₂ 为列的矩阵，把新坐标变成标准坐标。" }, geometry: { en: "It carries the square grid onto the slanted lattice.", zh: "它把方格网映为斜格网。" }, related: ["b1", "b2", "Binv", "det"], objects: ["b1", "b2"] },
  c: { id: "c", tex: "\\mathbf c", name: { en: "Coordinate vector", zh: "坐标向量" }, type: "vector", role: "projection", definition: { en: "The pair (c₁, c₂): the address of v on the slanted lattice.", zh: "数对 (c₁, c₂)，即 v 在斜格网上的地址。" }, geometry: { en: "The two legs of the path together.", zh: "两段路径合在一起。" }, related: ["c1", "c2", "v"], objects: ["leg1", "leg2"] },
  Binv: { id: "Binv", tex: "B^{-1}", name: { en: "Inverse of the basis matrix", zh: "基矩阵的逆" }, type: "matrix", role: "projection", definition: { en: "Turns standard coordinates into new ones. It exists only when b₁ and b₂ are independent.", zh: "把标准坐标变成新坐标。仅当 b₁、b₂ 线性无关时存在。" }, geometry: { en: "It straightens the slanted lattice back into squares.", zh: "它把斜格网还原为方格网。" }, related: ["B", "det", "c"], objects: ["leg1", "leg2"], why: { en: "The question “which weights build v?” is the equation Bc = v solved for c.", zh: "“用哪些权重拼出 v？”就是求解方程 Bc = v。" } },
  det: { id: "det", tex: "\\det B", name: { en: "Determinant of B", zh: "B 的行列式" }, type: "scalar", role: "residual", definition: { en: "The signed area of one lattice cell. Zero means the cell is flat and the vectors are dependent.", zh: "一个格子的带符号面积。为零表示格子被压扁，两向量线性相关。" }, geometry: { en: "The parallelogram spanned by b₁ and b₂.", zh: "b₁ 与 b₂ 张成的平行四边形。" }, related: ["b1", "b2", "Binv"], objects: ["cell"], why: { en: "The inverse divides by it. A thin cell makes the coordinates large and sensitive.", zh: "求逆时要除以它。格子越扁，坐标越大也越敏感。" } },
};

const DEPENDENT: L = { en: "b₁ and b₂ are linearly dependent, so det B = 0 and B has no inverse.", zh: "b₁ 与 b₂ 线性相关，det B = 0，B 不可逆。" };
const val = (x: number): SymbolValue => ({ kind: "value", tex: num(x).tex, exact: num(x).exact });
const vec = (v: readonly number[]): SymbolValue => ({ kind: "value", tex: vecTex(v), exact: v.every((x) => num(x).exact) });
const mat = (M: readonly (readonly number[])[]): SymbolValue => ({ kind: "value", tex: matTex(M), exact: M.flat().every((x) => num(x).exact) });

export function basisValues(s: BasisState): SymbolValues {
  const M = fromColumns(s.b1, s.b2);
  const d = tidy(det2(M));
  const c = coordsInBasis(s.b1, s.b2, s.v)?.map(tidy) as V2 | undefined;
  const u: SymbolValue = { kind: "undefined", reason: DEPENDENT };
  return {
    v: vec(s.v),
    b1: vec(s.b1),
    b2: vec(s.b2),
    c1: c ? val(c[0]) : u,
    c2: c ? val(c[1]) : u,
    c: c ? vec(c) : u,
    B: mat(M),
    Binv: c ? mat([[M[1][1] / d, -M[0][1] / d], [-M[1][0] / d, M[0][0] / d]]) : u,
    det: val(d),
  };
}

export function basisEquations(s: BasisState): EquationBlock[] {
  const M = fromColumns(s.b1, s.b2);
  const all = [...s.b1, ...s.b2, ...s.v];
  const d = tidy(det2(M));
  const c = coordsInBasis(s.b1, s.b2, s.v)?.map(tidy) as V2 | undefined;
  const adj = [[M[1][1], -M[0][1]], [-M[1][0], M[0][0]]];
  const scaled = [adj[0][0] * s.v[0] + adj[0][1] * s.v[1], adj[1][0] * s.v[0] + adj[1][1] * s.v[1]].map(tidy);
  const block: EquationBlock = {
    id: "coordinates",
    title: { en: "Find the coordinates of v", zh: "求 v 的坐标" },
    rows: [
      { stage: "general", tex: "\\mathbf c = B^{-1}\\mathbf v" },
      { stage: "given", tex: `B ${rel(...M.flat())} ${matTex(M)}` },
      { stage: "given", tex: `\\mathbf v ${rel(...s.v)} ${vecTex(s.v)}` },
      { stage: "substitution", tex: `\\det B ${rel(...all)} ${pn(M[0][0])}${pn(M[1][1])} - ${pn(M[0][1])}${pn(M[1][0])}` },
      { stage: "intermediate", tex: `\\det B ${rel(d)} ${n(d)}` },
    ],
  };
  if (!c) block.rows.push({ stage: "interpretation", text: { en: "det B = 0, so the calculation stops here. b₁ and b₂ span at most a line. A vector off that line has no coordinates, and a vector on it has infinitely many.", zh: "det B = 0，计算到此为止。b₁ 与 b₂ 至多张成一条直线：线外的向量没有坐标，线上的向量有无穷多组坐标。" } });
  else
    block.rows.push(
      { stage: "intermediate", tex: `\\mathbf c ${rel(d, ...adj.flat(), ...s.v)} \\frac{1}{${n(d)}} ${matTex(adj)} ${matTex(s.v.map((x) => [x]))}` },
      { stage: "intermediate", tex: `\\mathbf c ${rel(d, ...scaled)} \\frac{1}{${n(d)}} ${matTex(scaled.map((x) => [x]))}` },
      { stage: "result", tex: `\\mathbf c ${rel(...c)} ${vecTex(c)}` },
      { stage: "result", tex: `${n(c[0])}\\,${vecTex(s.b1)} + ${sn(c[1])}\\,${vecTex(s.b2)} ${rel(...c, ...all)} ${vecTex(s.v)}` },
      { stage: "interpretation", text: { en: `Walk ${num(c[0]).text} copies of b₁, then ${num(c[1]).text} copies of b₂, and you arrive at v.`, zh: `先走 ${num(c[0]).text} 个 b₁，再走 ${num(c[1]).text} 个 b₂，就到达 v。` } },
    );
  return [block];
}

export function basisDerivation(s: BasisState): Derivation {
  const M = fromColumns(s.b1, s.b2);
  const c = coordsInBasis(s.b1, s.b2, s.v)?.map(tidy) as V2 | undefined;
  const d = tidy(det2(M));
  const indep: L = { en: "b₁ and b₂ are linearly independent.", zh: "b₁ 与 b₂ 线性无关。" };
  return {
    id: "basis",
    title: { en: "Where c = B⁻¹v comes from", zh: "c = B⁻¹v 从何而来" },
    goal: { en: "Turn “which weights build v?” into one matrix equation and solve it.", zh: "把“用哪些权重拼出 v？”写成一个矩阵方程并求解。" },
    start: `${V} = ${C1}\\,${B1} + ${C2}\\,${B2}`,
    assumptions: [indep],
    blocked: c ? undefined : DEPENDENT,
    steps: [
      { id: "columns", tex: `${V} = \\begin{bmatrix} ${B1} & ${B2} \\end{bmatrix}\\begin{bmatrix} ${C1} \\\\ ${C2} \\end{bmatrix} = ${B}\\,${C}`, operation: { en: "Collect the basis vectors as columns", zh: "把基向量作为列收集起来" }, rule: "matrix-multiplication", why: { en: "A matrix times a column is the combination of the matrix's columns with those weights. Nothing new is claimed; only the notation changes.", zh: "矩阵乘以列向量，就是以该向量为权重对矩阵各列作线性组合。这里没有新的断言，只是换了记法。" }, focus: "B", live: `B ${rel(...M.flat())} ${matTex(M)}` },
      { id: "multiply", tex: `${BINV}\\,${V} = ${BINV}${B}\\,${C}`, operation: { en: "Multiply both sides by B⁻¹ on the left", zh: "两边左乘 B⁻¹" }, rule: "inverse-2x2", why: { en: "Independence gives det B ≠ 0, so the inverse exists. It must be placed on the left on both sides, because matrix products do not commute.", zh: "线性无关保证 det B ≠ 0，逆存在。两边都必须左乘，因为矩阵乘法不可交换。" }, assumptions: [indep], focus: "det", live: `\\det B ${rel(d)} ${n(d)}` },
      { id: "cancel", tex: `${BINV}\\,${V} = I\\,${C} = ${C}`, operation: { en: "Cancel B⁻¹B", zh: "消去 B⁻¹B" }, rule: "change-of-basis", why: { en: "B⁻¹B is the identity, which leaves every vector unchanged. So the coordinates exist and there is only one possible pair.", zh: "B⁻¹B 是单位矩阵，保持每个向量不变。因此坐标存在且唯一。" }, focus: "c", live: c ? `\\mathbf c ${rel(...c)} ${vecTex(c)}` : undefined },
    ],
  };
}
