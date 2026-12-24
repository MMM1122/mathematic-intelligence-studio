import type { L } from "@/i18n";
import type { Derivation, EquationBlock, SymbolRegistry, SymbolValue, SymbolValues } from "@/lib/reasoning/types";
import { degrees, n, num, pn, rel, sn, tok, vecTex } from "@/lib/reasoning/format";
import type { PairAnalysis, VectorPair } from "@/lib/reasoning/vector-pair";

const A = tok("a", "\\mathbf a");
const B = tok("b", "\\mathbf b");
const DOT = tok("dot", `${A}\\cdot${B}`);
const NA = tok("na", `\\|${A}\\|`);
const NB = tok("nb", `\\|${B}\\|`);
const COS = tok("cos", `\\cos${tok("theta", "\\theta")}`);
const SUM = tok("sum", "\\sum_i a_i b_i");

export const DOT_FORMULAS = [
  { id: "algebraic", title: { en: "Algebraic definition", zh: "代数定义" }, tex: `${DOT} = ${SUM} = ${tok("t1", "a_1 b_1")} + ${tok("t2", "a_2 b_2")}` },
  { id: "geometric", title: { en: "Geometric definition", zh: "几何定义" }, tex: `${DOT} = ${tok("lengths", `${NA}\\,${NB}`)}\\,${COS}` },
  { id: "shadow", title: { en: "Length times shadow", zh: "长度乘以投影长度" }, tex: `${DOT} = ${NB}\\;${tok("s", `\\underbrace{${NA}\\,${COS}}_{\\text{signed projection } s}`)}` },
] satisfies { id: string; title: L; tex: string }[];

