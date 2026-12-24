import type { L } from "@/i18n";
import type { Derivation, EquationBlock, SymbolRegistry, SymbolValue, SymbolValues } from "@/lib/reasoning/types";
import { degrees, matTex, n, num, pn, rel, sn, tok, vecTex } from "@/lib/reasoning/format";
import { objectiveAt, type PairAnalysis } from "@/lib/reasoning/vector-pair";
import type { projectOntoColumns } from "@/lib/reasoning/subspace";
import { NO_ANGLE, NO_DIRECTION_B, type Preset } from "./dot-product";

export type ProjectionLens = "geometry" | "optimization" | "matrix" | "subspace";

const A = tok("a", "\\mathbf a");
const B = tok("b", "\\mathbf b");
const BH = tok("bhat", "\\hat{\\mathbf b}");
const NB = tok("nb", `\\|${B}\\|`);
const AB = tok("ab", `${A}\\cdot${B}`);
const BB = tok("bb", `${B}\\cdot${B}`);
const S = tok("s", "s");
const P = tok("p", "\\mathbf p");
const R = tok("r", "\\mathbf r");
const COEF = tok("tstar", `\\frac{${AB}}{${BB}}`);
const T = tok("t", "t");
const TS = tok("tstar", "t^*");
const F = tok("f", "f");
const DF = tok("df", "f'");
const PM = tok("P", "P");
const BT = tok("b", "\\mathbf b^\\top");
const AT = tok("a", "\\mathbf a^\\top");
const ATB = tok("ab", "\\mathbf a^\\top\\mathbf b");
const BTB = tok("bb", "\\mathbf b^\\top\\mathbf b");

export const PROJECTION_FORMULAS: Record<ProjectionLens, { id: string; title: L; tex: string }[]> = {
  geometry: [
    { id: "vector", title: { en: "Vector projection (a vector)", zh: "向量投影（向量）" }, tex: `${P} = ${COEF}\\;${B}` },
    { id: "scalar", title: { en: "Scalar projection (a signed number)", zh: "标量投影（带符号的数）" }, tex: `${S} = ${A}\\cdot${BH} = \\frac{${AB}}{${NB}}` },
    { id: "residual", title: { en: "Residual (what is left over)", zh: "残差（剩余部分）" }, tex: `${R} = ${A} - ${P},\\qquad ${R}\\cdot${B} = 0` },
  ],
  optimization: [
    { id: "objective", title: { en: "Squared distance to the line", zh: "到直线的距离平方" }, tex: `${F}(${T}) = \\|${tok("rq", `${A} - ${tok("q", `${T}${B}`)}`)}\\|^2` },
    { id: "minimiser", title: { en: "Its minimiser", zh: "最小点" }, tex: `${TS} = \\frac{${ATB}}{${BTB}},\\qquad ${P} = ${TS}\\,${B}` },
  ],
  matrix: [
    { id: "matrix", title: { en: "Projection matrix onto a line", zh: "到直线的投影矩阵" }, tex: `${PM} = \\frac{${tok("outer", `${B}\\,${BT}`)}}{${BTB}},\\qquad ${P} = ${PM}${A}` },
    { id: "properties", title: { en: "Its two defining properties", zh: "两条决定性性质" }, tex: `${tok("idem", `${PM}^2 = ${PM}`)},\\qquad ${tok("symm", `${PM}^\\top = ${PM}`)}` },
  ],
  subspace: [
    { id: "subspace", title: { en: "Projection onto a column space", zh: "到列空间的投影" }, tex: `${PM} = ${tok("Acol", "A")}${tok("gram", "(A^\\top A)^{-1}")}A^\\top,\\qquad ${tok("p", "\\mathbf p")} = ${PM}${tok("x", "\\mathbf x")}` },
    { id: "pinv", title: { en: "When columns may be dependent", zh: "各列可能相关时" }, tex: `${PM} = ${tok("Acol", "A")}${tok("pinv", "A^{+}")}` },
  ],
};

