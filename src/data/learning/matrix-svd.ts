import type { LearningContent } from "@/components/learning/types";

export const matrixSvdContent: LearningContent = {
  intuition: {
    en: "Watch the unit circle. Any 2×2 matrix turns it into an ellipse (possibly flattened to a segment or a point). The SVD says this always happens in three clean moves: turn, stretch along the axes, turn (or mirror) again.",
    zh: "观察单位圆。任何 2×2 矩阵都把它变成一个椭圆（也可能被压扁成线段或一个点）。SVD 告诉我们：这总可以分解为三个干净的动作——旋转、沿坐标轴伸缩、再旋转（或镜像）。",
  },
  mechanism: [
    { en: "$V^\\top$ rotates the plane so that the right singular vectors $v_1, v_2$ land on the coordinate axes. (Here V is chosen with det V = +1, so this stage is a pure rotation.)", zh: "$V^\\top$ 旋转平面，使右奇异向量 $v_1, v_2$ 落到坐标轴上。（这里选择 det V = +1，因此这一步是纯旋转。）" },
    { en: "$\\Sigma$ stretches the x-axis by $\\sigma_1$ and the y-axis by $\\sigma_2$. A zero singular value collapses that axis: the rank drops.", zh: "$\\Sigma$ 将 x 轴拉伸 $\\sigma_1$ 倍、y 轴拉伸 $\\sigma_2$ 倍。若某个奇异值为 0，该轴被压扁，秩下降。" },
    { en: "$U$ rotates the stretched axes into their final directions $u_1, u_2$. If det A < 0, U must contain a reflection — no continuous rotation can produce it, so it is animated as a flip through a line.", zh: "$U$ 将伸缩后的坐标轴旋转到最终方向 $u_1, u_2$。若 det A < 0，U 必然包含反射——任何连续旋转都无法得到它，因此以“翻转”动画表示。" },
    { en: "Composition reads right to left: $Ax = U(\\Sigma(V^\\top x))$.", zh: "复合从右往左读：$Ax = U(\\Sigma(V^\\top x))$。" },
  ],
  math: [
    { title: { en: "Definition", zh: "定义" }, tex: "A = U\\Sigma V^\\top,\\quad A\\in\\mathbb{R}^{2\\times2},\\ U^\\top U = V^\\top V = I_2,\\ \\Sigma = \\mathrm{diag}(\\sigma_1,\\sigma_2),\\ \\sigma_1\\ge\\sigma_2\\ge0" },
    {
      title: { en: "Where the singular values come from", zh: "奇异值从何而来" },
      tex: "A^\\top A = V\\Sigma^\\top U^\\top U\\Sigma V^\\top = V\\Sigma^2 V^\\top",
      text: { en: "So $v_i$ are eigenvectors of the symmetric PSD matrix $A^\\top A$ and $\\sigma_i = \\sqrt{\\lambda_i(A^\\top A)}$. When $\\sigma_i>0$, $u_i = Av_i/\\sigma_i$. (The studio computes the SVD with one-sided Jacobi rotations instead of forming $A^\\top A$, which is numerically more accurate.)", zh: "因此 $v_i$ 是对称半正定矩阵 $A^\\top A$ 的特征向量，$\\sigma_i = \\sqrt{\\lambda_i(A^\\top A)}$。当 $\\sigma_i>0$ 时 $u_i = Av_i/\\sigma_i$。（本工作室使用单边 Jacobi 旋转计算 SVD，而不显式构造 $A^\\top A$，数值上更精确。）" },
    },
    { title: { en: "Geometry of the ellipse", zh: "椭圆的几何" }, tex: "A\\,\\{x:\\|x\\|_2=1\\} = \\{\\sigma_1 c_1 u_1 + \\sigma_2 c_2 u_2 : c_1^2+c_2^2=1\\}", text: { en: "The semi-axes of the image ellipse are $\\sigma_1u_1$ and $\\sigma_2u_2$. $\\|A\\|_2 = \\sigma_1$ is the largest stretch.", zh: "像椭圆的半轴为 $\\sigma_1u_1$ 与 $\\sigma_2u_2$。$\\|A\\|_2 = \\sigma_1$ 是最大伸缩倍数。" } },
    { title: { en: "Determinant, rank and orientation", zh: "行列式、秩与定向" }, tex: "|\\det A| = \\sigma_1\\sigma_2,\\qquad \\operatorname{rank}A = \\#\\{i:\\sigma_i>0\\},\\qquad \\operatorname{sign}\\det A = \\det U\\cdot\\det V" },
    {
      title: { en: "Orthogonal ≠ rotation", zh: "正交 ≠ 旋转" },
      text: { en: "Orthogonal 2×2 matrices are rotations $\\begin{psmallmatrix}\\cos\\theta&-\\sin\\theta\\\\\\sin\\theta&\\cos\\theta\\end{psmallmatrix}$ (det +1) or reflections $\\begin{psmallmatrix}\\cos\\theta&\\sin\\theta\\\\\\sin\\theta&-\\cos\\theta\\end{psmallmatrix}$ (det −1). The SVD is not unique: flipping the signs of a pair $(u_i, v_i)$ gives another valid SVD.", zh: "2×2 正交矩阵要么是旋转（det +1），要么是反射（det −1）。SVD 不唯一：同时翻转一对 $(u_i, v_i)$ 的符号仍是合法的 SVD。" },
    },
    { title: { en: "Boundary cases", zh: "边界情况" }, text: { en: "If $\\sigma_1=\\sigma_2$ (e.g. a rotation or uniform scaling) every orthonormal pair is a valid choice of singular vectors. If $\\sigma_2=0$, $u_2$ is any unit vector orthogonal to $u_1$. If $A=0$, U and V are arbitrary.", zh: "若 $\\sigma_1=\\sigma_2$（如旋转或均匀缩放），任意一对标准正交向量都可作为奇异向量。若 $\\sigma_2=0$，$u_2$ 可取与 $u_1$ 正交的任意单位向量。若 A=0，U 与 V 任意。" } },
  ],
  code: [
    {
      title: { en: "SVD and reconstruction in NumPy", zh: "NumPy 中的 SVD 与重构" },
      python: `import numpy as np

A = np.array([[1.2, 0.8],
              [0.3, -0.9]])                  # shape (2, 2)

U, s, Vt = np.linalg.svd(A)                  # U: (2,2), s: (2,), Vt: (2,2)
Sigma = np.diag(s)

x = np.array([1.0, 0.0])
step1 = Vt @ x        # rotate (or reflect) into the singular basis
step2 = Sigma @ step1 # stretch along the axes
step3 = U @ step2     # rotate (or reflect) to the output directions
assert np.allclose(step3, A @ x)

print("singular values", s)
print("det A =", np.linalg.det(A), " = ±", s.prod())
print("rank  =", np.sum(s > 1e-12 * s[0]))
print("reconstruction error", np.linalg.norm(A - U @ Sigma @ Vt))`,
      mapping: [
        { math: "V^\\top x", code: "Vt @ x", geometry: { en: "turn the plane", zh: "旋转平面" } },
        { math: "\\Sigma(V^\\top x)", code: "Sigma @ step1", geometry: { en: "stretch axes by σ₁, σ₂", zh: "按 σ₁, σ₂ 伸缩" } },
        { math: "U\\Sigma V^\\top x", code: "U @ step2", geometry: { en: "turn or mirror to output", zh: "旋转或镜像到输出" } },
      ],
    },
  ],
  experiment: [
    { kind: "predict", prompt: { en: "Before choosing the 'Reflection' preset: what will the Σ stage look like, and in which stage will the flip happen?", zh: "选择“反射”预设之前：Σ 阶段会是什么样？翻转发生在哪个阶段？" }, answer: { en: "Σ = I (both singular values are 1), so the stretch stage does nothing. Since V is chosen as a rotation, the flip must occur in the U stage.", zh: "Σ = I（两个奇异值都为 1），伸缩阶段什么都不做。由于 V 取为旋转，翻转必然发生在 U 阶段。" } },
    { kind: "what-if", prompt: { en: "What happens if you drag the second column of A onto the line spanned by the first?", zh: "如果把 A 的第二列拖到第一列所在的直线上会怎样？" }, answer: { en: "The columns become dependent, σ₂ → 0, det A → 0, rank drops to 1, and the unit circle collapses onto a segment along u₁.", zh: "列向量线性相关，σ₂→0，det A→0，秩降为 1，单位圆被压成沿 u₁ 方向的线段。" } },
    { kind: "conditions", prompt: { en: "For which matrices are the singular vectors not uniquely defined? Find one with the sliders.", zh: "哪些矩阵的奇异向量不唯一？用滑块找出一个。" }, answer: { en: "Whenever σ₁ = σ₂ — any rotation, reflection or multiple of the identity. Then the image of the circle is a circle and every orthonormal pair works.", zh: "当 σ₁ = σ₂ 时——任何旋转、反射或单位矩阵的倍数。此时圆的像仍是圆，任意标准正交对都可以。" } },
    { kind: "falsify", prompt: { en: "Claim: 'a shear is just a rotation plus a scaling.' What would you look for in the SVD to test it?", zh: "论断：“剪切只是旋转加缩放。”你会在 SVD 中寻找什么来检验？" }, answer: { en: "A rotation plus uniform scaling has σ₁ = σ₂. A shear [[1, k],[0, 1]] has det 1 but σ₁ ≠ σ₂, and V ≠ U: the input and output axes differ. So it is rotation–stretch–rotation with two different rotations, not a single rotation and scaling.", zh: "旋转加均匀缩放满足 σ₁ = σ₂。剪切 [[1,k],[0,1]] 的行列式为 1 但 σ₁ ≠ σ₂，且 V ≠ U：输入与输出轴不同。因此它是“旋转-伸缩-另一个旋转”，而不是单一的旋转加缩放。" } },
  ],
};