export const DOT_SYMBOLS: SymbolRegistry = {
  a: { id: "a", tex: "\\mathbf a", name: { en: "Vector a", zh: "向量 a" }, type: "vector", role: "a", definition: { en: "An ordered pair of real numbers (a₁, a₂), drawn as an arrow from the origin.", zh: "一对有序实数 (a₁, a₂)，画成从原点出发的箭头。" }, geometry: { en: "The solid arrow labelled a. Its length is ‖a‖.", zh: "标为 a 的实线箭头，长度为 ‖a‖。" }, related: ["na", "dot", "s", "theta"], objects: ["a"] },
  b: { id: "b", tex: "\\mathbf b", name: { en: "Vector b", zh: "向量 b" }, type: "vector", role: "b", definition: { en: "The second vector (b₁, b₂). Its direction is the one a is compared with.", zh: "第二个向量 (b₁, b₂)。我们把 a 与它的方向比较。" }, geometry: { en: "The arrow labelled b, with a double outline. The dashed line continues its direction.", zh: "标为 b 的双线箭头；虚线延长其方向。" }, related: ["nb", "dot", "s", "theta"], objects: ["b", "line"] },
  dot: { id: "dot", tex: "\\mathbf a\\cdot\\mathbf b", name: { en: "Dot product", zh: "点积" }, type: "scalar", role: "projection", definition: { en: "One number built from two vectors: multiply matching components and add. It is a scalar, not a vector.", zh: "由两个向量得到的一个数：对应分量相乘再相加。它是标量，不是向量。" }, geometry: { en: "The signed length of a's shadow on b, multiplied by the length of b. Positive when the arrows lean the same way, negative when they lean apart.", zh: "a 在 b 上的带符号投影长度乘以 b 的长度。两箭头大致同向为正，反向为负。" }, related: ["a", "b", "s", "cos"], objects: ["s", "b"], why: { en: "It is the quantity being defined. Both definitions compute this same number.", zh: "它就是被定义的量，两个定义得到同一个数。" } },
  sum: { id: "sum", tex: "\\sum_i a_i b_i", name: { en: "Sum of component products", zh: "分量乘积之和" }, type: "expression", role: "neutral", definition: { en: "Σ means add over every coordinate i. In the plane i runs over 1 and 2.", zh: "Σ 表示对所有坐标 i 求和。在平面中 i 取 1 和 2。" }, geometry: { en: "Each term measures agreement along one axis.", zh: "每一项度量沿某个坐标轴的一致程度。" }, related: ["t1", "t2", "dot"], objects: ["a1", "a2", "b1", "b2"], why: { en: "Products of matching components are positive when both vectors move the same way along that axis, so the sum collects agreement axis by axis.", zh: "若两向量沿某轴同向，对应分量之积为正，因此求和逐轴累积一致程度。" } },
  t1: { id: "t1", tex: "a_1 b_1", name: { en: "First component product", zh: "第一分量之积" }, type: "scalar", role: "neutral", definition: { en: "The horizontal components multiplied together.", zh: "两个水平分量的乘积。" }, geometry: { en: "The dotted horizontal legs under a and b.", zh: "a 与 b 下方的水平点线边。" }, related: ["sum", "t2"], objects: ["a1", "b1"] },
  t2: { id: "t2", tex: "a_2 b_2", name: { en: "Second component product", zh: "第二分量之积" }, type: "scalar", role: "neutral", definition: { en: "The vertical components multiplied together.", zh: "两个竖直分量的乘积。" }, geometry: { en: "The dotted vertical legs of a and b.", zh: "a 与 b 的竖直点线边。" }, related: ["sum", "t1"], objects: ["a2", "b2"] },
  na: { id: "na", tex: "\\|\\mathbf a\\|", name: { en: "Magnitude of a", zh: "a 的模" }, type: "scalar", role: "a", definition: { en: "The length of a: √(a₁² + a₂²). Never negative, and zero only for the zero vector.", zh: "a 的长度 √(a₁² + a₂²)。非负，且仅零向量为零。" }, geometry: { en: "How long the arrow a is.", zh: "箭头 a 有多长。" }, related: ["a", "lengths"], objects: ["a"] },
  nb: { id: "nb", tex: "\\|\\mathbf b\\|", name: { en: "Magnitude of b", zh: "b 的模" }, type: "scalar", role: "b", definition: { en: "The length of b: √(b₁² + b₂²).", zh: "b 的长度 √(b₁² + b₂²)。" }, geometry: { en: "How long the arrow b is.", zh: "箭头 b 有多长。" }, related: ["b", "lengths"], objects: ["b"] },
  lengths: { id: "lengths", tex: "\\|\\mathbf a\\|\\,\\|\\mathbf b\\|", name: { en: "Product of the magnitudes", zh: "模的乘积" }, type: "expression", role: "neutral", definition: { en: "The two lengths multiplied.", zh: "两个长度相乘。" }, geometry: { en: "The largest value the dot product can reach at these lengths, attained when the arrows point the same way.", zh: "在这两个长度下点积能取到的最大值，在两箭头同向时达到。" }, related: ["na", "nb", "cos"], objects: ["a", "b"], why: { en: "It sets the scale. The cosine then says what fraction of that maximum the alignment achieves, which is the Cauchy–Schwarz inequality |a·b| ≤ ‖a‖‖b‖.", zh: "它给出尺度；余弦则说明对齐程度达到该最大值的几分之几，这就是柯西-施瓦茨不等式 |a·b| ≤ ‖a‖‖b‖。" } },
  theta: { id: "theta", tex: "\\theta", name: { en: "Angle between a and b", zh: "a 与 b 的夹角" }, type: "scalar", role: "transform", definition: { en: "The unsigned angle between the arrows, from 0° to 180°. It is undefined when either vector is zero.", zh: "两箭头之间的无符号夹角，取 0° 到 180°。任一向量为零时无定义。" }, geometry: { en: "The arc between the two arrows at the origin.", zh: "原点处两箭头之间的弧。" }, related: ["cos", "a", "b"], objects: ["theta"] },
  cos: { id: "cos", tex: "\\cos\\theta", name: { en: "Cosine of the angle", zh: "夹角余弦" }, type: "scalar", role: "transform", definition: { en: "A number between −1 and 1 that depends only on the angle.", zh: "介于 −1 与 1 之间、只依赖夹角的数。" }, geometry: { en: "1 for the same direction, 0 for a right angle, −1 for opposite directions.", zh: "同向为 1，直角为 0，反向为 −1。" }, related: ["theta", "lengths"], objects: ["theta"], why: { en: "It isolates pure direction: rescaling either vector by a positive number leaves it unchanged.", zh: "它只反映方向：任一向量乘以正数，它都不变。" } },
  s: { id: "s", tex: "s = \\|\\mathbf a\\|\\cos\\theta", name: { en: "Signed scalar projection of a on b", zh: "a 在 b 上的带符号标量投影" }, type: "scalar", role: "projection", definition: { en: "How far a reaches along the direction of b. It is negative when a points against b.", zh: "a 沿 b 方向伸展的距离。a 与 b 反向时为负。" }, geometry: { en: "The thick band on b's line, from the origin to the foot of the perpendicular.", zh: "b 所在直线上的粗带，从原点到垂足。" }, related: ["na", "cos", "dot"], objects: ["s", "drop"], why: { en: "Grouping ‖a‖cos θ shows the dot product as the length of b times the shadow of a.", zh: "把 ‖a‖cos θ 归为一组，可看出点积等于 b 的长度乘以 a 的投影长度。" } },
};