export const PROJECTION_SYMBOLS: SymbolRegistry = {
  a: { id: "a", tex: "\\mathbf a", name: { en: "Vector a", zh: "向量 a" }, type: "vector", role: "a", definition: { en: "The vector being projected.", zh: "被投影的向量。" }, geometry: { en: "The solid arrow labelled a.", zh: "标为 a 的实线箭头。" }, related: ["p", "r", "ab"], objects: ["a"] },
  b: { id: "b", tex: "\\mathbf b", name: { en: "Direction vector b", zh: "方向向量 b" }, type: "vector", role: "b", definition: { en: "A nonzero vector that names the line to project onto. Only its line matters, not its length.", zh: "指定投影直线的非零向量。只有它所在的直线重要，长度无关。" }, geometry: { en: "The double-outlined arrow b and the long dashed line through it.", zh: "双线箭头 b 及穿过它的长虚线。" }, related: ["bhat", "bb", "p"], objects: ["b", "line"] },
  bhat: { id: "bhat", tex: "\\hat{\\mathbf b}", name: { en: "Unit vector along b", zh: "b 方向的单位向量" }, type: "unit vector", role: "b", definition: { en: "b divided by its own length: same direction, length 1.", zh: "b 除以自身长度：方向相同，长度为 1。" }, geometry: { en: "The short arrow of length 1 on b's line.", zh: "b 所在直线上长度为 1 的短箭头。" }, related: ["b", "s", "nb"], objects: ["bhat"] },
  nb: { id: "nb", tex: "\\|\\mathbf b\\|", name: { en: "Magnitude of b", zh: "b 的模" }, type: "scalar", role: "b", definition: { en: "The length of b.", zh: "b 的长度。" }, geometry: { en: "How long the arrow b is.", zh: "箭头 b 有多长。" }, related: ["b", "bb", "bhat"], objects: ["b"], why: { en: "The scalar projection divides by ‖b‖ once, which removes b's length from a·b.", zh: "标量投影除以一次 ‖b‖，从 a·b 中去掉 b 的长度。" } },
  ab: { id: "ab", tex: "\\mathbf a\\cdot\\mathbf b", name: { en: "Dot product (numerator)", zh: "点积（分子）" }, type: "scalar", role: "projection", definition: { en: "Σ aᵢbᵢ, also written aᵀb. It equals ‖b‖ times the signed shadow of a on b.", zh: "Σ aᵢbᵢ，也写作 aᵀb，等于 ‖b‖ 乘以 a 在 b 上的带符号投影长度。" }, geometry: { en: "Its sign says whether the shadow falls along b or against it.", zh: "符号表示投影落在 b 的方向还是反方向。" }, related: ["a", "b", "s", "tstar"], objects: ["s"], why: { en: "It measures how much of a lies along b, but it still carries one unwanted factor of ‖b‖.", zh: "它度量 a 在 b 方向上有多少，但仍多带一个 ‖b‖ 因子。" } },
  bb: { id: "bb", tex: "\\mathbf b\\cdot\\mathbf b", name: { en: "Squared magnitude of b (denominator)", zh: "b 的模平方（分母）" }, type: "scalar", role: "b", definition: { en: "b·b = ‖b‖², the squared length of b.", zh: "b·b = ‖b‖²，即 b 的长度平方。" }, geometry: { en: "It is not an arrow; it comes from b's length.", zh: "它不是箭头，而是来自 b 的长度。" }, related: ["b", "nb", "tstar"], objects: ["b"], why: { en: "The squared magnitude appears because b's length enters twice: once inside a·b, and once more in the b we multiply by at the end. Dividing by ‖b‖² cancels both, so rescaling b leaves the projection unchanged.", zh: "出现平方是因为 b 的长度进入了两次：一次在 a·b 中，一次在最后相乘的 b 中。除以 ‖b‖² 把两次都消去，所以缩放 b 不改变投影。" } },
  s: { id: "s", tex: "s", name: { en: "Scalar projection", zh: "标量投影" }, type: "scalar", role: "projection", definition: { en: "s = a · b̂ = ‖a‖cos θ. A signed length: negative when a points against b. It is a number, not an arrow.", zh: "s = a · b̂ = ‖a‖cos θ。带符号的长度：a 与 b 反向时为负。它是数，不是箭头。" }, geometry: { en: "The bracket measured along b's line from the origin to the foot of the perpendicular.", zh: "沿 b 所在直线从原点量到垂足的标尺。" }, related: ["bhat", "p", "ab"], objects: ["s"] },
  tstar: { id: "tstar", tex: "t^*", name: { en: "Projection coefficient", zh: "投影系数" }, type: "scalar", role: "projection", definition: { en: "t* = (a·b)/(b·b): how many copies of b reach the foot of the perpendicular.", zh: "t* = (a·b)/(b·b)：需要多少个 b 才能到达垂足。" }, geometry: { en: "The position of p on b's line measured in units of b. It equals s only when ‖b‖ = 1.", zh: "以 b 为单位量出的 p 在直线上的位置。仅当 ‖b‖ = 1 时等于 s。" }, related: ["ab", "bb", "p", "t"], objects: ["p"], why: { en: "This fraction converts the dot product into a multiple of b.", zh: "这个分数把点积换算成 b 的倍数。" } },
  p: { id: "p", tex: "\\mathbf p", name: { en: "Projected vector", zh: "投影向量" }, type: "vector", role: "projection", definition: { en: "The orthogonal projection of a onto the line spanned by b. It is a vector on that line.", zh: "a 在 b 所张直线上的正交投影，是该直线上的向量。" }, geometry: { en: "The thick arrow on b's line, ending at the point closest to a.", zh: "b 所在直线上的粗箭头，终点是离 a 最近的点。" }, related: ["tstar", "s", "r", "b"], objects: ["p"] },
  r: { id: "r", tex: "\\mathbf r", name: { en: "Residual vector", zh: "残差向量" }, type: "vector", role: "residual", definition: { en: "r = a − p, the part of a that b cannot explain.", zh: "r = a − p，即 a 中 b 无法解释的部分。" }, geometry: { en: "The dashed arrow from the tip of p to the tip of a. It meets the line at a right angle.", zh: "从 p 的端点指向 a 的端点的虚线箭头，与直线成直角。" }, related: ["a", "p", "b"], objects: ["r", "corner"] },
  t: { id: "t", tex: "t", name: { en: "Trial coefficient", zh: "试探系数" }, type: "scalar", role: "transform", definition: { en: "A free real number. Each t picks one point t b on the line.", zh: "自由的实数。每个 t 对应直线上的一点 t b。" }, geometry: { en: "Slide it to move the candidate point along b's line.", zh: "滑动它，使候选点沿 b 所在直线移动。" }, related: ["q", "f", "tstar"], objects: ["q"] },
  q: { id: "q", tex: "t\\mathbf b", name: { en: "Candidate point", zh: "候选点" }, type: "vector", role: "transform", definition: { en: "The point on the line chosen by the current t.", zh: "当前 t 在直线上选定的点。" }, geometry: { en: "The ring on b's line.", zh: "b 所在直线上的圆环。" }, related: ["t", "rq", "p"], objects: ["q"] },
  rq: { id: "rq", tex: "\\mathbf a - t\\mathbf b", name: { en: "Candidate residual", zh: "候选残差" }, type: "vector", role: "transform", definition: { en: "The vector from the candidate point to a. Its squared length is the objective.", zh: "从候选点指向 a 的向量，其长度平方就是目标函数。" }, geometry: { en: "The dotted segment from the ring to the tip of a. It becomes perpendicular to b exactly at t = t*.", zh: "从圆环到 a 端点的点线，恰在 t = t* 时与 b 垂直。" }, related: ["q", "f", "r"], objects: ["rq"], why: { en: "Minimising its length is what “closest point” means.", zh: "使其长度最小，正是“最近点”的含义。" } },
  f: { id: "f", tex: "f(t)", name: { en: "Objective function", zh: "目标函数" }, type: "function", role: "transform", definition: { en: "f(t) = ‖a − tb‖², the squared distance from a to the candidate point.", zh: "f(t) = ‖a − tb‖²，即 a 到候选点的距离平方。" }, geometry: { en: "The parabola in the graph. Its height at t is the squared length of the dotted segment.", zh: "图中的抛物线。t 处的高度是点线段长度的平方。" }, related: ["t", "df", "tstar"], objects: ["rq"], why: { en: "Squaring removes the square root, so f is a polynomial, and the minimiser is the same because squaring is increasing on nonnegative numbers.", zh: "平方去掉根号，使 f 成为多项式；平方在非负数上递增，所以最小点不变。" } },
  df: { id: "df", tex: "f'(t)", name: { en: "Derivative of the objective", zh: "目标函数的导数" }, type: "function", role: "transform", definition: { en: "f′(t) = −2aᵀb + 2t bᵀb, the slope of the parabola at t.", zh: "f′(t) = −2aᵀb + 2t bᵀb，抛物线在 t 处的斜率。" }, geometry: { en: "The tangent line in the graph. f′(t) = −2 b·(a − tb), so zero slope and right angle are the same event.", zh: "图中的切线。f′(t) = −2 b·(a − tb)，因此斜率为零与成直角是同一件事。" }, related: ["f", "tstar"], objects: ["rq"] },
  P: { id: "P", tex: "P", name: { en: "Projection matrix", zh: "投影矩阵" }, type: "matrix", role: "transform", definition: { en: "A square matrix that sends every vector to its orthogonal projection.", zh: "把每个向量映到其正交投影的方阵。" }, geometry: { en: "It moves every point of the plane straight onto b's line.", zh: "它把平面上每个点垂直移动到 b 所在直线上。" }, related: ["outer", "bb", "p", "idem", "symm"], objects: ["lattice"] },
  outer: { id: "outer", tex: "\\mathbf b\\mathbf b^\\top", name: { en: "Outer product", zh: "外积" }, type: "matrix", role: "b", definition: { en: "A column times a row gives a matrix whose (i, j) entry is bᵢbⱼ. Do not confuse it with bᵀb, which is a scalar.", zh: "列乘以行得到矩阵，其 (i, j) 元素为 bᵢbⱼ。不要与标量 bᵀb 混淆。" }, geometry: { en: "Every column is a multiple of b, so its output always lies on b's line. Its rank is 1.", zh: "每一列都是 b 的倍数，所以输出总在 b 所在直线上，秩为 1。" }, related: ["P", "bb"], objects: ["line"], why: { en: "bᵀ measures the input along b; b then rebuilds an arrow in that direction.", zh: "bᵀ 度量输入在 b 方向上的量，b 再在该方向上重建箭头。" } },
  idem: { id: "idem", tex: "P^2 = P", name: { en: "Idempotence", zh: "幂等性" }, type: "expression", role: "transform", definition: { en: "Applying P twice is the same as applying it once.", zh: "作用两次与作用一次相同。" }, geometry: { en: "Points already on the line do not move again.", zh: "已在直线上的点不再移动。" }, related: ["P", "symm"], objects: ["p", "lattice"], why: { en: "Idempotence says that P is some projection.", zh: "幂等性说明 P 是某种投影。" } },
  symm: { id: "symm", tex: "P^\\top = P", name: { en: "Symmetry", zh: "对称性" }, type: "expression", role: "residual", definition: { en: "P equals its own transpose.", zh: "P 等于自身的转置。" }, geometry: { en: "Points travel at right angles to the line. An idempotent matrix that is not symmetric projects at a slant.", zh: "点沿垂直于直线的方向移动。幂等但不对称的矩阵是斜投影。" }, related: ["P", "idem", "r"], objects: ["r", "corner"], why: { en: "Symmetry is what makes the projection orthogonal: rᵀp = (a − Pa)ᵀPa = aᵀ(P − PᵀP)a = 0.", zh: "对称性保证投影正交：rᵀp = (a − Pa)ᵀPa = aᵀ(P − PᵀP)a = 0。" } },
};

