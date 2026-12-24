import type { L } from "@/i18n";
import { apply, det2, mul, type M2, type V2 } from "@/lib/linear-algebra/maps2d";
import { contourSegments } from "@/lib/renderers/canvas";
import { matTex, n, rel, vecTex } from "@/lib/reasoning/format";
import type { VisualObject } from "@/lib/reasoning/scene";

export type Verdict = "agrees" | "fails" | "silent";
export type Params = Record<string, number>;

export interface Counterexample {
  id: string;
  claim: L;
  /** An informal claim is a guess; a flawed theorem is a true statement with a hypothesis left out. */
  status: "informal" | "missing-hypothesis";
  /** What the corrected statement needs. */
  assumptions: L[];
  params: { id: string; label: L; min: number; max: number; step: number }[];
  start: Params;
  /** A known failing case. */
  counter: Params;
  evaluate: (p: Params) => { verdict: Verdict; lines: string[]; reading: L };
  scene: (p: Params) => VisualObject[];
  extent: number;
  failure: L;
  corrected: L;
  correctedTex?: string;
  breakTheorem: { theorem: L; options: { id: string; text: L; breaks: boolean; why: L }[] };
  discovery?: string;
}

const O: V2 = [0, 0];
const rad = (d: number) => (d * Math.PI) / 180;
/** Exact at multiples of 90°, so right angles are not blurred by rounding. */
const cosd = (d: number) => (Math.abs(d % 180) === 90 ? 0 : Math.cos(rad(d)));
const sind = (d: number) => (d % 180 === 0 ? 0 : Math.sin(rad(d)));
const snap = (x: number) => (Math.abs(x) < 1e-12 ? 0 : x);
const arrowTo = (id: string, role: VisualObject["role"], to: V2, label: string, extra: Partial<VisualObject> = {}): VisualObject[] => (Math.hypot(...to) > 1e-9 ? [{ id, role, shape: { type: "arrow", from: O, to }, label, width: 2.6, ...extra }] : []);
const square = (M: M2): V2[] => [[0, 0], [1, 0], [1, 1], [0, 1]].map((v) => apply(M, v as V2));

const covariance = (m: number, k: number) => {
  const xs = [-2, -1, 0, 1, 2].map((x) => x + m);
  const ys = xs.map((x) => k * x * x);
  const mean = (v: number[]) => v.reduce((a, b) => a + b, 0) / v.length;
  const mx = mean(xs);
  const my = mean(ys);
  return { xs, ys, mx, my, cov: snap(mean(xs.map((x, i) => (x - mx) * (ys[i] - my)))) };
};

const commuteMats = (p: Params): [M2, M2] => [
  [[cosd(p.phi), -sind(p.phi)], [sind(p.phi), cosd(p.phi)]],
  [[p.sx, 0], [0, p.sy]],
];