const val = (x: number, suffix = ""): SymbolValue => {
  const q = num(x);
  return { kind: "value", tex: q.tex + suffix, exact: q.exact };
};
const vecVal = (v: readonly number[]): SymbolValue => ({ kind: "value", tex: vecTex(v), exact: v.every((x) => num(x).exact) });
const undef = (reason: L): SymbolValue => ({ kind: "undefined", reason });

export const NO_ANGLE: L = { en: "The angle is undefined because a zero vector has no direction.", zh: "零向量没有方向，因此夹角无定义。" };
export const NO_DIRECTION_B: L = { en: "Undefined because b = 0 gives no direction to project onto.", zh: "b = 0 不给出投影方向，因此无定义。" };

export function dotValues(q: PairAnalysis): SymbolValues {
  return {
    a: vecVal(q.a),
    b: vecVal(q.b),
    dot: val(q.dot),
    sum: val(q.dot),
    t1: val(q.terms[0]),
    t2: val(q.terms[1]),
    na: val(q.na),
    nb: val(q.nb),
    lengths: val(q.na * q.nb),
    theta: q.theta === null ? undef(NO_ANGLE) : val(degrees(q.theta), "^\\circ"),
    cos: q.cos === null ? undef(NO_ANGLE) : val(q.cos),
    s: q.s === null ? undef(NO_DIRECTION_B) : val(q.s),
  };
}

export function dotInterpretation(q: PairAnalysis): L {
  switch (q.relation) {
    case "zero-vector":
      return { en: "At least one vector is zero, so the dot product is 0. The vectors count as orthogonal by definition, but there is no angle between them: a zero vector has no direction.", zh: "至少有一个向量为零，所以点积为 0。按定义它们正交，但不存在夹角：零向量没有方向。" };
    case "orthogonal":
      return { en: "Both vectors are nonzero and the dot product is 0, so they meet at a right angle. Neither has any component along the other.", zh: "两个向量都非零且点积为 0，所以它们成直角，彼此在对方方向上没有分量。" };
    case "parallel":
      return { en: "The vectors point the same way, so cos θ = 1 and the dot product equals the full product of the magnitudes.", zh: "两向量同向，cos θ = 1，点积等于两模之积。" };
    case "opposite":
      return { en: "The vectors point in opposite directions, so cos θ = −1 and the dot product is the most negative value possible at these lengths.", zh: "两向量反向，cos θ = −1，点积取到这两个长度下的最小值。" };
    case "acute":
      return { en: "The angle is less than 90°, so the dot product is positive: a has a component in the direction of b. The number measures directional alignment scaled by both magnitudes.", zh: "夹角小于 90°，点积为正：a 在 b 方向上有正分量。该数度量方向对齐程度，并按两模缩放。" };
    case "obtuse":
      return { en: "The angle is more than 90°, so the dot product is negative: a has a component against the direction of b.", zh: "夹角大于 90°，点积为负：a 在 b 的反方向上有分量。" };
  }
}