export const SUBSPACE_SYMBOLS: SymbolRegistry = {
  x: { id: "x", tex: "\\mathbf x", name: { en: "Vector being projected", zh: "被投影的向量" }, type: "vector", role: "a", definition: { en: "A vector in three-dimensional space.", zh: "三维空间中的向量。" }, geometry: { en: "The solid arrow x.", zh: "实线箭头 x。" }, related: ["p", "r"], objects: ["x"] },
  Acol: { id: "Acol", tex: "A", name: { en: "Matrix of spanning columns", zh: "张成列构成的矩阵" }, type: "matrix", role: "b", definition: { en: "A 3×2 matrix. Its two columns a₁, a₂ span the subspace col(A).", zh: "3×2 矩阵，两列 a₁、a₂ 张成子空间 col(A)。" }, geometry: { en: "The two arrows lying in the shaded plane, or on one line if they are dependent.", zh: "位于阴影平面内的两支箭头；若相关则在同一直线上。" }, related: ["gram", "P"], objects: ["a1", "a2", "plane"] },
  gram: { id: "gram", tex: "(A^\\top A)^{-1}", name: { en: "Inverse Gram matrix", zh: "Gram 矩阵的逆" }, type: "matrix", role: "b", definition: { en: "AᵀA holds all dot products between columns. The inverse exists only when the columns are linearly independent.", zh: "AᵀA 收集各列两两点积。仅当各列线性无关时可逆。" }, geometry: { en: "It corrects for columns that are not perpendicular or not of unit length.", zh: "它修正各列不垂直或长度不为 1 的影响。" }, related: ["Acol", "pinv"], objects: ["a1", "a2"], why: { en: "It is the matrix version of dividing by bᵀb. With one column the two formulas are identical.", zh: "它是“除以 bᵀb”的矩阵版本。只有一列时两公式完全相同。" } },
  pinv: { id: "pinv", tex: "A^{+}", name: { en: "Pseudoinverse", zh: "伪逆" }, type: "matrix", role: "transform", definition: { en: "The Moore–Penrose pseudoinverse, computed from the SVD by inverting only the nonzero singular values. It exists for every matrix.", zh: "Moore–Penrose 伪逆，由 SVD 仅对非零奇异值取倒数得到，对任何矩阵都存在。" }, geometry: { en: "AA⁺ projects onto col(A) whatever its dimension.", zh: "无论 col(A) 的维数多少，AA⁺ 都投影到它上面。" }, related: ["gram", "P"], objects: ["plane"], why: { en: "With full column rank A⁺ = (AᵀA)⁻¹Aᵀ. When the rank drops that inverse disappears, but A⁺ remains.", zh: "列满秩时 A⁺ = (AᵀA)⁻¹Aᵀ。秩下降时该逆不存在，但 A⁺ 仍然存在。" } },
  P: { ...PROJECTION_SYMBOLS.P, definition: { en: "A 3×3 matrix that sends every vector of space to its orthogonal projection on col(A).", zh: "把空间中每个向量映到其在 col(A) 上正交投影的 3×3 矩阵。" }, geometry: { en: "It drops every point perpendicularly onto the shaded plane.", zh: "它把每个点垂直落到阴影平面上。" }, related: ["Acol", "gram", "p"], objects: ["plane"] },
  p: { ...PROJECTION_SYMBOLS.p, definition: { en: "The point of col(A) closest to x.", zh: "col(A) 中离 x 最近的点。" }, geometry: { en: "The thick arrow inside the plane.", zh: "平面内的粗箭头。" }, related: ["x", "r", "P"] },
  r: { ...PROJECTION_SYMBOLS.r, definition: { en: "r = x − p. It is orthogonal to both columns, hence to the whole subspace.", zh: "r = x − p，与两列都正交，因而与整个子空间正交。" }, related: ["x", "p"], objects: ["r"] },
};

const val = (x: number): SymbolValue => ({ kind: "value", tex: num(x).tex, exact: num(x).exact });
const vecVal = (v: readonly number[]): SymbolValue => ({ kind: "value", tex: vecTex(v), exact: v.every((x) => num(x).exact) });
const matVal = (M: number[][]): SymbolValue => ({ kind: "value", tex: matTex(M), exact: M.flat().every((x) => num(x).exact) });
const undef = (reason: L): SymbolValue => ({ kind: "undefined", reason });

export function projectionValues(q: PairAnalysis, t: number): SymbolValues {
  const o = objectiveAt(q, t);
  const u = undef(NO_DIRECTION_B);
  const bbT = [[q.b[0] * q.b[0], q.b[0] * q.b[1]], [q.b[1] * q.b[0], q.b[1] * q.b[1]]];
  return {
    a: vecVal(q.a),
    b: vecVal(q.b),
    bhat: q.bHat ? vecVal(q.bHat) : u,
    nb: val(q.nb),
    ab: val(q.dot),
    bb: val(q.bb),
    s: q.s === null ? u : val(q.s),
    tstar: q.tStar === null ? u : val(q.tStar),
    p: q.p ? vecVal(q.p) : u,
    r: q.r ? vecVal(q.r) : u,
    t: val(t),
    q: vecVal(o.q),
    rq: vecVal(o.r),
    f: val(o.f),
    df: val(o.d),
    P: q.P ? matVal(q.P) : u,
    outer: matVal(bbT),
    idem: q.P ? matVal(q.P) : u,
    symm: q.P ? matVal(q.P) : u,
  };
}

const DEGENERATE: L = { en: "b = 0 spans only the origin. No direction exists, b·b = 0, and the formula would divide by zero. (The closest point of {0} to a is the origin itself, which is what the pseudoinverse version P = bb⁺ = 0 reports.)", zh: "b = 0 只张成原点：没有方向，b·b = 0，公式会除以零。（集合 {0} 中离 a 最近的点就是原点，伪逆形式 P = bb⁺ = 0 给出的正是它。）" };