export const COUNTEREXAMPLES: Counterexample[] = [
  {
    id: "dot-positive",
    claim: { en: "The dot product is always positive.", zh: "点积总是正数。" },
    status: "informal",
    assumptions: [{ en: "Both vectors are nonzero.", zh: "两个向量都非零。" }, { en: "The angle between them is less than 90°.", zh: "夹角小于 90°。" }],
    params: [
      { id: "theta", label: { en: "Angle (degrees)", zh: "夹角（度）" }, min: 0, max: 180, step: 5 },
      { id: "la", label: { en: "Length of a", zh: "a 的长度" }, min: 0, max: 3, step: 0.5 },
      { id: "lb", label: { en: "Length of b", zh: "b 的长度" }, min: 0, max: 3, step: 0.5 },
    ],
    start: { theta: 40, la: 2, lb: 2.5 },
    counter: { theta: 180, la: 2, lb: 2.5 },
    evaluate: (p) => {
      const d = snap(p.la * p.lb * cosd(p.theta));
      const zero = p.la === 0 || p.lb === 0;
      return {
        verdict: d > 0 ? "agrees" : "fails",
        lines: zero ? [`\\mathbf a\\cdot\\mathbf b = 0`] : [`\\mathbf a\\cdot\\mathbf b = (${n(p.la)})(${n(p.lb)})\\cos ${p.theta}^\\circ ${rel(d)} ${n(d)}`],
        reading: d > 0 ? { en: "Positive here, because the arrows lean the same way.", zh: "此处为正，因为两箭头大致同向。" } : zero ? { en: "One vector is zero, so the product is 0, which is not positive.", zh: "其中一个向量为零，点积为 0，不是正数。" } : d === 0 ? { en: "Zero at a right angle, and zero is not positive.", zh: "直角时为零，而零不是正数。" } : { en: "Negative: a has a component against b.", zh: "为负：a 在 b 的反方向上有分量。" },
      };
    },
    scene: (p) => [...arrowTo("b", "b", [p.lb, 0], "b", { double: true }), ...arrowTo("a", "a", [p.la * cosd(p.theta), p.la * sind(p.theta)], "a")],
    extent: 4,
    failure: { en: "Lengths are never negative, but cos θ is negative for every angle beyond 90°. The product inherits that sign.", zh: "长度不会为负，但 θ 超过 90° 时 cos θ 为负，乘积继承了这个符号。" },
    corrected: { en: "For nonzero vectors, the sign of a·b is the sign of cos θ: positive for acute angles, zero at right angles, negative for obtuse angles. Only a·a is guaranteed to be nonnegative.", zh: "对非零向量，a·b 的符号即 cos θ 的符号：锐角为正，直角为零，钝角为负。只有 a·a 保证非负。" },
    correctedTex: "\\mathbf a\\cdot\\mathbf a = \\|\\mathbf a\\|^2 \\ge 0",
    breakTheorem: {
      theorem: { en: "Theorem. If a and b are nonzero and θ < 90°, then a·b > 0.", zh: "定理：若 a、b 非零且 θ < 90°，则 a·b > 0。" },
      options: [
        { id: "angle", text: { en: "Drop “θ < 90°”", zh: "去掉“θ < 90°”" }, breaks: true, why: { en: "Opposite vectors then give −‖a‖‖b‖.", zh: "此时反向向量给出 −‖a‖‖b‖。" } },
        { id: "unit", text: { en: "Drop “a and b are drawn from the same origin”", zh: "去掉“a 与 b 从同一原点画出”" }, breaks: false, why: { en: "This was never an assumption. Sliding an arrow does not change its components.", zh: "这从来不是假设。平移箭头不改变其分量。" } },
        { id: "integer", text: { en: "Allow non-integer components", zh: "允许非整数分量" }, breaks: false, why: { en: "The theorem holds for all real components.", zh: "定理对所有实数分量成立。" } },
      ],
    },
  },
  {
    id: "zero-dot-angle",
    claim: { en: "If a·b = 0, the vectors meet at 90°.", zh: "若 a·b = 0，则两向量成 90°。" },
    status: "missing-hypothesis",
    assumptions: [{ en: "Both vectors are nonzero.", zh: "两个向量都非零。" }],
    params: [
      { id: "la", label: { en: "Length of a", zh: "a 的长度" }, min: 0, max: 3, step: 0.5 },
      { id: "theta", label: { en: "Direction of a (degrees)", zh: "a 的方向（度）" }, min: 0, max: 180, step: 5 },
    ],
    start: { la: 2, theta: 90 },
    counter: { la: 0, theta: 40 },
    evaluate: (p) => {
      const d = snap(2.5 * p.la * cosd(p.theta));
      if (p.la === 0) return { verdict: "fails", lines: ["\\mathbf a = \\mathbf 0,\\quad \\mathbf a\\cdot\\mathbf b = 0,\\quad \\theta \\text{ undefined}"], reading: { en: "The product is 0, but there is no angle at all.", zh: "点积为 0，但根本不存在夹角。" } };
      return d === 0 ? { verdict: "agrees", lines: ["\\mathbf a\\cdot\\mathbf b = 0,\\quad \\theta = 90^\\circ"], reading: { en: "Both arrows exist and meet at a right angle.", zh: "两箭头都存在且成直角。" } } : { verdict: "silent", lines: [`\\mathbf a\\cdot\\mathbf b ${rel(d)} ${n(d)} \\neq 0`], reading: { en: "The hypothesis a·b = 0 is not met, so this case says nothing about the claim.", zh: "前提 a·b = 0 不满足，这个例子对该命题没有说明力。" } };
    },
    scene: (p) => [...arrowTo("b", "b", [2.5, 0], "b", { double: true }), ...arrowTo("a", "a", [p.la * cosd(p.theta), p.la * sind(p.theta)], "a")],
    extent: 4,
    failure: { en: "Dividing by ‖a‖‖b‖ to get cos θ needs both lengths to be nonzero.", zh: "除以 ‖a‖‖b‖ 求 cos θ 时，两长度都必须非零。" },
    corrected: { en: "For nonzero a and b, a·b = 0 exactly when θ = 90°. The zero vector is orthogonal to everything by definition, without having an angle.", zh: "对非零的 a、b，a·b = 0 当且仅当 θ = 90°。零向量按定义与一切向量正交，但没有夹角。" },
    correctedTex: "\\mathbf a,\\mathbf b \\neq \\mathbf 0:\\quad \\mathbf a\\cdot\\mathbf b = 0 \\iff \\theta = 90^\\circ",
    breakTheorem: {
      theorem: { en: "Theorem. If a ≠ 0, b ≠ 0 and a·b = 0, then θ = 90°.", zh: "定理：若 a ≠ 0、b ≠ 0 且 a·b = 0，则 θ = 90°。" },
      options: [
        { id: "nonzero", text: { en: "Drop “a ≠ 0”", zh: "去掉“a ≠ 0”" }, breaks: true, why: { en: "With a = 0 the product is 0 and θ is undefined.", zh: "a = 0 时点积为 0，而 θ 无定义。" } },
        { id: "dim", text: { en: "Work in ℝ³ instead of ℝ²", zh: "在 ℝ³ 而非 ℝ² 中" }, breaks: false, why: { en: "Two vectors always lie in a common plane, so the statement is unchanged.", zh: "两个向量总在同一平面内，结论不变。" } },
        { id: "length", text: { en: "Let the lengths differ", zh: "允许长度不同" }, breaks: false, why: { en: "Rescaling by a nonzero number never changes whether the product is zero.", zh: "乘以非零数不会改变点积是否为零。" } },
      ],
    },
  },
  {
    id: "cancel-dot",
    claim: { en: "If a·b = a·c, then b = c.", zh: "若 a·b = a·c，则 b = c。" },
    status: "informal",
    assumptions: [{ en: "The equality holds for every a, not just one.", zh: "等式对每一个 a 成立，而不只是某一个。" }],
    params: [{ id: "s", label: { en: "Move c perpendicular to a", zh: "沿垂直于 a 的方向移动 c" }, min: -2, max: 2, step: 0.25 }],
    start: { s: 0 },
    counter: { s: 1.5 },
    evaluate: (p) => {
      const c: V2 = [1, 1 + p.s];
      return { verdict: p.s === 0 ? "agrees" : "fails", lines: [`\\mathbf a\\cdot\\mathbf b = 3,\\quad \\mathbf a\\cdot\\mathbf c = 3`, `\\mathbf b = (1,\\,1),\\quad \\mathbf c = ${vecTex(c)}`], reading: p.s === 0 ? { en: "Here c happens to equal b.", zh: "此处 c 恰好等于 b。" } : { en: "The products agree although the vectors differ.", zh: "向量不同，点积却相等。" } };
    },
    scene: (p) => [
      { id: "level", role: "neutral", shape: { type: "strokes", segs: [[1, -4, 1, 4]] }, dash: [4, 4], width: 1.2 },
      ...arrowTo("a", "a", [3, 0], "a"),
      ...arrowTo("b", "b", [1, 1], "b", { double: true }),
      ...arrowTo("c", "transform", [1, 1 + p.s], "c", { dash: [7, 4] }),
    ],
    extent: 4,
    failure: { en: "a·b only sees the shadow of b on a. Every vector on the dashed line has the same shadow, so the dot product cannot tell them apart. You cannot divide by a vector.", zh: "a·b 只看到 b 在 a 上的投影。虚线上的每个向量投影都相同，点积无法区分它们。向量不能作除数。" },
    corrected: { en: "a·b = a·c means a is orthogonal to b − c. If this holds for every a, then b = c.", zh: "a·b = a·c 表示 a 与 b − c 正交。若对每个 a 都成立，则 b = c。" },
    correctedTex: "\\mathbf a\\cdot\\mathbf b = \\mathbf a\\cdot\\mathbf c \\iff \\mathbf a\\cdot(\\mathbf b-\\mathbf c) = 0",
    breakTheorem: {
      theorem: { en: "Theorem. If a·b = a·c for every vector a, then b = c.", zh: "定理：若对每个向量 a 都有 a·b = a·c，则 b = c。" },
      options: [
        { id: "every", text: { en: "Replace “for every a” by “for one a”", zh: "把“对每个 a”改为“对某个 a”" }, breaks: true, why: { en: "One a only fixes one shadow.", zh: "一个 a 只能确定一个投影。" } },
        { id: "basis", text: { en: "Replace “for every a” by “for every a in a basis”", zh: "把“对每个 a”改为“对一组基中的每个 a”" }, breaks: false, why: { en: "A basis is enough: equality extends to all combinations by bilinearity.", zh: "一组基就够了：由双线性可推广到所有线性组合。" } },
        { id: "unit", text: { en: "Require only unit vectors a", zh: "只要求单位向量 a" }, breaks: false, why: { en: "Every direction is still tested, and rescaling adds nothing new.", zh: "所有方向仍被检验，缩放不提供新信息。" } },
      ],
    },
  },
  {
    id: "projection-invertible",
    claim: { en: "A projection matrix is always invertible.", zh: "投影矩阵总是可逆的。" },
    status: "informal",
    assumptions: [{ en: "The projection is onto the whole space, so that P = I.", zh: "投影到整个空间，此时 P = I。" }],
    params: [
      { id: "k", label: { en: "Dimension of the target (1 = line, 2 = plane)", zh: "目标维数（1 = 直线，2 = 平面）" }, min: 1, max: 2, step: 1 },
      { id: "phi", label: { en: "Direction of the line (degrees)", zh: "直线方向（度）" }, min: 0, max: 180, step: 5 },
    ],
    start: { k: 2, phi: 30 },
    counter: { k: 1, phi: 30 },
    evaluate: (p) => {
      const c = cosd(p.phi), s = sind(p.phi);
      const P: M2 = p.k === 2 ? [[1, 0], [0, 1]] : [[c * c, c * s], [c * s, s * s]];
      const d = snap(det2(P));
      return { verdict: d === 0 ? "fails" : "agrees", lines: [`P ${rel(...P.flat())} ${matTex(P)}`, `\\det P = ${n(d)}`], reading: d === 0 ? { en: "The plane is flattened to a line. Points on one perpendicular share an image, so nothing can undo P.", zh: "平面被压成直线，同一垂线上的点像相同，因此无法还原。" } : { en: "Projecting the plane onto itself does nothing: P = I, the one invertible projection.", zh: "把平面投影到自身什么也不做：P = I，这是唯一可逆的投影。" } };
    },
    scene: (p) => {
      const c = cosd(p.phi), s = sind(p.phi);
      const P: M2 = p.k === 2 ? [[1, 0], [0, 1]] : [[c * c, c * s], [c * s, s * s]];
      const pairs: [V2, V2][] = [];
      for (let i = -3; i <= 3; i++) for (let j = -2; j <= 2; j++) pairs.push([[i, j], apply(P, [i, j])]);
      return [...(p.k === 1 ? [{ id: "line", role: "b" as const, shape: { type: "line" as const, dir: [c, s] as V2 }, dash: [6, 6], width: 1.4 }] : []), { id: "moves", role: "transform", shape: { type: "moves", pairs } }];
    },
    extent: 4,
    failure: { en: "If P² = P and P had an inverse, multiplying by P⁻¹ would give P = I. So every projection except the identity is singular.", zh: "若 P² = P 且 P 可逆，两边乘 P⁻¹ 得 P = I。因此除恒等矩阵外，投影都是奇异的。" },
    corrected: { en: "A projection matrix is invertible only when it is the identity.", zh: "投影矩阵可逆当且仅当它是恒等矩阵。" },
    correctedTex: "P^2 = P \\text{ and } P \\text{ invertible} \\iff P = I",
    breakTheorem: {
      theorem: { en: "Theorem. An n×n projection matrix of rank n is invertible.", zh: "定理：秩为 n 的 n×n 投影矩阵可逆。" },
      options: [
        { id: "rank", text: { en: "Drop “of rank n”", zh: "去掉“秩为 n”" }, breaks: true, why: { en: "Lower rank means a nonzero vector is sent to zero.", zh: "秩更低意味着某个非零向量被映为零。" } },
        { id: "symm", text: { en: "Allow slanted (non-symmetric) projections", zh: "允许斜（非对称）投影" }, breaks: false, why: { en: "P² = P with full rank still forces P = I.", zh: "P² = P 且满秩仍推出 P = I。" } },
        { id: "size", text: { en: "Let n be large", zh: "让 n 很大" }, breaks: false, why: { en: "The argument P = P⁻¹P² does not depend on n.", zh: "论证 P = P⁻¹P² 与 n 无关。" } },
      ],
    },
    discovery: "singular",
  },
  {
    id: "idempotent-orthogonal",
    claim: { en: "If P² = P, then P is an orthogonal projection.", zh: "若 P² = P，则 P 是正交投影。" },
    status: "missing-hypothesis",
    assumptions: [{ en: "P is symmetric: Pᵀ = P.", zh: "P 对称：Pᵀ = P。" }],
    params: [{ id: "k", label: { en: "Slant k", zh: "倾斜量 k" }, min: -2, max: 2, step: 0.25 }],
    start: { k: 0 },
    counter: { k: 1 },
    evaluate: (p) => {
      const P: M2 = [[1, p.k], [0, 0]];
      return { verdict: p.k === 0 ? "agrees" : "fails", lines: [`P = ${matTex(P)},\\quad P^2 = ${matTex(mul(P, P))}`, `P^\\top = ${matTex([[1, 0], [p.k, 0]])}`], reading: p.k === 0 ? { en: "Symmetric: every point drops straight down onto the axis.", zh: "对称：每个点垂直落到轴上。" } : { en: "Still P² = P, but the points slide in at a slant, so the residual is not perpendicular.", zh: "仍有 P² = P，但点沿斜线移动，残差不垂直。" } };
    },
    scene: (p) => {
      const pairs: [V2, V2][] = [];
      for (let i = -2; i <= 2; i++) for (const j of [-2, -1, 1, 2]) pairs.push([[i, j], [i + p.k * j, 0]]);
      return [{ id: "line", role: "b", shape: { type: "line", dir: [1, 0] }, dash: [6, 6], width: 1.4 }, { id: "moves", role: "transform", shape: { type: "moves", pairs } }];
    },
    extent: 4,
    failure: { en: "Idempotence only says that landing points stay put. It says nothing about the direction of travel.", zh: "幂等只说明落点不再移动，对移动方向没有约束。" },
    corrected: { en: "P is an orthogonal projection exactly when P² = P and Pᵀ = P.", zh: "P 是正交投影当且仅当 P² = P 且 Pᵀ = P。" },
    correctedTex: "P^2 = P = P^\\top",
    breakTheorem: {
      theorem: { en: "Theorem. If P² = P and Pᵀ = P, then the residual x − Px is orthogonal to every Py.", zh: "定理：若 P² = P 且 Pᵀ = P，则残差 x − Px 与每个 Py 正交。" },
      options: [
        { id: "symm", text: { en: "Drop “Pᵀ = P”", zh: "去掉“Pᵀ = P”" }, breaks: true, why: { en: "The slanted projection is idempotent but not orthogonal.", zh: "斜投影幂等但不正交。" } },
        { id: "rank", text: { en: "Allow any rank", zh: "允许任意秩" }, breaks: false, why: { en: "Rank was not assumed. The proof (x − Px)ᵀPy = xᵀ(P − P²)y = 0 works for all.", zh: "并未假设秩。证明 (x − Px)ᵀPy = xᵀ(P − P²)y = 0 普遍成立。" } },
        { id: "unit", text: { en: "Use a direction b that is not a unit vector", zh: "使用非单位方向向量 b" }, breaks: false, why: { en: "bbᵀ/(bᵀb) already divides the length out.", zh: "bbᵀ/(bᵀb) 已除去长度。" } },
      ],
    },
  },
  {
    id: "commute",
    claim: { en: "Matrix multiplication is commutative: AB = BA.", zh: "矩阵乘法可交换：AB = BA。" },
    status: "informal",
    assumptions: [{ en: "A special relation between A and B, for example uniform scaling, which commutes with everything.", zh: "A 与 B 之间有特殊关系，例如均匀缩放与任何矩阵可交换。" }],
    params: [
      { id: "phi", label: { en: "A rotates by (degrees)", zh: "A 旋转（度）" }, min: 0, max: 180, step: 5 },
      { id: "sx", label: { en: "B stretches x by", zh: "B 沿 x 拉伸" }, min: 0.5, max: 2, step: 0.25 },
      { id: "sy", label: { en: "B stretches y by", zh: "B 沿 y 拉伸" }, min: 0.5, max: 2, step: 0.25 },
    ],
    start: { phi: 45, sx: 1.5, sy: 1.5 },
    counter: { phi: 45, sx: 2, sy: 0.5 },
    evaluate: (p) => {
      const [A, B] = commuteMats(p);
      const AB = mul(A, B), BA = mul(B, A);
      const same = AB.every((r, i) => r.every((v, j) => Math.abs(v - BA[i][j]) < 1e-12));
      return { verdict: same ? "agrees" : "fails", lines: [`AB ${rel(...AB.flat())} ${matTex(AB)}`, `BA ${rel(...BA.flat())} ${matTex(BA)}`], reading: same ? { en: "These two happen to commute. Uniform scaling has no preferred direction, and a half turn keeps both axes.", zh: "这两个恰好可交换：均匀缩放没有特殊方向，半圈旋转保持两条轴。" } : { en: "Stretch then rotate differs from rotate then stretch: the two outlines do not coincide.", zh: "先拉伸再旋转，与先旋转再拉伸不同：两个轮廓不重合。" } };
    },
    scene: (p) => {
      const [A, B] = commuteMats(p);
      return [
        { id: "AB", role: "a", shape: { type: "polygon", points: square(mul(A, B)) }, label: "AB", width: 2 },
        { id: "BA", role: "b", shape: { type: "polygon", points: square(mul(B, A)) }, label: "BA", width: 3 },
      ];
    },
    extent: 2.6,
    failure: { en: "A product means doing one map after another. Rotation moves the directions that the stretch acts on, so the order matters.", zh: "乘积表示依次作用。旋转会改变拉伸所作用的方向，因此次序重要。" },
    corrected: { en: "Matrix multiplication is associative but not commutative. Particular pairs may commute; for diagonalizable matrices this happens exactly when they share a basis of eigenvectors.", zh: "矩阵乘法满足结合律但不满足交换律。个别矩阵对可以交换；对可对角化矩阵，当且仅当它们有公共的特征向量基。" },
    correctedTex: "(AB)C = A(BC),\\qquad AB \\neq BA \\text{ in general}",
    breakTheorem: {
      theorem: { en: "Theorem. A uniform scaling cI commutes with every square matrix A.", zh: "定理：均匀缩放 cI 与任意方阵 A 可交换。" },
      options: [
        { id: "uniform", text: { en: "Drop “uniform”: scale the axes differently", zh: "去掉“均匀”：各轴缩放不同" }, breaks: true, why: { en: "A rotation then moves the stretched direction.", zh: "旋转会移动被拉伸的方向。" } },
        { id: "neg", text: { en: "Allow c to be negative", zh: "允许 c 为负" }, breaks: false, why: { en: "(cI)A = cA = A(cI) for every real c.", zh: "对任意实数 c，(cI)A = cA = A(cI)。" } },
        { id: "sing", text: { en: "Allow A to be singular", zh: "允许 A 奇异" }, breaks: false, why: { en: "Invertibility was never used.", zh: "从未用到可逆性。" } },
      ],
    },
  },
  {
    id: "diagonalizable",
    claim: { en: "Every square matrix is diagonalizable.", zh: "每个方阵都可对角化。" },
    status: "informal",
    assumptions: [{ en: "The matrix has a full basis of eigenvectors. Distinct eigenvalues are sufficient; so is being real symmetric.", zh: "矩阵有一组由特征向量构成的基。特征值互异是充分条件；实对称也是。" }],
    params: [
      { id: "l", label: { en: "First eigenvalue λ", zh: "第一个特征值 λ" }, min: 0, max: 2, step: 0.25 },
      { id: "m", label: { en: "Second eigenvalue μ", zh: "第二个特征值 μ" }, min: 0, max: 2, step: 0.25 },
      { id: "c", label: { en: "Corner entry c", zh: "右上角元素 c" }, min: 0, max: 2, step: 0.25 },
    ],
    start: { l: 2, m: 1, c: 1 },
    counter: { l: 1, m: 1, c: 1 },
    evaluate: (p) => {
      const A = matTex([[p.l, p.c], [0, p.m]]);
      const defective = p.l === p.m && p.c !== 0;
      const scalar = p.l === p.m && p.c === 0;
      return {
        verdict: defective ? "fails" : "agrees",
        lines: [`A = ${A}`, defective ? `A - ${n(p.l)}I = ${matTex([[0, p.c], [0, 0]])} \\;\\Rightarrow\\; \\text{only } \\mathbf v_1 = (1, 0)` : scalar ? `A = ${n(p.l)}I` : `\\mathbf v_1 = (1, 0),\\quad \\mathbf v_2 \\propto ${vecTex([p.c, p.m - p.l])}`],
        reading: defective ? { en: "Two equal eigenvalues but only one eigendirection. No basis of eigenvectors exists.", zh: "两个特征值相等，但只有一个特征方向，不存在特征向量基。" } : scalar ? { en: "A repeated eigenvalue is not enough to fail: here every vector is an eigenvector.", zh: "特征值重复不一定失败：此处每个向量都是特征向量。" } : { en: "Two independent eigenvectors form a basis, so A is diagonalizable.", zh: "两个线性无关的特征向量构成基，A 可对角化。" },
      };
    },
    scene: (p) => {
      const v2: V2 = p.c === 0 ? [0, 1] : [p.c, p.m - p.l];
      const h = Math.hypot(...v2);
      return [
        { id: "square", role: "neutral", shape: { type: "polygon", points: square([[p.l, p.c], [0, p.m]]) }, width: 1.2 },
        { id: "l1", role: "a", shape: { type: "line", dir: [1, 0] }, width: 1, dash: [6, 6] },
        { id: "l2", role: "b", shape: { type: "line", dir: [v2[0] / h, v2[1] / h] }, width: 1, dash: [2, 5] },
        ...arrowTo("v2", "b", [(1.6 * v2[0]) / h, (1.6 * v2[1]) / h], "v₂", { double: true }),
        ...arrowTo("v1", "a", [1.6, 0], "v₁"),
      ];
    },
    extent: 3.2,
    failure: { en: "As μ approaches λ the second eigendirection swings onto the first. At λ = μ with c ≠ 0 they merge. This is a nontrivial Jordan block.", zh: "当 μ 趋近 λ 时，第二个特征方向转向第一个；λ = μ 且 c ≠ 0 时两者重合。这就是非平凡的 Jordan 块。" },
    corrected: { en: "An n×n matrix is diagonalizable exactly when it has n linearly independent eigenvectors. Every real symmetric matrix does.", zh: "n×n 矩阵可对角化当且仅当它有 n 个线性无关的特征向量。实对称矩阵总满足。" },
    correctedTex: "A = S\\Lambda S^{-1} \\iff A \\text{ has } n \\text{ independent eigenvectors}",
    breakTheorem: {
      theorem: { en: "Theorem. An n×n matrix with n distinct eigenvalues is diagonalizable.", zh: "定理：有 n 个互异特征值的 n×n 矩阵可对角化。" },
      options: [
        { id: "distinct", text: { en: "Drop “distinct”", zh: "去掉“互异”" }, breaks: true, why: { en: "A Jordan block repeats its eigenvalue and lacks eigenvectors. (The identity repeats too, yet is fine, so distinctness is sufficient, not necessary.)", zh: "Jordan 块的特征值重复且缺少特征向量。（恒等矩阵也重复却没问题，所以互异是充分而非必要条件。）" } },
        { id: "zero", text: { en: "Allow 0 to be an eigenvalue", zh: "允许 0 为特征值" }, breaks: false, why: { en: "Singular matrices can be diagonalizable, for example a projection.", zh: "奇异矩阵也可以对角化，例如投影矩阵。" } },
        { id: "symm", text: { en: "Allow A to be non-symmetric", zh: "允许 A 不对称" }, breaks: false, why: { en: "Symmetry was not assumed. Without it the eigenvectors are independent but not orthogonal.", zh: "并未假设对称。不对称时特征向量线性无关，但不正交。" } },
      ],
    },
  },
  {
    id: "stationary-minimum",
    claim: { en: "Every stationary point is a minimum.", zh: "每个驻点都是极小点。" },
    status: "informal",
    assumptions: [{ en: "The function is convex, or the Hessian at the point is positive definite (for a local minimum).", zh: "函数是凸的，或该点处黑塞矩阵正定（此时为局部极小）。" }],
    params: [
      { id: "p", label: { en: "Curvature along x", zh: "沿 x 的曲率系数" }, min: -1, max: 1, step: 0.25 },
      { id: "q", label: { en: "Curvature along y", zh: "沿 y 的曲率系数" }, min: -1, max: 1, step: 0.25 },
    ],
    start: { p: 1, q: 0.5 },
    counter: { p: 1, q: -1 },
    evaluate: ({ p, q }) => {
      const min = p >= 0 && q >= 0;
      const saddle = p * q < 0;
      return {
        verdict: min ? "agrees" : "fails",
        lines: [`f(x,y) = ${n(p)}x^2 + ${q < 0 ? `(${n(q)})` : n(q)}y^2,\\quad \\nabla f(0,0) = (0, 0)`, `\\nabla^2 f = ${matTex([[2 * p, 0], [0, 2 * q]])}`],
        reading: min ? (p === 0 || q === 0 ? { en: "Still a minimum, but not a strict one: f is flat along at least one direction.", zh: "仍是极小点，但不严格：至少沿一个方向是平的。" } : { en: "Both curvatures are positive, so the origin is a minimum.", zh: "两个曲率都为正，原点是极小点。" }) : saddle ? { en: "A saddle: up along one axis, down along the other.", zh: "鞍点：沿一轴上升，沿另一轴下降。" } : { en: "No direction goes up, so the origin is a maximum, not a minimum.", zh: "没有方向上升，原点是极大点而非极小点。" },
      };
    },
    scene: ({ p, q }) => {
      const f = (x: number, y: number) => p * x * x + q * y * y;
      const c = contourSegments(f, [-3, 3, -2.5, 2.5], 48, 40, [-4, -2, -1, -0.4, 0.4, 1, 2, 4]);
      const up = c.filter((x) => x.level > 0).flatMap((x) => x.segs);
      const down = c.filter((x) => x.level < 0).flatMap((x) => x.segs);
      return [
        { id: "up", role: "b", shape: { type: "strokes", segs: up }, width: 1.6 },
        { id: "down", role: "a", shape: { type: "strokes", segs: down }, width: 1.6, dash: [4, 4] },
        { id: "origin", role: "transform", shape: { type: "ring", at: O }, label: "∇f = 0" },
      ];
    },
    extent: 3,
    failure: { en: "∇f = 0 says only that the surface is level to first order. Which way it bends is decided by second-order information. Solid contours are above the point and dashed ones below.", zh: "∇f = 0 只说明曲面在一阶上水平，弯曲方向由二阶信息决定。实线等高线高于该点，虚线低于该点。" },
    corrected: { en: "At an interior minimum of a differentiable function the gradient is zero. The converse needs more, for example convexity, which makes every stationary point a global minimum.", zh: "可微函数的内部极小点处梯度为零。反过来还需更多条件，例如凸性，此时每个驻点都是全局最小点。" },
    correctedTex: "f \\text{ convex and } \\nabla f(\\mathbf x^*) = \\mathbf 0 \\;\\Rightarrow\\; \\mathbf x^* \\text{ is a global minimum}",
    breakTheorem: {
      theorem: { en: "Theorem. If f is differentiable and convex on ℝⁿ and ∇f(x*) = 0, then x* is a global minimum.", zh: "定理：若 f 在 ℝⁿ 上可微且凸，且 ∇f(x*) = 0，则 x* 是全局最小点。" },
      options: [
        { id: "convex", text: { en: "Drop “convex”", zh: "去掉“凸”" }, breaks: true, why: { en: "x² − y² is level at the origin, which is a saddle.", zh: "x² − y² 在原点水平，但那是鞍点。" } },
        { id: "strict", text: { en: "Allow f to be convex but not strictly convex", zh: "允许 f 凸但不严格凸" }, breaks: false, why: { en: "The minimum may no longer be unique, but it is still global.", zh: "最小点可能不唯一，但仍是全局的。" } },
        { id: "quad", text: { en: "Allow f to be non-quadratic", zh: "允许 f 非二次" }, breaks: false, why: { en: "The tangent-plane inequality for convex functions is all the proof uses.", zh: "证明只用到凸函数的切平面不等式。" } },
      ],
    },
    discovery: "saddle",
  },
  {
    id: "zero-covariance",
    claim: { en: "Zero covariance implies independence.", zh: "协方差为零意味着独立。" },
    status: "missing-hypothesis",
    assumptions: [{ en: "X and Y are jointly Gaussian.", zh: "X 与 Y 服从联合高斯分布。" }],
    params: [
      { id: "m", label: { en: "Centre of X", zh: "X 的中心" }, min: -1, max: 1, step: 0.25 },
      { id: "k", label: { en: "Strength k in Y = kX²", zh: "Y = kX² 中的强度 k" }, min: 0, max: 1, step: 0.25 },
    ],
    start: { m: 0.75, k: 1 },
    counter: { m: 0, k: 1 },
    evaluate: ({ m, k }) => {
      const { cov } = covariance(m, k);
      const line = `X \\text{ uniform on } \\{-2,-1,0,1,2\\}${m === 0 ? "" : ` ${m > 0 ? "+" : "-"} ${n(Math.abs(m))}`},\\quad Y = ${n(k)}X^2`;
      const covLine = `\\operatorname{Cov}(X,Y) = \\mathbb E[XY] - \\mathbb E[X]\\,\\mathbb E[Y] ${rel(cov)} ${n(cov)}`;
      if (k === 0) return { verdict: "agrees", lines: [line, covLine], reading: { en: "Y is constant, so it carries no information about X: zero covariance and independent.", zh: "Y 是常数，不含 X 的信息：协方差为零且独立。" } };
      if (cov !== 0) return { verdict: "silent", lines: [line, covLine], reading: { en: "The covariance is not zero, so the claim's hypothesis is not met. Try to balance the two halves.", zh: "协方差不为零，命题前提未满足。试着让左右两半平衡。" } };
      return { verdict: "fails", lines: [line, covLine, `\\mathbb P(Y = 0 \\mid X = 0) = 1 \\;\\neq\\; \\mathbb P(Y = 0) = \\tfrac15`], reading: { en: "Knowing X tells you Y exactly, and yet the covariance is zero.", zh: "知道 X 就能完全确定 Y，但协方差为零。" } };
    },
    scene: ({ m, k }) => {
      const { xs, ys, mx, my } = covariance(m, k);
      const curve: [number, number, number, number][] = [];
      for (let i = 0; i < 60; i++) {
        const x0 = -3 + i / 10, x1 = x0 + 0.1;
        curve.push([x0, k * x0 * x0, x1, k * x1 * x1]);
      }
      return [
        { id: "mean", role: "neutral", shape: { type: "strokes", segs: [[mx, -20, mx, 20], [-20, my, 20, my]] }, dash: [4, 4], width: 1.2 },
        { id: "curve", role: "b", shape: { type: "strokes", segs: curve }, width: 1.4 },
        ...xs.map((x, i): VisualObject => ({ id: `pt${i}`, role: "a", shape: { type: "ring", at: [x, ys[i]] } })),
      ];
    },
    extent: 6,
    failure: { en: "Covariance adds signed products around the dashed means. The left half contributes exactly the negative of the right half. A symmetric curve therefore has no linear trend, although the dependence is total.", zh: "协方差把围绕虚线均值的带符号乘积相加，左半与右半恰好相反。对称曲线没有线性趋势，但依赖关系是完全的。" },
    corrected: { en: "Independence (with finite variances) implies zero covariance. The converse holds in special families, such as jointly Gaussian variables.", zh: "独立（且方差有限）推出协方差为零。反之仅在特殊分布族中成立，例如联合高斯变量。" },
    correctedTex: "X \\perp\\!\\!\\!\\perp Y \\;\\Rightarrow\\; \\operatorname{Cov}(X,Y) = 0",
    breakTheorem: {
      theorem: { en: "Theorem. If (X, Y) is jointly Gaussian and Cov(X, Y) = 0, then X and Y are independent.", zh: "定理：若 (X, Y) 联合高斯且 Cov(X, Y) = 0，则 X 与 Y 独立。" },
      options: [
        { id: "joint", text: { en: "Replace “jointly Gaussian” by “each Gaussian on its own”", zh: "把“联合高斯”改为“各自为高斯”" }, breaks: true, why: { en: "Let Y = SX with a random sign S. Both are Gaussian and uncorrelated, but |X| = |Y|.", zh: "令 Y = SX，S 为随机符号。两者都是高斯且不相关，但 |X| = |Y|。" } },
        { id: "mean", text: { en: "Allow nonzero means", zh: "允许均值非零" }, breaks: false, why: { en: "Shifting variables changes neither covariance nor independence.", zh: "平移变量不改变协方差，也不改变独立性。" } },
        { id: "var", text: { en: "Allow different variances", zh: "允许方差不同" }, breaks: false, why: { en: "With zero covariance the joint density still factorises.", zh: "协方差为零时联合密度仍可分解。" } },
      ],
    },
    discovery: "zero-covariance",
  },
];