export function dotEquations(q: PairAnalysis): EquationBlock[] {
  const { a, b, terms, dot } = q;
  const inExact = [...a, ...b];
  const given = `\\mathbf a = ${vecTex(a)},\\quad \\mathbf b = ${vecTex(b)}`;
  const geo: EquationBlock = {
    id: "geometric",
    title: { en: "From lengths and angle", zh: "由长度与夹角" },
    rows: [{ stage: "general", tex: "\\mathbf a\\cdot\\mathbf b = \\|\\mathbf a\\|\\,\\|\\mathbf b\\|\\cos\\theta" }],
  };
  if (q.theta === null || q.cos === null) {
    geo.rows.push(
      { stage: "given", tex: `\\|\\mathbf a\\| ${rel(q.na)} ${n(q.na)},\\quad \\|\\mathbf b\\| ${rel(q.nb)} ${n(q.nb)}` },
      { stage: "interpretation", text: { en: "θ is undefined here, so this formula cannot be evaluated. The algebraic definition still works and gives 0.", zh: "此处 θ 无定义，无法用该公式计算；代数定义仍然有效，结果为 0。" } },
    );
  } else {
    const deg = degrees(q.theta);
    geo.rows.push(
      { stage: "given", tex: `\\|\\mathbf a\\| = \\sqrt{${pn(a[0])}^2 + ${pn(a[1])}^2} ${rel(...a, q.na)} ${n(q.na)}` },
      { stage: "given", tex: `\\|\\mathbf b\\| = \\sqrt{${pn(b[0])}^2 + ${pn(b[1])}^2} ${rel(...b, q.nb)} ${n(q.nb)}` },
      { stage: "given", tex: `\\theta ${rel(deg)} ${n(deg)}^\\circ,\\quad \\cos\\theta ${rel(q.cos)} ${n(q.cos)}` },
      { stage: "substitution", tex: `\\mathbf a\\cdot\\mathbf b ${rel(q.na, q.nb, q.cos)} ${pn(q.na)}${pn(q.nb)}${pn(q.cos)}` },
      { stage: "result", tex: `${rel(q.na, q.nb, q.cos, dot)} ${n(dot)}` },
      { stage: "interpretation", text: { en: "Same number as the component sum. The angle was measured from the drawn arrows, not from the sum, so this is a real check.", zh: "与分量之和相同。夹角由所画箭头测得，而非由求和得到，因此这是真正的检验。" } },
    );
  }
  return [
    {
      id: "algebraic",
      title: { en: "From components", zh: "由分量" },
      rows: [
        { stage: "general", tex: "\\mathbf a\\cdot\\mathbf b = a_1 b_1 + a_2 b_2" },
        { stage: "given", tex: given },
        { stage: "substitution", tex: `\\mathbf a\\cdot\\mathbf b ${rel(...inExact)} ${pn(a[0])}${pn(b[0])} + ${pn(a[1])}${pn(b[1])}` },
        { stage: "intermediate", tex: `${rel(...inExact, ...terms)} ${n(terms[0])} + ${sn(terms[1])}` },
        { stage: "result", tex: `${rel(...inExact, ...terms, dot)} ${n(dot)}` },
        { stage: "interpretation", text: dotInterpretation(q) },
      ],
    },
    geo,
  ];
}

const C = tok("c", "\\mathbf a - \\mathbf b");

export const DOT_DERIVATION_SYMBOLS: SymbolRegistry = {
  c: { id: "c", tex: "\\mathbf a-\\mathbf b", name: { en: "Difference vector", zh: "差向量" }, type: "vector", role: "residual", definition: { en: "The vector from the tip of b to the tip of a.", zh: "从 b 的端点指向 a 的端点的向量。" }, geometry: { en: "The dashed third side of the triangle formed by a and b.", zh: "由 a、b 构成的三角形的第三条边（虚线）。" }, related: ["a", "b"], objects: ["c"] },
};