export function projectionInterpretation(q: PairAnalysis): L {
  if (!q.p || q.s === null) return DEGENERATE;
  if (q.na === 0) return { en: "a = 0 already lies on every line through the origin, so its projection and residual are both zero.", zh: "a = 0 已在每条过原点的直线上，投影与残差都为零。" };
  if (q.relation === "orthogonal") return { en: "a is perpendicular to b, so its shadow has length zero: p = 0 and the residual is all of a.", zh: "a 与 b 垂直，投影长度为零：p = 0，残差就是整个 a。" };
  if (q.relation === "parallel" || q.relation === "opposite") return { en: "a already lies on b's line, so the projection returns a itself and nothing is left over.", zh: "a 已在 b 所在直线上，投影返回 a 本身，没有剩余。" };
  return q.s > 0
    ? { en: "The shadow falls along b. Together p and r rebuild a, and they meet at a right angle.", zh: "投影落在 b 的方向上。p 与 r 合成 a，并成直角。" }
    : { en: "The shadow falls on the opposite side of the origin, so the scalar projection is negative and p points against b.", zh: "投影落在原点另一侧，标量投影为负，p 与 b 反向。" };
}

export function projectionEquations(q: PairAnalysis, t: number, lens: ProjectionLens): EquationBlock[] {
  const { a, b } = q;
  const e = [...a, ...b];
  const given = { stage: "given" as const, tex: `\\mathbf a = ${vecTex(a)},\\quad \\mathbf b = ${vecTex(b)}` };
  const dotLine = `\\mathbf a\\cdot\\mathbf b ${rel(...e)} ${pn(a[0])}${pn(b[0])} + ${pn(a[1])}${pn(b[1])} ${rel(...e, q.dot)} ${n(q.dot)}`;
  const bbLine = `\\mathbf b\\cdot\\mathbf b ${rel(...b)} ${pn(b[0])}^2 + ${pn(b[1])}^2 ${rel(...b, q.bb)} ${n(q.bb)}`;
  if (lens === "optimization") {
    const o = objectiveAt(q, t);
    const rows: EquationBlock = {
      id: "objective",
      title: { en: "At the current t", zh: "当前 t 处" },
      rows: [
        { stage: "general", tex: "f(t) = \\mathbf a^\\top\\mathbf a - 2t\\,\\mathbf a^\\top\\mathbf b + t^2\\,\\mathbf b^\\top\\mathbf b" },
        { ...given, tex: `${given.tex},\\quad t ${rel(t)} ${n(t)}` },
        { stage: "substitution", tex: `f(t) ${rel(q.aa, q.dot, q.bb, t)} ${n(q.aa)} - 2${pn(t)}${pn(q.dot)} + ${pn(t)}^2${pn(q.bb)}` },
        { stage: "intermediate", tex: `${rel(q.aa, 2 * t * q.dot, t * t * q.bb)} ${n(q.aa)} - ${sn(2 * t * q.dot)} + ${n(t * t * q.bb)}` },
        { stage: "result", tex: `f(t) ${rel(o.f)} ${n(o.f)}` },
        { stage: "result", tex: `f'(t) = -2\\,\\mathbf a^\\top\\mathbf b + 2t\\,\\mathbf b^\\top\\mathbf b ${rel(q.dot, t, q.bb)} -2${pn(q.dot)} + 2${pn(t)}${pn(q.bb)} ${rel(o.d, q.dot, t, q.bb)} ${n(o.d)}` },
        { stage: "interpretation", text: q.bb === 0 ? { en: "b = 0, so every t gives the same point and f is constant. No unique minimiser exists.", zh: "b = 0，每个 t 都给出同一点，f 为常数，不存在唯一最小点。" } : Math.abs(o.d) <= 1e-9 * Math.max(1, q.aa, q.bb) ? { en: "The slope is zero: this is the closest point, and the segment to a is perpendicular to b.", zh: "斜率为零：这就是最近点，到 a 的线段与 b 垂直。" } : o.d < 0 ? { en: "The slope is negative, so increasing t brings the candidate closer to a.", zh: "斜率为负，增大 t 会使候选点更接近 a。" } : { en: "The slope is positive, so decreasing t brings the candidate closer to a.", zh: "斜率为正，减小 t 会使候选点更接近 a。" } },
      ],
    };
    const min: EquationBlock = { id: "minimum", title: { en: "At the minimum", zh: "最小点处" }, rows: [{ stage: "general", tex: "t^* = \\frac{\\mathbf a^\\top\\mathbf b}{\\mathbf b^\\top\\mathbf b}" }] };
    if (q.tStar === null || !q.p) min.rows.push({ stage: "interpretation", text: DEGENERATE });
    else {
      const m = objectiveAt(q, q.tStar);
      min.rows.push(
        { stage: "substitution", tex: `t^* ${rel(q.dot, q.bb)} \\frac{${n(q.dot)}}{${n(q.bb)}}` },
        { stage: "result", tex: `t^* ${rel(q.tStar)} ${n(q.tStar)},\\quad f(t^*) ${rel(m.f)} ${n(m.f)}` },
        { stage: "result", tex: `\\mathbf p = t^*\\mathbf b ${rel(...q.p)} ${vecTex(q.p)}` },
        { stage: "interpretation", text: { en: "f″(t) = 2bᵀb > 0 everywhere, so this stationary point is the only minimum.", zh: "f″(t) = 2bᵀb > 0 处处成立，因此该驻点是唯一的最小点。" } },
      );
    }
    return [rows, min];
  }
  if (lens === "matrix") {
    const blk: EquationBlock = { id: "matrix", title: { en: "Build P and apply it to a", zh: "构造 P 并作用于 a" }, rows: [{ stage: "general", tex: "P = \\frac{\\mathbf b\\mathbf b^\\top}{\\mathbf b^\\top\\mathbf b},\\qquad \\mathbf p = P\\mathbf a" }, given] };
    if (!q.P || !q.p) {
      blk.rows.push({ stage: "interpretation", text: DEGENERATE });
      return [blk];
    }
    const [[p11, p12], [p21, p22]] = q.P;
    const outer = [[b[0] * b[0], b[0] * b[1]], [b[1] * b[0], b[1] * b[1]]];
    const P2 = [[p11 * p11 + p12 * p21, p11 * p12 + p12 * p22], [p21 * p11 + p22 * p21, p21 * p12 + p22 * p22]];
    blk.rows.push(
      { stage: "substitution", tex: `P ${rel(...outer.flat(), q.bb)} \\frac{1}{${n(q.bb)}}${matTex(outer)}` },
      { stage: "intermediate", tex: `P ${rel(p11, p12, p22)} ${matTex(q.P)}` },
      { stage: "intermediate", tex: `P\\mathbf a ${rel(p11, p12, p22, ...a)} \\begin{bmatrix} ${pn(p11)}${pn(a[0])} + ${pn(p12)}${pn(a[1])} \\\\ ${pn(p21)}${pn(a[0])} + ${pn(p22)}${pn(a[1])} \\end{bmatrix}` },
      { stage: "result", tex: `\\mathbf p ${rel(...q.p)} ${vecTex(q.p)}` },
      { stage: "interpretation", text: projectionInterpretation(q) },
    );
    return [
      blk,
      {
        id: "properties",
        title: { en: "Check the two properties", zh: "检验两条性质" },
        rows: [
          { stage: "result", tex: `P^2 = PP ${rel(...P2.flat())} ${matTex(P2)}` },
          { stage: "result", tex: `P^\\top ${rel(p11, p12, p22)} ${matTex([[p11, p21], [p12, p22]])}` },
          { stage: "result", tex: `\\operatorname{tr}P = P_{11} + P_{22} ${rel(p11, p22)} ${n(p11)} + ${n(p22)} ${rel(p11, p22)} ${n(p11 + p22)} = \\operatorname{rank}P,\\quad \\det P = 0` },
          { stage: "interpretation", text: { en: "P² was multiplied out numerically, not copied. det P = 0 because the plane is flattened to a line, so P cannot be inverted.", zh: "P² 由数值相乘得到，并非照抄。det P = 0，因为平面被压成直线，所以 P 不可逆。" } },
        ],
      },
    ];
  }
  const blk: EquationBlock = { id: "vector", title: { en: "Vector projection", zh: "向量投影" }, rows: [{ stage: "general", tex: "\\mathbf p = \\frac{\\mathbf a\\cdot\\mathbf b}{\\mathbf b\\cdot\\mathbf b}\\,\\mathbf b" }, given, { stage: "intermediate", tex: dotLine }, { stage: "intermediate", tex: bbLine }] };
  if (!q.p || !q.r || q.s === null || q.tStar === null || q.rDotB === null) {
    blk.rows.push({ stage: "interpretation", text: DEGENERATE });
    return [blk];
  }
  const { p, r, s, tStar } = q;
  blk.rows.push(
    { stage: "substitution", tex: `\\mathbf p ${rel(q.dot, q.bb, ...b)} \\frac{${n(q.dot)}}{${n(q.bb)}}\\,${vecTex(b)} ${rel(tStar, ...b)} ${n(tStar)}\\,${vecTex(b)}` },
    { stage: "result", tex: `\\mathbf p ${rel(...p)} ${vecTex(p)}` },
    { stage: "interpretation", text: projectionInterpretation(q) },
  );
  const lenP = Math.hypot(p[0], p[1]);
  return [
    blk,
    {
      id: "scalar",
      title: { en: "Scalar projection", zh: "标量投影" },
      rows: [
        { stage: "general", tex: "s = \\frac{\\mathbf a\\cdot\\mathbf b}{\\|\\mathbf b\\|} = \\|\\mathbf a\\|\\cos\\theta" },
        { stage: "substitution", tex: `s ${rel(q.dot, q.nb)} \\frac{${n(q.dot)}}{${n(q.nb)}}` },
        { stage: "result", tex: `s ${rel(s)} ${n(s)}` },
        { stage: "interpretation", text: s < 0 ? { en: "s is a signed number. The length of the arrow p is |s|, which is never negative.", zh: "s 是带符号的数；箭头 p 的长度是 |s|，永不为负。" } : { en: "s is a number and p is an arrow. Here ‖p‖ = s because the shadow points along b.", zh: "s 是数，p 是箭头。此处投影与 b 同向，故 ‖p‖ = s。" } },
      ],
    },
    {
      id: "residual",
      title: { en: "Residual and checks", zh: "残差与检验" },
      rows: [
        { stage: "general", tex: "\\mathbf r = \\mathbf a - \\mathbf p" },
        { stage: "substitution", tex: `\\mathbf r ${rel(...a, ...p)} ${vecTex(a)} - ${vecTex(p)}` },
        { stage: "result", tex: `\\mathbf r ${rel(...r)} ${vecTex(r)}` },
        { stage: "result", tex: `\\mathbf r\\cdot\\mathbf b ${rel(...r, ...b)} ${pn(r[0])}${pn(b[0])} + ${pn(r[1])}${pn(b[1])} = ${n(q.rDotB)}` },
        { stage: "result", tex: `\\|\\mathbf p\\|^2 + \\|\\mathbf r\\|^2 ${rel(lenP * lenP, r[0] * r[0] + r[1] * r[1])} ${n(lenP * lenP)} + ${n(r[0] * r[0] + r[1] * r[1])} ${rel(q.aa, lenP * lenP)} ${n(q.aa)} = \\|\\mathbf a\\|^2` },
        { stage: "interpretation", text: { en: "Zero dot product confirms the right angle, and the squared lengths add up as Pythagoras requires. Results smaller than 10⁻¹² of the input size are shown as 0, because that is floating-point noise.", zh: "点积为零确认了直角，长度平方之和符合勾股定理。小于输入规模 10⁻¹² 的结果显示为 0，因为那只是浮点噪声。" } },
      ],
    },
  ];
}

