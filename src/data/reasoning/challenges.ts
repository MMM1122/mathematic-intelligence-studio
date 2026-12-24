import type { Challenge } from "@/lib/reasoning/challenge";
import { n, pn, rel, vecTex } from "@/lib/reasoning/format";
import { normalize2 } from "@/lib/reasoning/vector-pair";

const SIGN = [
  { id: "pos", text: { en: "Positive", zh: "正" } },
  { id: "zero", text: { en: "Zero", zh: "零" } },
  { id: "neg", text: { en: "Negative", zh: "负" } },
];

export const DOT_CHALLENGES: Challenge[] = [
  {
    id: "sign", task: "conceptual", kind: "choice",
    prompt: { en: "Look only at the arrows. Will $\\mathbf a\\cdot\\mathbf b$ be positive, zero or negative?", zh: "只看箭头：$\\mathbf a\\cdot\\mathbf b$ 是正、零还是负？" },
    hint: { en: "Is the angle smaller than, equal to or larger than 90°?", zh: "夹角小于、等于还是大于 90°？" },
    options: SIGN,
    correct: (q) => (q.dot > 0 ? "pos" : q.dot < 0 ? "neg" : "zero"),
    revealTex: (q) => `\\mathbf a\\cdot\\mathbf b ${rel(...q.a, ...q.b)} ${pn(q.a[0])}${pn(q.b[0])} + ${pn(q.a[1])}${pn(q.b[1])} ${rel(...q.a, ...q.b, q.dot)} ${n(q.dot)}`,
    explain: { en: "Magnitudes are never negative, so the sign comes entirely from $\\cos\\theta$: positive below 90°, zero at 90°, negative above. If either vector is zero, the product is zero and there is no angle.", zh: "模不会为负，因此符号完全来自 $\\cos\\theta$：小于 90° 为正，等于 90° 为零，大于 90° 为负。若任一向量为零，点积为零且没有夹角。" },
  },
  {
    id: "obtuse-value", task: "numerical", kind: "number", setup: { a: [-2, 3], b: [4, 1] },
    prompt: { en: "Compute $\\mathbf a\\cdot\\mathbf b$ for $\\mathbf a = (-2, 3)$ and $\\mathbf b = (4, 1)$.", zh: "计算 $\\mathbf a = (-2, 3)$ 与 $\\mathbf b = (4, 1)$ 的点积。" },
    hint: { en: "Multiply matching components, keep the signs, then add.", zh: "对应分量相乘，保留符号，再相加。" },
    number: (q) => q.dot,
    revealTex: (q) => `${pn(q.a[0])}${pn(q.b[0])} + ${pn(q.a[1])}${pn(q.b[1])} ${rel(...q.terms, q.dot)} ${n(q.dot)}`,
    explain: { en: "The horizontal parts disagree and the vertical parts agree. The disagreement is larger, so the total is negative.", zh: "水平部分相反，竖直部分一致；相反的部分更大，所以总和为负。" },
  },
  {
    id: "doubling", task: "conceptual", kind: "choice", setup: { a: [3, 2], b: [2, 1] },
    prompt: { en: "$\\mathbf a$ is replaced by $2\\mathbf a$. What happens to $\\mathbf a\\cdot\\mathbf b$ and to $\\theta$?", zh: "把 $\\mathbf a$ 换成 $2\\mathbf a$，$\\mathbf a\\cdot\\mathbf b$ 与 $\\theta$ 如何变化？" },
    hint: { en: "Which of ‖a‖, ‖b‖ and θ does doubling change?", zh: "加倍会改变 ‖a‖、‖b‖、θ 中的哪一个？" },
    options: [
      { id: "both", text: { en: "Both double", zh: "两者都加倍" } },
      { id: "dot", text: { en: "The product doubles, the angle stays the same", zh: "点积加倍，夹角不变" } },
      { id: "four", text: { en: "The product is multiplied by 4, the angle stays the same", zh: "点积变为 4 倍，夹角不变" } },
      { id: "none", text: { en: "Neither changes", zh: "都不变" } },
    ],
    correct: () => "dot",
    explain: { en: "Bilinearity: $(2\\mathbf a)\\cdot\\mathbf b = 2(\\mathbf a\\cdot\\mathbf b)$. Only one factor was doubled, so there is one factor of 2. The direction of a did not change.", zh: "双线性：$(2\\mathbf a)\\cdot\\mathbf b = 2(\\mathbf a\\cdot\\mathbf b)$。只有一个因子加倍，所以只有一个 2；a 的方向未变。" },
    demo: { label: { en: "Double a on the canvas", zh: "在图中把 a 加倍" }, apply: (p) => ({ a: [2 * p.a[0], 2 * p.a[1]], b: p.b }) },
  },
  {
    id: "normalise", task: "near-transfer", kind: "choice", setup: { a: [3, 2], b: [2, 1] },
    prompt: { en: "$\\mathbf b$ is normalised to $\\hat{\\mathbf b}$. What does $\\mathbf a\\cdot\\hat{\\mathbf b}$ measure now?", zh: "把 $\\mathbf b$ 单位化为 $\\hat{\\mathbf b}$ 后，$\\mathbf a\\cdot\\hat{\\mathbf b}$ 度量什么？" },
    hint: { en: "Put ‖b̂‖ = 1 into ‖a‖‖b̂‖cos θ.", zh: "把 ‖b̂‖ = 1 代入 ‖a‖‖b̂‖cos θ。" },
    options: [
      { id: "cos", text: { en: "The cosine of the angle", zh: "夹角的余弦" } },
      { id: "shadow", text: { en: "The signed length of a's shadow on b", zh: "a 在 b 上的带符号投影长度" } },
      { id: "length", text: { en: "The length of a", zh: "a 的长度" } },
    ],
    correct: () => "shadow",
    explain: { en: "With $\\|\\hat{\\mathbf b}\\| = 1$ the product is $\\|\\mathbf a\\|\\cos\\theta$, the scalar projection. Normalising a as well would leave just the cosine.", zh: "当 $\\|\\hat{\\mathbf b}\\| = 1$ 时点积为 $\\|\\mathbf a\\|\\cos\\theta$，即标量投影。若再把 a 单位化，就只剩余弦。" },
    demo: { label: { en: "Normalise b on the canvas", zh: "在图中单位化 b" }, apply: (p) => ({ a: p.a, b: normalize2(p.b) ?? p.b }) },
  },
  {
    id: "same-product", task: "conceptual", kind: "construct", setup: { a: [3, 2], b: [2, 1] },
    prompt: { en: "Can different pairs share a dot product? Here $\\mathbf a\\cdot\\mathbf b = 8$. Build a different pair, not just the two vectors swapped, whose product is also exactly 8.", zh: "不同的向量对能有相同的点积吗？此处 $\\mathbf a\\cdot\\mathbf b = 8$。构造另一对点积也恰为 8 的向量（不能只是交换两者）。" },
    hint: { en: "Fix b = (2, 1). You need 2a₁ + a₂ = 8, which is a whole line of choices for a.", zh: "固定 b = (2, 1)，需要 2a₁ + a₂ = 8，a 有整条直线可选。" },
    test: (q) => Math.abs(q.dot - 8) < 1e-9 && !(q.a[0] === 3 && q.a[1] === 2 && q.b[0] === 2 && q.b[1] === 1) && !(q.b[0] === 3 && q.b[1] === 2 && q.a[0] === 2 && q.a[1] === 1),
    revealTex: (q) => `${vecTex(q.a)}\\cdot${vecTex(q.b)} ${rel(...q.a, ...q.b, q.dot)} ${n(q.dot)}`,
    explain: { en: "Infinitely many pairs work. A dot product compresses two vectors into one number, so it cannot be undone.", zh: "有无穷多对。点积把两个向量压缩成一个数，因此无法还原。" },
  },
  {
    id: "angle-only", task: "near-transfer", kind: "choice", setup: { a: [3, 0], b: [2, 0] },
    prompt: { en: "Lengths stay fixed while $\\theta$ goes steadily from 0° to 180°. How does $\\mathbf a\\cdot\\mathbf b$ change?", zh: "长度固定，$\\theta$ 从 0° 匀速增至 180°，$\\mathbf a\\cdot\\mathbf b$ 如何变化？" },
    hint: { en: "Think of the graph of cosine near 0° and near 90°.", zh: "回想余弦曲线在 0° 与 90° 附近的形状。" },
    options: [
      { id: "line", text: { en: "It falls at a constant rate", zh: "匀速下降" } },
      { id: "cos", text: { en: "It falls slowly at first, fastest near 90°, then slowly again", zh: "先慢，在 90° 附近最快，然后又变慢" } },
      { id: "updown", text: { en: "It falls to zero at 90° and rises again", zh: "在 90° 降为零后又上升" } },
    ],
    correct: () => "cos",
    explain: { en: "The product is $\\|\\mathbf a\\|\\|\\mathbf b\\|\\cos\\theta$, a cosine curve from $+\\|\\mathbf a\\|\\|\\mathbf b\\|$ down to $-\\|\\mathbf a\\|\\|\\mathbf b\\|$. Near 0° small angle changes barely matter; near 90° they matter most.", zh: "点积为 $\\|\\mathbf a\\|\\|\\mathbf b\\|\\cos\\theta$，是从 $+\\|\\mathbf a\\|\\|\\mathbf b\\|$ 降到 $-\\|\\mathbf a\\|\\|\\mathbf b\\|$ 的余弦曲线。0° 附近角度的小变化几乎无影响，90° 附近影响最大。" },
  },
  {
    id: "find-error", task: "error-identification", kind: "choice", setup: { a: [0, 0], b: [2, 1] },
    prompt: { en: "A student writes: (1) $\\mathbf a = (0,0)$, $\\mathbf b = (2,1)$, so $\\mathbf a\\cdot\\mathbf b = 0$. (2) $\\cos\\theta = \\frac{\\mathbf a\\cdot\\mathbf b}{\\|\\mathbf a\\|\\|\\mathbf b\\|} = 0$. (3) Hence $\\theta = 90^\\circ$. Which line fails first?", zh: "某学生写道：(1) $\\mathbf a = (0,0)$，$\\mathbf b = (2,1)$，故 $\\mathbf a\\cdot\\mathbf b = 0$。(2) $\\cos\\theta = \\frac{\\mathbf a\\cdot\\mathbf b}{\\|\\mathbf a\\|\\|\\mathbf b\\|} = 0$。(3) 所以 $\\theta = 90^\\circ$。哪一行最先出错？" },
    hint: { en: "Evaluate each denominator.", zh: "计算每个分母。" },
    options: [{ id: "1", text: { en: "Line 1", zh: "第 1 行" } }, { id: "2", text: { en: "Line 2", zh: "第 2 行" } }, { id: "3", text: { en: "Line 3", zh: "第 3 行" } }],
    correct: () => "2",
    explain: { en: "Line 2 divides by $\\|\\mathbf a\\| = 0$. The expression is 0/0, which has no value. The product is 0, but the angle does not exist.", zh: "第 2 行除以 $\\|\\mathbf a\\| = 0$，表达式为 0/0，没有值。点积为 0，但夹角不存在。" },
  },
  {
    id: "missing-step", task: "reconstruction", kind: "choice",
    prompt: { en: "Fill in the missing line: $\\|\\mathbf a-\\mathbf b\\|^2 = (\\mathbf a-\\mathbf b)\\cdot(\\mathbf a-\\mathbf b) = \\;?\\; = \\|\\mathbf a\\|^2 + \\|\\mathbf b\\|^2 - 2\\,\\mathbf a\\cdot\\mathbf b$", zh: "补全缺失的一行：$\\|\\mathbf a-\\mathbf b\\|^2 = (\\mathbf a-\\mathbf b)\\cdot(\\mathbf a-\\mathbf b) = \\;?\\; = \\|\\mathbf a\\|^2 + \\|\\mathbf b\\|^2 - 2\\,\\mathbf a\\cdot\\mathbf b$" },
    hint: { en: "Distribute each vector over both terms of the other bracket.", zh: "把每个向量分配到另一括号的两项上。" },
    options: [
      { id: "a", text: { en: "$\\mathbf a\\cdot\\mathbf a - \\mathbf b\\cdot\\mathbf b$" } },
      { id: "b", text: { en: "$\\mathbf a\\cdot\\mathbf a - \\mathbf a\\cdot\\mathbf b - \\mathbf b\\cdot\\mathbf a + \\mathbf b\\cdot\\mathbf b$" } },
      { id: "c", text: { en: "$\\mathbf a\\cdot\\mathbf a + \\mathbf a\\cdot\\mathbf b + \\mathbf b\\cdot\\mathbf a + \\mathbf b\\cdot\\mathbf b$" } },
    ],
    correct: () => "b",
    explain: { en: "Bilinearity gives four terms. The two cross terms are negative and equal by symmetry, so they combine into $-2\\,\\mathbf a\\cdot\\mathbf b$.", zh: "双线性给出四项。两个交叉项为负，且由对称性相等，合并为 $-2\\,\\mathbf a\\cdot\\mathbf b$。" },
  },
  {
    id: "explain-equivalence", task: "far-transfer", kind: "explain",
    prompt: { en: "Explain why adding up products of coordinates can know anything about an angle.", zh: "解释：为什么坐标乘积之和能反映夹角？" },
    hint: { en: "Which triangle has both the coordinates and the angle in it?", zh: "哪个三角形同时含有坐标和夹角？" },
    checklist: [
      { en: "The third side $\\mathbf a-\\mathbf b$ can be measured in two ways: from coordinates and from the angle.", zh: "第三边 $\\mathbf a-\\mathbf b$ 可用两种方式度量：由坐标和由夹角。" },
      { en: "Expanding the coordinate version leaves $-2\\sum a_i b_i$; the law of cosines leaves $-2\\|\\mathbf a\\|\\|\\mathbf b\\|\\cos\\theta$.", zh: "坐标版展开后剩下 $-2\\sum a_i b_i$，余弦定理剩下 $-2\\|\\mathbf a\\|\\|\\mathbf b\\|\\cos\\theta$。" },
      { en: "Both describe one length, so the leftovers must be equal.", zh: "两者描述同一长度，因此剩余部分必相等。" },
    ],
    explain: { en: "The full argument is in Derivation mode, with your current vectors substituted at every step.", zh: "完整论证见推导模式，每一步都代入了你当前的向量。" },
  },
];