export function dotDerivations(q: PairAnalysis): Derivation[] {
  const { a, b } = q;
  const d = [a[0] - b[0], a[1] - b[1]];
  const cc = d[0] * d[0] + d[1] * d[1];
  const blocked = q.theta === null ? NO_ANGLE : undefined;
  const cos = q.cos ?? 0;
  const prodCos = q.na * q.nb * cos;
  const app = rel(q.aa, q.bb, q.na, q.nb, cos, cc);
  const two = `2${NA}\\,${NB}\\,${COS}`;
  const alpha = Math.atan2(a[1], a[0]);
  const beta = Math.atan2(b[1], b[0]);
  return [
    {
      id: "cosines",
      title: { en: "Why both definitions agree (law of cosines)", zh: "两个定义为何一致（余弦定理）" },
      goal: { en: "Start from the triangle with sides a, b and a − b, and show that Σ aᵢbᵢ must equal ‖a‖‖b‖cos θ. Throughout, the dot means the component sum Σ aᵢbᵢ.", zh: "从边为 a、b、a − b 的三角形出发，证明 Σ aᵢbᵢ 必等于 ‖a‖‖b‖cos θ。全程中“·”表示分量之和 Σ aᵢbᵢ。" },
      start: `\\|${C}\\|^2`,
      assumptions: [{ en: "a ≠ 0 and b ≠ 0, so that θ exists.", zh: "a ≠ 0 且 b ≠ 0，θ 才存在。" }, { en: "Ordinary Euclidean length.", zh: "通常的欧几里得长度。" }],
      blocked,
      reverse: { title: { en: "Read backwards: from a formula to a triangle", zh: "反向阅读：从公式到三角形" }, prompt: { en: "Start with a·b = ‖a‖‖b‖cos θ. Which well-known fact about triangles is hiding inside it?", zh: "从 a·b = ‖a‖‖b‖cos θ 出发，其中隐藏着哪个关于三角形的著名事实？" } },
      steps: [
        { id: "loc", tex: `\\|${C}\\|^2 = ${NA}^2 + ${NB}^2 - ${two}`, operation: { en: "Measure the third side of the triangle", zh: "度量三角形的第三边" }, rule: "law-of-cosines", why: { en: "The vectors a and b are two sides of a triangle meeting at angle θ. The side joining their tips is a − b, so the law of cosines gives its squared length.", zh: "a 与 b 是夹角为 θ 的三角形的两边，连接两端点的边是 a − b，余弦定理给出它的长度平方。" }, visual: { en: "The dashed side joins the tip of b to the tip of a.", zh: "虚线边连接 b 的端点与 a 的端点。" }, focus: "c", reveal: ["a", "b", "c", "theta"], live: `${n(cc)} ${app} ${n(q.aa)} + ${n(q.bb)} - 2${pn(q.na)}${pn(q.nb)}${pn(cos)}` },
        { id: "norm", tex: `\\|${C}\\|^2 = (${C})\\cdot(${C})`, operation: { en: "Compute the same length from components", zh: "用分量计算同一长度" }, rule: "norm", why: { en: "Independently of any angle, squared length is the sum of squared components, which is the vector dotted with itself.", zh: "与角度无关，长度平方等于各分量平方之和，也就是向量与自身的点积。" }, focus: "c", reveal: ["a", "b", "c"], live: `${n(cc)} ${rel(...d, cc)} ${pn(d[0])}^2 + ${pn(d[1])}^2` },
        { id: "expand", tex: `\\|${C}\\|^2 = ${A}\\cdot${A} - ${A}\\cdot${B} - ${B}\\cdot${A} + ${B}\\cdot${B}`, operation: { en: "Expand the product", zh: "展开乘积" }, rule: "bilinearity", why: { en: "The component sum distributes over subtraction in each slot, exactly like multiplying out (x − y)(x − y).", zh: "分量求和对两个位置都满足分配律，如同展开 (x − y)(x − y)。" }, focus: "dot", reveal: ["a", "b", "c"], live: `${n(cc)} ${rel(cc, q.aa, q.dot, q.bb)} ${n(q.aa)} - ${sn(q.dot)} - ${sn(q.dot)} + ${n(q.bb)}` },
        { id: "collect", tex: `\\|${C}\\|^2 = ${NA}^2 + ${NB}^2 - 2\\,${DOT}`, operation: { en: "Combine the two middle terms", zh: "合并中间两项" }, rule: "symmetry", why: { en: "b·a equals a·b, so the two cross terms are the same number. The outer terms are squared lengths.", zh: "b·a 等于 a·b，两个交叉项是同一个数；首尾两项是长度平方。" }, focus: "dot", reveal: ["a", "b", "c"], live: `${n(cc)} ${rel(cc, q.aa, q.bb, q.dot)} ${n(q.aa)} + ${n(q.bb)} - 2${pn(q.dot)}` },
        { id: "equate", tex: `-2\\,${DOT} = -${two}`, operation: { en: "Set the two expressions equal and cancel ‖a‖² + ‖b‖²", zh: "令两式相等并消去 ‖a‖² + ‖b‖²" }, rule: "algebra", why: { en: "The first line and the last line describe the same squared length. Subtracting the common terms leaves only the parts that differ in form.", zh: "第一行与上一行描述同一个长度平方。减去公共项后只剩形式不同的部分。" }, focus: "dot", live: `${n(-2 * q.dot)} ${rel(q.dot, q.na, q.nb, cos)} -2${pn(q.na)}${pn(q.nb)}${pn(cos)}` },
        { id: "done", tex: `${DOT} = ${NA}\\,${NB}\\,${COS}`, operation: { en: "Divide both sides by −2", zh: "两边除以 −2" }, rule: "algebra", why: { en: "Dividing by a nonzero constant is reversible, so the two definitions are the same number for every pair of nonzero vectors.", zh: "除以非零常数是可逆的，因此对任意非零向量，两个定义给出同一个数。" }, visual: { en: "The shaded band is ‖a‖cos θ. Multiply it by ‖b‖ to get the dot product.", zh: "阴影带为 ‖a‖cos θ，乘以 ‖b‖ 即得点积。" }, focus: "dot", live: `${n(q.dot)} ${rel(q.dot, prodCos, q.na, q.nb, cos)} ${pn(q.na)}${pn(q.nb)}${pn(cos)}` },
      ],
    },
    {
      id: "polar",
      title: { en: "A second route, by direction angles", zh: "另一条路径：方向角" },
      goal: { en: "Write each vector by its length and its direction from the horizontal axis. This route works in the plane; the law of cosines works in any dimension.", zh: "用长度和相对水平轴的方向角表示每个向量。此法适用于平面；余弦定理的方法适用于任意维数。" },
      start: "\\mathbf a = \\|\\mathbf a\\|(\\cos\\alpha, \\sin\\alpha),\\quad \\mathbf b = \\|\\mathbf b\\|(\\cos\\beta, \\sin\\beta)",
      assumptions: [{ en: "a ≠ 0 and b ≠ 0.", zh: "a ≠ 0 且 b ≠ 0。" }, { en: "Two dimensions.", zh: "二维情形。" }],
      blocked,
      steps: [
        { id: "sub", tex: `${DOT} = ${NA}\\cos\\alpha\\,${NB}\\cos\\beta + ${NA}\\sin\\alpha\\,${NB}\\sin\\beta`, operation: { en: "Substitute into Σ aᵢbᵢ", zh: "代入 Σ aᵢbᵢ" }, rule: "substitution", why: { en: "Each component is the length times a cosine or sine of the direction angle.", zh: "每个分量等于长度乘以方向角的余弦或正弦。" }, focus: "sum", live: `${n(q.dot)} ${rel(q.dot, ...q.terms)} ${n(q.terms[0])} + ${sn(q.terms[1])}` },
        { id: "factor", tex: `${DOT} = ${NA}\\,${NB}\\,(\\cos\\alpha\\cos\\beta + \\sin\\alpha\\sin\\beta)`, operation: { en: "Factor out the lengths", zh: "提出长度" }, rule: "bilinearity", why: { en: "Both terms contain ‖a‖‖b‖.", zh: "两项都含有 ‖a‖‖b‖。" }, focus: "lengths" },
        { id: "identity", tex: `${DOT} = ${NA}\\,${NB}\\cos(\\alpha - \\beta)`, operation: { en: "Recognise the angle-difference identity", zh: "识别角差公式" }, rule: "angle-difference", why: { en: "The bracket is exactly the expansion of cos(α − β).", zh: "括号内正是 cos(α − β) 的展开式。" }, focus: "theta", live: `\\alpha ${rel(degrees(alpha))} ${n(degrees(alpha))}^\\circ,\\; \\beta ${rel(degrees(beta))} ${n(degrees(beta))}^\\circ` },
        { id: "angle", tex: `${DOT} = ${NA}\\,${NB}\\,${COS}`, operation: { en: "Name the angle between the vectors", zh: "用夹角命名" }, rule: "definition", why: { en: "α − β is the angle from b to a. Cosine is even and 2π-periodic, so its sign and full turns do not matter and cos(α − β) = cos θ.", zh: "α − β 是从 b 到 a 的角。余弦是偶函数且以 2π 为周期，因此符号与整圈无关，cos(α − β) = cos θ。" }, focus: "cos", live: `${n(q.dot)} ${rel(q.dot, q.na, q.nb, cos)} ${pn(q.na)}${pn(q.nb)}${pn(cos)}` },
      ],
    },
  ];
}