export function projectionDerivations(q: PairAnalysis): Record<Exclude<ProjectionLens, "subspace">, Derivation> {
  const { a, b } = q;
  const blocked = q.p ? undefined : NO_DIRECTION_B;
  const z2: [number, number] = [0, 0];
  const bh = q.bHat ?? z2;
  const s = q.s ?? 0;
  const ts = q.tStar ?? 0;
  const p = q.p ?? z2;
  const r = q.r ?? z2;
  const Pm = q.P ?? [z2, z2];
  const bNonzero: L = { en: "b ≠ 0", zh: "b ≠ 0" };
  return {
    geometry: {
      id: "geometry",
      title: { en: "A · Geometric approach", zh: "A · 几何方法" },
      goal: { en: "Build the shadow of a on b from a unit ruler, then check that what remains is perpendicular.", zh: "用单位标尺构造 a 在 b 上的投影，再检验剩余部分是垂直的。" },
      start: `${A},\\; ${B} \\in \\mathbb R^2,\\quad ${B} \\neq \\mathbf 0`,
      assumptions: [bNonzero],
      blocked,
      reverse: { title: { en: "Read backwards: discover the geometry in the formula", zh: "反向阅读：从公式发现几何意义" }, prompt: { en: "Start from r·b = 0 and p = [(a·b)/(b·b)] b. Work back to see that the fraction is a shadow length measured with b as the ruler.", zh: "从 r·b = 0 与 p = [(a·b)/(b·b)] b 出发，倒推看出该分数是以 b 为标尺量得的投影长度。" } },
      steps: [
        { id: "unit", tex: `${BH} = \\frac{${B}}{${NB}}`, operation: { en: "Normalise the direction", zh: "单位化方向" }, rule: "normalization", why: { en: "Only the direction of b matters for the line. A ruler of length one lets a dot product read off length directly.", zh: "对直线而言只有 b 的方向重要。长度为 1 的标尺使点积直接给出长度。" }, visual: { en: "The short arrow of length 1 appears on b's line.", zh: "b 所在直线上出现长度为 1 的短箭头。" }, assumptions: [bNonzero], focus: "bhat", reveal: ["a", "b", "line", "bhat", "theta"], live: `\\hat{\\mathbf b} ${rel(q.nb, ...bh)} \\frac{1}{${n(q.nb)}}${vecTex(b)} ${rel(...bh)} ${vecTex(bh)}` },
        { id: "shadow", tex: `${S} = ${A}\\cdot${BH} = \\|${A}\\|\\cos\\theta`, operation: { en: "Measure the signed shadow", zh: "量出带符号的投影长度" }, rule: "right-triangle", why: { en: "Since ‖b̂‖ = 1, the geometric form of a·b̂ is ‖a‖cos θ: the adjacent side of the right triangle under a. This is a number, not yet a vector.", zh: "由于 ‖b̂‖ = 1，a·b̂ 的几何形式是 ‖a‖cos θ，即 a 下方直角三角形的邻边。它是数，还不是向量。" }, visual: { en: "The bracket on b's line measures s. It turns negative when θ exceeds 90°.", zh: "b 所在直线上的标尺量出 s。θ 超过 90° 时变为负。" }, focus: "s", reveal: ["a", "b", "line", "bhat", "theta", "s"], live: `s ${rel(...a, ...bh)} ${pn(a[0])}${pn(bh[0])} + ${pn(a[1])}${pn(bh[1])} ${rel(s, ...bh)} ${n(s)}` },
        { id: "restore", tex: `${P} = ${S}\\,${BH}`, operation: { en: "Restore the direction", zh: "恢复方向" }, rule: "definition", why: { en: "Walking the signed length s along the unit direction lands exactly at the foot of the perpendicular. Length times direction makes a vector.", zh: "沿单位方向走带符号的长度 s，恰好到达垂足。长度乘以方向得到向量。" }, visual: { en: "The thick arrow p appears.", zh: "出现粗箭头 p。" }, focus: "p", reveal: ["a", "b", "line", "bhat", "theta", "s", "p"], live: `\\mathbf p ${rel(s, ...bh)} ${n(s)}\\,${vecTex(bh)} ${rel(...p)} ${vecTex(p)}` },
        { id: "substitute", tex: `${P} = \\left(${A}\\cdot\\frac{${B}}{${NB}}\\right)\\frac{${B}}{${NB}}`, operation: { en: "Substitute s and b̂", zh: "代入 s 与 b̂" }, rule: "substitution", why: { en: "Both s and b̂ are defined in terms of a and b, so put those definitions back in.", zh: "s 与 b̂ 都由 a、b 定义，把定义代回。" }, focus: "p" },
        { id: "simplify", tex: `${P} = \\frac{${AB}}{${tok("bb", `${NB}^2`)}}\\,${B} = ${COEF}\\,${B}`, operation: { en: "Collect the two factors of 1/‖b‖", zh: "合并两个 1/‖b‖ 因子" }, rule: "bilinearity", why: { en: "Scalars factor out of a dot product. The length of b was divided out twice, once for measuring and once for direction, which gives ‖b‖² = b·b and removes every square root.", zh: "标量可从点积中提出。b 的长度被除了两次，一次用于度量，一次用于方向，得到 ‖b‖² = b·b，并消去所有根号。" }, focus: "bb", live: `\\mathbf p ${rel(q.dot, q.bb, ...b)} \\frac{${n(q.dot)}}{${n(q.bb)}}${vecTex(b)} ${rel(...p)} ${vecTex(p)}` },
        { id: "residual", tex: `${R} = ${A} - ${P}`, operation: { en: "Subtract the shadow", zh: "减去投影" }, rule: "definition", why: { en: "Whatever p does not account for is called the residual, so a = p + r by construction.", zh: "p 未能解释的部分称为残差，因此按构造 a = p + r。" }, visual: { en: "The dashed arrow runs from the tip of p to the tip of a.", zh: "虚线箭头从 p 的端点指向 a 的端点。" }, focus: "r", reveal: ["a", "b", "line", "p", "r", "theta"], live: `\\mathbf r ${rel(...a, ...p)} ${vecTex(a)} - ${vecTex(p)} ${rel(...r)} ${vecTex(r)}` },
        { id: "verify", tex: `${R}\\cdot${B} = ${AB} - ${COEF}\\,(${BB}) = 0`, operation: { en: "Verify orthogonality", zh: "检验正交性" }, rule: "orthogonality", why: { en: "Distribute the dot product over a − p. The factor b·b cancels the denominator, leaving a·b − a·b.", zh: "对 a − p 使用分配律，b·b 与分母相消，剩下 a·b − a·b。" }, visual: { en: "The right-angle mark appears at the foot of the perpendicular.", zh: "垂足处出现直角标记。" }, focus: "r", reveal: ["a", "b", "line", "p", "r", "corner"], live: `\\mathbf r\\cdot\\mathbf b ${rel(...r, ...b)} ${pn(r[0])}${pn(b[0])} + ${pn(r[1])}${pn(b[1])} = ${n(q.rDotB ?? 0)}` },
      ],
    },
    optimization: {
      id: "optimization",
      title: { en: "B · Optimization approach", zh: "B · 优化方法" },
      goal: { en: "Find the point on the line spanned by b that is closest to a. No right angle is assumed; it comes out of the calculus.", zh: "在 b 所张直线上寻找离 a 最近的点。不预设直角，直角由微积分推出。" },
      start: `\\min_{${T}\\in\\mathbb R}\\; \\|${A} - ${T}${B}\\|`,
      assumptions: [bNonzero, { en: "t ranges over all real numbers.", zh: "t 取遍所有实数。" }],
      blocked,
      reverse: { title: { en: "Read backwards: which problem does the formula solve?", zh: "反向阅读：公式解决了什么问题？" }, prompt: { en: "Start from p = [(aᵀb)/(bᵀb)] b. Undo the steps to find the question it answers.", zh: "从 p = [(aᵀb)/(bᵀb)] b 出发，倒推找出它所回答的问题。" } },
      steps: [
        { id: "square", tex: `${F}(${T}) = \\|${tok("rq", `${A} - ${T}${B}`)}\\|^2`, operation: { en: "Square the distance", zh: "取距离的平方" }, rule: "definition", why: { en: "Squaring is increasing on nonnegative numbers, so the closest point is the same, and the square root is gone.", zh: "平方在非负数上递增，最近点不变，同时去掉根号。" }, visual: { en: "The dotted segment is a − tb. The graph plots its squared length.", zh: "点线段为 a − tb，图中绘制其长度平方。" }, focus: "rq", reveal: ["a", "b", "line", "q", "rq"] },
        { id: "expand", tex: `${F}(${T}) = ${AT}${A} - 2${T}\\,${ATB} + ${T}^2\\,${BTB}`, operation: { en: "Expand the square", zh: "展开平方" }, rule: "bilinearity", why: { en: "(a − tb)ᵀ(a − tb) multiplies out like (x − y)². The two cross terms are equal because aᵀb = bᵀa is a scalar.", zh: "(a − tb)ᵀ(a − tb) 如 (x − y)² 那样展开。两个交叉项相等，因为 aᵀb = bᵀa 是标量。" }, focus: "f", reveal: ["a", "b", "line", "q", "rq"], live: `f(t) ${rel(q.aa, q.dot, q.bb)} ${n(q.aa)} - 2${pn(q.dot)}t + ${n(q.bb)}t^2` },
        { id: "diff", tex: `${DF}(${T}) = -2\\,${ATB} + 2${T}\\,${BTB}`, operation: { en: "Differentiate in t", zh: "对 t 求导" }, rule: "derivative", why: { en: "aᵀa, aᵀb and bᵀb are constants, so this is the derivative of a quadratic in one variable. Factoring gives −2 bᵀ(a − tb): the slope is a dot product with the candidate residual.", zh: "aᵀa、aᵀb、bᵀb 是常数，这是一元二次函数的导数。因式分解得 −2 bᵀ(a − tb)：斜率是与候选残差的点积。" }, focus: "df", reveal: ["a", "b", "line", "q", "rq"], live: `f'(t) ${rel(2 * q.dot, 2 * q.bb)} ${n(-2 * q.dot)} + ${n(2 * q.bb)}t` },
        { id: "solve", tex: `${DF}(${TS}) = 0 \\;\\Rightarrow\\; ${TS} = \\frac{${ATB}}{${BTB}}`, operation: { en: "Set the slope to zero and solve", zh: "令斜率为零并求解" }, rule: "first-order", why: { en: "At a minimum the slope vanishes. Dividing by 2bᵀb is allowed because b ≠ 0 makes it positive.", zh: "极小点处斜率为零。b ≠ 0 使 2bᵀb 为正，因此可以相除。" }, assumptions: [bNonzero], focus: "tstar", reveal: ["a", "b", "line", "q", "rq", "p"], live: `t^* ${rel(q.dot, q.bb)} \\frac{${n(q.dot)}}{${n(q.bb)}} ${rel(ts, q.dot, q.bb)} ${n(ts)}` },
        { id: "second", tex: `${F}''(${T}) = 2\\,${BTB} > 0`, operation: { en: "Check that it is a minimum", zh: "检验是最小点" }, rule: "second-order", why: { en: "bᵀb = ‖b‖² is positive for b ≠ 0, so the parabola opens upwards everywhere and the stationary point is the unique global minimum.", zh: "b ≠ 0 时 bᵀb = ‖b‖² 为正，抛物线处处开口向上，驻点就是唯一的全局最小点。" }, visual: { en: "The graph bends upwards on both sides of the marked point.", zh: "图像在标记点两侧都向上弯曲。" }, assumptions: [bNonzero], focus: "bb", reveal: ["a", "b", "line", "q", "rq", "p"], live: `f''(t) ${rel(2 * q.bb)} ${n(2 * q.bb)} > 0` },
        { id: "recover", tex: `${P} = ${TS}\\,${B} = ${COEF}\\,${B}`, operation: { en: "Recover the projected vector", zh: "还原投影向量" }, rule: "substitution", why: { en: "Put the best t back into tb. This is the formula from the geometric approach, reached without assuming a right angle. And f′(t*) = 0 says bᵀr = 0, so the right angle is a consequence.", zh: "把最优 t 代回 tb。得到与几何方法相同的公式，却未预设直角；而 f′(t*) = 0 即 bᵀr = 0，直角是结论。" }, focus: "p", reveal: ["a", "b", "line", "p", "r", "corner"], live: `\\mathbf p ${rel(ts, ...b)} ${n(ts)}${vecTex(b)} ${rel(...p)} ${vecTex(p)}` },
      ],
    },
    matrix: {
      id: "matrix",
      title: { en: "C · Projection matrix", zh: "C · 投影矩阵" },
      goal: { en: "Separate the part of the formula that depends on b from the vector a it acts on.", zh: "把公式中只依赖 b 的部分与被作用的向量 a 分开。" },
      start: `${P} = \\frac{${BT}${A}}{${BTB}}\\,${B}`,
      assumptions: [bNonzero],
      blocked,
      steps: [
        { id: "regroup", tex: `${P} = \\frac{${B}\\,(${BT}${A})}{${BTB}}`, operation: { en: "Move the scalar bᵀa behind b", zh: "把标量 bᵀa 移到 b 之后" }, rule: "associativity", why: { en: "bᵀa is a single number, so it can stand on either side of the vector b.", zh: "bᵀa 是一个数，可以放在向量 b 的任一侧。" }, focus: "ab" },
        { id: "assoc", tex: `${P} = \\left(\\frac{${tok("outer", `${B}${BT}`)}}{${BTB}}\\right)${A} = ${PM}${A}`, operation: { en: "Regroup the product", zh: "重新加括号" }, rule: "associativity", why: { en: "b(bᵀa) = (bbᵀ)a. The bracket no longer mentions a: one matrix projects every vector.", zh: "b(bᵀa) = (bbᵀ)a。括号中不再含 a：一个矩阵即可投影所有向量。" }, visual: { en: "Every dot of the lattice moves onto the line along a perpendicular.", zh: "点阵中的每个点都沿垂线移到直线上。" }, focus: "P", reveal: ["a", "b", "line", "p", "lattice"], live: `P ${rel(...Pm.flat())} ${matTex(Pm)}` },
        { id: "idempotent", tex: `${PM}^2 = \\frac{${B}(${BTB})${BT}}{(${BTB})^2} = \\frac{${B}${BT}}{${BTB}} = ${PM}`, operation: { en: "Apply P twice", zh: "作用两次" }, rule: "associativity", why: { en: "The middle factor bᵀb is a scalar and cancels one power of the denominator. Geometrically, a point already on the line is its own closest point.", zh: "中间的 bᵀb 是标量，与分母约去一次。几何上，已在直线上的点就是自身的最近点。" }, focus: "idem", reveal: ["b", "line", "p", "lattice"] },
        { id: "symmetric", tex: `${PM}^\\top = \\frac{(${B}${BT})^\\top}{${BTB}} = \\frac{${B}${BT}}{${BTB}} = ${PM}`, operation: { en: "Transpose P", zh: "对 P 取转置" }, rule: "transpose", why: { en: "Symmetry is what separates an orthogonal projection from a slanted one: with P² = P and Pᵀ = P, the residual a − Pa is perpendicular to every output of P.", zh: "对称性区分正交投影与斜投影：当 P² = P 且 Pᵀ = P 时，残差 a − Pa 与 P 的所有输出垂直。" }, focus: "symm", reveal: ["a", "b", "line", "p", "r", "corner", "lattice"], live: `P_{12} = P_{21} ${rel(Pm[0][1])} ${n(Pm[0][1])}` },
      ],
    },
  };
}