export const PROJECTION_CHALLENGES: Challenge[] = [
  {
    id: "draw", task: "conceptual", kind: "vector", setup: { a: [2, 3], b: [4, 1] },
    prompt: { en: "Where does the projection of $\\mathbf a$ onto the line through $\\mathbf b$ end? Place the tip of $\\mathbf p$.", zh: "$\\mathbf a$ 在 $\\mathbf b$ 所在直线上的投影终点在哪里？放置 $\\mathbf p$ 的端点。" },
    hint: { en: "It lies on the dashed line. From there, a should be straight “up” at a right angle to the line.", zh: "它在虚线上，并且从该点看，a 位于与直线垂直的方向。" },
    vector: (q) => q.p,
    revealTex: (q) => (q.p ? `\\mathbf p = \\frac{\\mathbf a\\cdot\\mathbf b}{\\mathbf b\\cdot\\mathbf b}\\,\\mathbf b ${rel(q.dot, q.bb, ...q.b)} \\frac{${n(q.dot)}}{${n(q.bb)}}${vecTex(q.b)} ${rel(...q.p)} ${vecTex(q.p)}` : ""),
    explain: { en: "Two conditions fix the point: it is on the line, and the leftover $\\mathbf a-\\mathbf p$ is perpendicular to $\\mathbf b$.", zh: "两个条件确定该点：它在直线上，且剩余部分 $\\mathbf a-\\mathbf p$ 与 $\\mathbf b$ 垂直。" },
  },
  {
    id: "rescale", task: "conceptual", kind: "choice", setup: { a: [2, 3], b: [2, 0.5] },
    prompt: { en: "If $\\mathbf b$ is multiplied by 3, what happens to the projection of $\\mathbf a$ onto the line spanned by $\\mathbf b$?", zh: "若 $\\mathbf b$ 乘以 3，$\\mathbf a$ 在 $\\mathbf b$ 所张直线上的投影会怎样？" },
    hint: { en: "Does the line change?", zh: "直线改变了吗？" },
    options: [
      { id: "3", text: { en: "It becomes 3 times as long", zh: "变为 3 倍长" } },
      { id: "same", text: { en: "It does not change", zh: "不变" } },
      { id: "third", text: { en: "It becomes one third as long", zh: "变为三分之一" } },
      { id: "9", text: { en: "It becomes 9 times as long", zh: "变为 9 倍长" } },
    ],
    correct: () => "same",
    explain: { en: "$\\frac{\\mathbf a\\cdot 3\\mathbf b}{3\\mathbf b\\cdot 3\\mathbf b}\\,3\\mathbf b = \\frac{9}{9}\\cdot\\frac{\\mathbf a\\cdot\\mathbf b}{\\mathbf b\\cdot\\mathbf b}\\,\\mathbf b$. The coefficient $t^*$ shrinks to a third, exactly cancelling the longer $\\mathbf b$.", zh: "$\\frac{\\mathbf a\\cdot 3\\mathbf b}{3\\mathbf b\\cdot 3\\mathbf b}\\,3\\mathbf b = \\frac{9}{9}\\cdot\\frac{\\mathbf a\\cdot\\mathbf b}{\\mathbf b\\cdot\\mathbf b}\\,\\mathbf b$。系数 $t^*$ 缩为三分之一，恰好抵消更长的 $\\mathbf b$。" },
    demo: { label: { en: "Multiply b by 3 and watch p", zh: "把 b 乘以 3，观察 p" }, apply: (p) => ({ a: p.a, b: [3 * p.b[0], 3 * p.b[1]] }) },
  },
  {
    id: "scalar", task: "numerical", kind: "number", setup: { a: [-2, 3], b: [3, 4] },
    prompt: { en: "Compute the scalar projection $s$ of $\\mathbf a = (-2, 3)$ on $\\mathbf b = (3, 4)$.", zh: "计算 $\\mathbf a = (-2, 3)$ 在 $\\mathbf b = (3, 4)$ 上的标量投影 $s$。" },
    hint: { en: "s = a·b / ‖b‖, and ‖(3, 4)‖ = 5.", zh: "s = a·b / ‖b‖，而 ‖(3, 4)‖ = 5。" },
    number: (q) => q.s,
    revealTex: (q) => (q.s === null ? "" : `s ${rel(q.dot, q.nb)} \\frac{${n(q.dot)}}{${n(q.nb)}} ${rel(q.s)} ${n(q.s)}`),
    explain: { en: "Divide by $\\|\\mathbf b\\|$ once for a length. Dividing by $\\|\\mathbf b\\|^2$ gives $t^*$, a multiple of $\\mathbf b$, which is a different quantity.", zh: "求长度时除以一次 $\\|\\mathbf b\\|$。除以 $\\|\\mathbf b\\|^2$ 得到的是 $t^*$，即 $\\mathbf b$ 的倍数，两者不同。" },
  },
  {
    id: "vector-or-scalar", task: "conceptual", kind: "choice",
    prompt: { en: "Which of these is a vector?", zh: "下列哪个是向量？" },
    hint: { en: "Ask what type each multiplication returns.", zh: "想一想每个乘法返回什么类型。" },
    options: [
      { id: "s", text: { en: "$\\frac{\\mathbf a\\cdot\\mathbf b}{\\|\\mathbf b\\|}$" } },
      { id: "t", text: { en: "$\\frac{\\mathbf a\\cdot\\mathbf b}{\\mathbf b\\cdot\\mathbf b}$" } },
      { id: "p", text: { en: "$\\frac{\\mathbf b\\mathbf b^\\top}{\\mathbf b^\\top\\mathbf b}\\,\\mathbf a$" } },
      { id: "r", text: { en: "$\\mathbf b^\\top(\\mathbf a - \\mathbf p)$" } },
    ],
    correct: () => "p",
    explain: { en: "A matrix times a vector is a vector. The first is the scalar projection, the second the coefficient $t^*$, and the last a dot product that equals 0.", zh: "矩阵乘向量得到向量。第一个是标量投影，第二个是系数 $t^*$，最后一个是等于 0 的点积。" },
  },
  {
    id: "assumption", task: "error-identification", kind: "choice", setup: { a: [2, 3], b: [0, 0] },
    prompt: { en: "$\\mathbf p = \\frac{\\mathbf a\\cdot\\mathbf b}{\\mathbf b\\cdot\\mathbf b}\\,\\mathbf b$ is being used with the vectors shown. Which assumption is violated?", zh: "对图中的向量使用 $\\mathbf p = \\frac{\\mathbf a\\cdot\\mathbf b}{\\mathbf b\\cdot\\mathbf b}\\,\\mathbf b$，违反了哪个假设？" },
    hint: { en: "Check the denominator.", zh: "检查分母。" },
    options: [
      { id: "unit", text: { en: "b must be a unit vector", zh: "b 必须是单位向量" } },
      { id: "nonzero", text: { en: "b must be nonzero", zh: "b 必须非零" } },
      { id: "acute", text: { en: "The angle must be acute", zh: "夹角必须为锐角" } },
    ],
    correct: () => "nonzero",
    explain: { en: "With $\\mathbf b = \\mathbf 0$ the denominator is 0 and there is no line. A unit length is convenient but not needed, and obtuse angles simply give a negative coefficient.", zh: "$\\mathbf b = \\mathbf 0$ 时分母为 0，也没有直线。单位长度只是方便而非必要；钝角只会使系数为负。" },
  },
  {
    id: "construct-behind", task: "near-transfer", kind: "construct", setup: { a: [2, 3], b: [4, 1] },
    prompt: { en: "Construct a pair whose scalar projection is negative and whose projection $\\mathbf p$ has length exactly 2.", zh: "构造一对向量，使标量投影为负，且投影 $\\mathbf p$ 的长度恰为 2。" },
    hint: { en: "Put b on the horizontal axis. Then s is just a₁.", zh: "把 b 放在水平轴上，此时 s 就是 a₁。" },
    test: (q) => q.s !== null && Math.abs(q.s + 2) < 1e-6,
    revealTex: (q) => (q.s === null ? "\\mathbf b = \\mathbf 0" : `s ${rel(q.s)} ${n(q.s)}`),
    explain: { en: "You need $s = -2$. The length of the arrow is $|s|$, so a negative $s$ and a positive length are compatible.", zh: "需要 $s = -2$。箭头长度为 $|s|$，因此 $s$ 为负与长度为正并不矛盾。" },
  },
  {
    id: "missing-derivative", task: "reconstruction", kind: "choice",
    prompt: { en: "Fill in the gap: $f(t) = \\mathbf a^\\top\\mathbf a - 2t\\,\\mathbf a^\\top\\mathbf b + t^2\\,\\mathbf b^\\top\\mathbf b \\;\\Rightarrow\\; f'(t) = \\;?$", zh: "填空：$f(t) = \\mathbf a^\\top\\mathbf a - 2t\\,\\mathbf a^\\top\\mathbf b + t^2\\,\\mathbf b^\\top\\mathbf b \\;\\Rightarrow\\; f'(t) = \\;?$" },
    hint: { en: "The three dot products are constants.", zh: "三个点积都是常数。" },
    options: [
      { id: "a", text: { en: "$-2\\,\\mathbf a^\\top\\mathbf b + 2t\\,\\mathbf b^\\top\\mathbf b$" } },
      { id: "b", text: { en: "$2\\mathbf a - 2t\\,\\mathbf a^\\top\\mathbf b$" } },
      { id: "c", text: { en: "$-2\\,\\mathbf a^\\top\\mathbf b + t\\,\\mathbf b^\\top\\mathbf b$" } },
    ],
    correct: () => "a",
    explain: { en: "The first term is constant in t, the second is linear, the third is quadratic. Option two mixes a vector with a scalar, which cannot be a derivative of a scalar function of t.", zh: "第一项对 t 为常数，第二项一次，第三项二次。第二个选项把向量与标量相加，不可能是 t 的标量函数的导数。" },
  },
  {
    id: "twice", task: "far-transfer", kind: "choice",
    prompt: { en: "Let $P$ be an orthogonal projection matrix. What is $(I - P)^2$?", zh: "设 $P$ 为正交投影矩阵，$(I - P)^2$ 等于什么？" },
    hint: { en: "Expand and use P² = P.", zh: "展开并使用 P² = P。" },
    options: [
      { id: "zero", text: { en: "The zero matrix", zh: "零矩阵" } },
      { id: "ip", text: { en: "$I - P$" } },
      { id: "i", text: { en: "$I$" } },
      { id: "p", text: { en: "$P$" } },
    ],
    correct: () => "ip",
    explain: { en: "$(I-P)^2 = I - 2P + P^2 = I - P$. So $I - P$ is itself a projection: it returns the residual, projecting onto the orthogonal complement.", zh: "$(I-P)^2 = I - 2P + P^2 = I - P$。因此 $I - P$ 本身也是投影：它返回残差，即投影到正交补空间。" },
  },
  {
    id: "explain-closest", task: "far-transfer", kind: "explain",
    prompt: { en: "Two people define $\\mathbf p$ differently: “drop a perpendicular” and “find the closest point”. Explain why they always get the same answer.", zh: "两人对 $\\mathbf p$ 的定义不同：“作垂线”与“找最近点”。解释为何答案总相同。" },
    hint: { en: "Compare any other point q on the line using Pythagoras.", zh: "用勾股定理比较直线上任意另一点 q。" },
    checklist: [
      { en: "For any other point $\\mathbf q$ on the line, $\\mathbf p-\\mathbf q$ lies along the line and is perpendicular to $\\mathbf a-\\mathbf p$.", zh: "对直线上任意另一点 $\\mathbf q$，$\\mathbf p-\\mathbf q$ 沿直线方向，与 $\\mathbf a-\\mathbf p$ 垂直。" },
      { en: "So $\\|\\mathbf a-\\mathbf q\\|^2 = \\|\\mathbf a-\\mathbf p\\|^2 + \\|\\mathbf p-\\mathbf q\\|^2$, which is larger unless $\\mathbf q = \\mathbf p$.", zh: "故 $\\|\\mathbf a-\\mathbf q\\|^2 = \\|\\mathbf a-\\mathbf p\\|^2 + \\|\\mathbf p-\\mathbf q\\|^2$，除非 $\\mathbf q = \\mathbf p$，否则更大。" },
      { en: "Or by calculus: $f'(t) = -2\\,\\mathbf b^\\top(\\mathbf a - t\\mathbf b)$ is zero exactly when the residual is perpendicular.", zh: "或用微积分：$f'(t) = -2\\,\\mathbf b^\\top(\\mathbf a - t\\mathbf b)$ 为零当且仅当残差垂直。" },
    ],
    explain: { en: "Derivations A and B follow these two routes to the same formula.", zh: "推导 A 与 B 正是沿这两条路径得到同一公式。" },
  },
];