export interface Preset {
  id: string;
  label: L;
  pair: VectorPair;
  note: L;
}
export const DOT_PRESETS: Preset[] = [
  { id: "acute", label: { en: "Acute angle", zh: "锐角" }, pair: { a: [3, 2], b: [2, 1] }, note: { en: "Positive dot product: the arrows lean the same way.", zh: "点积为正：两箭头大致同向。" } },
  { id: "obtuse", label: { en: "Obtuse angle", zh: "钝角" }, pair: { a: [-2, 2], b: [3, 1] }, note: { en: "Negative dot product: a leans against b.", zh: "点积为负：a 与 b 方向相逆。" } },
  { id: "orthogonal", label: { en: "Orthogonal", zh: "正交" }, pair: { a: [-1, 2], b: [2, 1] }, note: { en: "−2 + 2 = 0. The components cancel, and the arrows meet at a right angle.", zh: "−2 + 2 = 0。分量之积相消，两箭头成直角。" } },
  { id: "parallel", label: { en: "Parallel", zh: "平行同向" }, pair: { a: [2, 1], b: [3, 1.5] }, note: { en: "cos θ = 1, so a·b reaches its maximum ‖a‖‖b‖.", zh: "cos θ = 1，a·b 达到最大值 ‖a‖‖b‖。" } },
  { id: "opposite", label: { en: "Opposite", zh: "反向" }, pair: { a: [2, 1], b: [-3, -1.5] }, note: { en: "cos θ = −1, so a·b reaches its minimum −‖a‖‖b‖.", zh: "cos θ = −1，a·b 达到最小值 −‖a‖‖b‖。" } },
  { id: "unit", label: { en: "Unit vectors", zh: "单位向量" }, pair: { a: [0.6, 0.8], b: [1, 0] }, note: { en: "Both lengths are 1, so the dot product is the cosine itself.", zh: "两长度都为 1，点积就是余弦本身。" } },
  { id: "zero", label: { en: "Zero vector", zh: "零向量" }, pair: { a: [0, 0], b: [2, 1] }, note: { en: "The dot product is 0 but no angle exists. Zero dot product means a right angle only when both vectors are nonzero.", zh: "点积为 0，但夹角不存在。只有两向量都非零时，点积为零才意味着直角。" } },
  { id: "scaled", label: { en: "Same direction, longer a", zh: "同方向，a 更长" }, pair: { a: [6, 4], b: [2, 1] }, note: { en: "Twice the a of the acute example. The angle is unchanged and the dot product doubles.", zh: "a 是锐角示例的两倍。夹角不变，点积翻倍。" } },
];