export type SubspaceResult = ReturnType<typeof projectOntoColumns>;

export function subspaceValues(cols: number[][], x: number[], q: SubspaceResult): SymbolValues {
  const Am = cols[0].map((_, i) => cols.map((c) => c[i]));
  const dep: L = { en: "AᵀA is singular because the columns are linearly dependent. Use the pseudoinverse.", zh: "各列线性相关，AᵀA 奇异。请使用伪逆。" };
  const g = cols.map((c) => cols.map((d) => c.reduce((s, v, i) => s + v * d[i], 0)));
  const det = g[0][0] * g[1][1] - g[0][1] * g[1][0];
  return {
    x: vecVal(x),
    Acol: matVal(Am),
    gram: q.fullColumnRank ? matVal([[g[1][1] / det, -g[0][1] / det], [-g[1][0] / det, g[0][0] / det]]) : undef(dep),
    pinv: undef({ en: "Computed internally from the SVD; the product AA⁺ is shown as P.", zh: "在内部由 SVD 计算；乘积 AA⁺ 显示为 P。" }),
    P: matVal(q.P),
    p: vecVal(q.p),
    r: vecVal(q.r),
  };
}

export function subspaceEquations(cols: number[][], x: number[], q: SubspaceResult): EquationBlock[] {
  const Am = cols[0].map((_, i) => cols.map((c) => c[i]));
  const g = cols.map((c) => cols.map((d) => c.reduce((s, v, i) => s + v * d[i], 0)));
  return [
    {
      id: "subspace",
      title: { en: "Project x onto col(A)", zh: "把 x 投影到 col(A)" },
      rows: [
        { stage: "general", tex: q.fullColumnRank ? "\\mathbf p = A(A^\\top A)^{-1}A^\\top\\mathbf x" : "\\mathbf p = AA^{+}\\mathbf x" },
        { stage: "given", tex: `A = ${matTex(Am)},\\quad \\mathbf x = ${vecTex(x)}` },
        { stage: "intermediate", tex: `A^\\top A ${rel(...g.flat())} ${matTex(g)},\\quad \\operatorname{rank}A = ${q.rank}` },
        { stage: "intermediate", tex: `P ${rel(...q.P.flat())} ${matTex(q.P)}` },
        { stage: "result", tex: `\\mathbf p ${rel(...q.p)} ${vecTex(q.p)}` },
        { stage: "result", tex: `A^\\top\\mathbf r = ${vecTex(q.check)}^\\top` },
        { stage: "interpretation", text: q.fullColumnRank ? { en: "The residual is orthogonal to both columns, so it is orthogonal to the whole plane they span.", zh: "残差与两列都正交，因此与它们张成的整个平面正交。" } : q.rank === 1 ? { en: "The columns are dependent, so col(A) is only a line and AᵀA has no inverse. The pseudoinverse still gives the correct projection onto that line.", zh: "两列相关，col(A) 只是一条直线，AᵀA 不可逆。伪逆仍给出到该直线的正确投影。" } : { en: "Both columns are zero, so col(A) = {0} and every vector projects to the origin.", zh: "两列都为零，col(A) = {0}，每个向量都投影到原点。" } },
      ],
    },
  ];
}

export function subspaceDerivation(q: SubspaceResult): Derivation {
  const Acol = tok("Acol", "A");
  const X = tok("x", "\\mathbf x");
  const full: L = { en: "A has full column rank.", zh: "A 列满秩。" };
  return {
    id: "subspace",
    title: { en: "D · From a line to a subspace", zh: "D · 从直线到子空间" },
    goal: { en: "Replace the single direction b by all combinations Ac of the columns of A.", zh: "把单一方向 b 换成 A 各列的所有线性组合 Ac。" },
    start: `${P} = ${Acol}\\mathbf c \\quad\\text{for some } \\mathbf c \\in \\mathbb R^2`,
    assumptions: [full],
    blocked: q.fullColumnRank ? undefined : { en: "The columns are dependent, so step 3 fails: AᵀA has no inverse. Use P = AA⁺ instead, which is what the numbers show now.", zh: "两列相关，第 3 步失败：AᵀA 不可逆。应改用 P = AA⁺，当前数值正是由它算出。" },
    steps: [
      { id: "orth", tex: `A^\\top(${X} - ${Acol}\\mathbf c) = \\mathbf 0`, operation: { en: "Require the residual to be perpendicular to every column", zh: "要求残差与每一列垂直" }, rule: "normal-equations", why: { en: "The closest point of a subspace is the one whose residual is orthogonal to the subspace. Checking the columns is enough because every element of the subspace is a combination of them.", zh: "子空间中的最近点，其残差与子空间正交。只需检验各列，因为子空间的每个元素都是它们的组合。" }, focus: "r", live: `A^\\top\\mathbf r = ${vecTex(q.check)}^\\top` },
      { id: "normal", tex: `A^\\top A\\,\\mathbf c = A^\\top${X}`, operation: { en: "Distribute and rearrange", zh: "展开并移项" }, rule: "matrix-multiplication", why: { en: "These are the normal equations, the same system that least squares and linear regression solve.", zh: "这就是正规方程，与最小二乘和线性回归所解的方程组相同。" }, focus: "Acol" },
      { id: "invert", tex: `\\mathbf c = ${tok("gram", "(A^\\top A)^{-1}")}A^\\top${X}`, operation: { en: "Invert AᵀA", zh: "对 AᵀA 求逆" }, rule: "invertibility", why: { en: "AᵀA is invertible exactly when the columns of A are linearly independent. This is where the full-column-rank assumption is used.", zh: "AᵀA 可逆当且仅当 A 各列线性无关。列满秩假设正是用在这里。" }, assumptions: [full], focus: "gram" },
      { id: "matrix", tex: `${P} = ${Acol}${tok("gram", "(A^\\top A)^{-1}")}A^\\top${X} = ${PM}${X}`, operation: { en: "Substitute back into Ac", zh: "代回 Ac" }, rule: "substitution", why: { en: "With one column b this reads b(bᵀb)⁻¹bᵀ, the matrix from derivation C. For dependent columns replace (AᵀA)⁻¹Aᵀ by the pseudoinverse A⁺.", zh: "只有一列 b 时即 b(bᵀb)⁻¹bᵀ，正是推导 C 中的矩阵。各列相关时，把 (AᵀA)⁻¹Aᵀ 换成伪逆 A⁺。" }, focus: "P", live: `\\mathbf p ${rel(...q.p)} ${vecTex(q.p)}` },
    ],
  };
}

export const PROJECTION_PRESETS: Preset[] = [
  { id: "classic", label: { en: "Acute", zh: "锐角" }, pair: { a: [2, 3], b: [4, 1] }, note: { en: "A typical projection: p is shorter than a and lies along b.", zh: "典型投影：p 比 a 短，且与 b 同向。" } },
  { id: "behind", label: { en: "Negative scalar projection", zh: "标量投影为负" }, pair: { a: [-2, 3], b: [4, 1] }, note: { en: "θ > 90°, so s < 0 and p points against b. The length of p is |s|.", zh: "θ > 90°，故 s < 0，p 与 b 反向。p 的长度为 |s|。" } },
  { id: "orthogonal", label: { en: "Orthogonal", zh: "正交" }, pair: { a: [-1, 2], b: [4, 2] }, note: { en: "a·b = 0, so nothing of a lies along b.", zh: "a·b = 0，a 在 b 方向上没有分量。" } },
  { id: "on-line", label: { en: "Already on the line", zh: "已在直线上" }, pair: { a: [3, 1.5], b: [2, 1] }, note: { en: "The projection returns a. This is idempotence seen on a single vector.", zh: "投影返回 a 本身，这就是单个向量上的幂等性。" } },
  { id: "unit", label: { en: "Unit direction", zh: "单位方向" }, pair: { a: [2, 3], b: [0.8, 0.6] }, note: { en: "With ‖b‖ = 1 the coefficient t* and the scalar projection s are the same number.", zh: "‖b‖ = 1 时系数 t* 与标量投影 s 相等。" } },
  { id: "zero", label: { en: "b = 0", zh: "b = 0" }, pair: { a: [2, 3], b: [0, 0] }, note: { en: "No direction, no projection formula. The workspace explains what fails.", zh: "没有方向，投影公式失效。工作区会说明原因。" } },
];

export const angleText = (q: PairAnalysis): L => (q.theta === null ? NO_ANGLE : { en: `${num(degrees(q.theta), 2).text}°`, zh: `${num(degrees(q.theta), 2).text}°` });
