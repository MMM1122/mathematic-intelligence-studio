import { bi } from "@/data/cpsc340/curriculum";
import type { LearningContent } from "@/components/learning/types";

export const factorLessons = {
  "gram-schmidt": {
    intuition: bi(
      "Can we straighten two axes without losing any direction they span? Keep the first direction and remove its shadow from the second.",
      "能否把两条斜轴变成直角，同时保留它们张成的空间？保留第一条方向，从第二列减去它沿第一条方向的投影。",
    ),
    mechanism: [
      bi("Start with the columns a₁ and a₂ of a real 2 × 2 matrix.", "从实矩阵 A 的两列 a₁、a₂ 出发。"),
      bi("Divide the first column by its length to get a unit direction.", "第一列除以自身长度，得到单位方向。"),
      bi("Subtract the part of a₂ along q₁. The remainder u is perpendicular to q₁.", "从 a₂ 减去沿 q₁ 的部分，余量 u 与 q₁ 垂直。"),
      bi("Normalize the remainder. A zero remainder gives no second direction.", "将余量单位化。零余量无法给出第二个方向。"),
    ],
    math: [
      {
        title: bi("Fix the first direction", "固定第一条方向"),
        tex: "q_1=a_1/\\|a_1\\|_2",
        text: bi(
          "Scaling by a nonzero number preserves the line. A zero vector has no direction.",
          "非零缩放保留直线。零向量没有方向。",
        ),
      },
      {
        title: bi("Solve for the shadow", "求投影系数"),
        tex: "q_1^T(a_2-tq_1)=0\\Rightarrow t=q_1^Ta_2",
        text: bi(
          "Use q₁ᵀq₁=1. With a non-unit axis the denominator would be its squared length.",
          "这里用了 q₁ᵀq₁=1。若方向未单位化，分母还需除以长度的平方。",
        ),
      },
      {
        title: bi("Preserve the span", "保持张成空间"),
        tex: "u=a_2-tq_1,\\quad q_2=u/\\|u\\|_2",
        text: bi(
          "If u is nonzero, the equation reverses to a₂=tq₁+‖u‖q₂. Thus both pairs span the same plane.",
          "若 u 非零，可反解得 a₂=tq₁+‖u‖q₂。两组向量因此张成同一平面。",
        ),
      },
    ],
    code: [
      {
        title: bi("One orthogonalization step", "一次正交化"),
        python:
          "a, b = A.T\ntol = 1e-10 * max(np.linalg.norm(a), np.linalg.norm(b))\nif np.linalg.norm(a) <= tol: raise ValueError('a₁ ≈ 0')\nq1 = a / np.linalg.norm(a)\nu = b - (q1 @ b) * q1\nif np.linalg.norm(u) <= tol: raise ValueError('u ≈ 0')\nq2 = u / np.linalg.norm(u)",
      },
    ],
    experiment: [
      {
        kind: "predict",
        prompt: bi("Add twice a₁ to a₂. What changes in the residual?", "把 a₁ 的两倍加到 a₂ 上，余量会变吗？"),
        answer: bi(
          "The extra term lies entirely along q₁ and cancels during subtraction. The residual is unchanged in exact arithmetic.",
          "新加的部分完全沿 q₁，在减投影时被抵消。精确运算下余量不变。",
        ),
      },
    ],
  },
  qr: {
    intuition: bi(
      "How can a skew map be built from a triangular map and a rigid motion? Track the same input through R and then Q.",
      "如何把一个斜切伸缩的变换拆成三角变换和正交变换？跟踪同一向量先经过 R 再经过 Q。",
    ),
    mechanism: [
      bi("Read A by columns. Predict where the input x will land.", "按列读 A，先预测输入 x 的落点。"),
      bi(
        "Choose orthonormal axes. Align the first with a₁ when it is nonzero.",
        "选择标准正交轴。第一列非零时，让第一根轴沿 a₁ 所在直线。",
      ),
      bi("R stores the two column coordinates. Apply R to x first.", "R 记录两列的新坐标。先把 R 作用于 x。"),
      bi("Map back with Q. Compare QRx with the direct image Ax.", "再用 Q 映回原空间。比较 QRx 和直接变换 Ax。"),
    ],
    math: [
      {
        title: bi("Coordinates", "坐标"),
        tex: "r_{ij}=q_i^Ta_j,\\qquad R=Q^TA",
        text: bi(
          "The two columns of Q are unit and perpendicular, so dot products recover coordinates.",
          "Q 的两列为正交单位向量，点积直接给出坐标。",
        ),
      },
      {
        title: bi("Why triangular?", "为何是上三角？"),
        tex: "R=\\begin{bmatrix}r_{11}&r_{12}\\\\0&r_{22}\\end{bmatrix}",
        text: bi(
          "The first column lies along q₁, hence q₂ᵀa₁=0. A zero first column also gives zero.",
          "第一列沿 q₁，所以 q₂ᵀa₁=0。若第一列为零，内积也为零。",
        ),
      },
      {
        title: bi("Compose and check", "合成并检验"),
        tex: "Q^TQ=QQ^T=I_2,\\quad QRx=Ax",
        text: bi(
          "Here Q is square. A zero diagonal of R prevents a unique triangular solve. Householder reflections can still produce a QR factorization.",
          "此处 Q 为方阵。R 对角元为零时无法唯一回代求解，但仍可用 Householder 反射构造 QR 分解。",
        ),
      },
    ],
    code: [
      {
        title: bi("Verify the product. Column signs may differ.", "检验乘积，列向量可能相差一个符号。"),
        python: "Q, R = np.linalg.qr(A)\ny = Q @ (R @ x)\nassert np.allclose(Q.T @ Q, np.eye(2))\nassert np.allclose(y, A @ x)",
      },
    ],
    experiment: [
      {
        kind: "failure",
        prompt: bi(
          "Make the columns parallel. Does the product still work? Can you solve for a unique x?",
          "让两列平行。乘积还成立吗？能唯一解出 x 吗？",
        ),
        answer: bi(
          "QR still reconstructs A. Rank loss leaves a null direction, so a consistent system has infinitely many solutions.",
          "QR 仍可重构 A。降秩产生零空间方向，因此方程若有解就有无穷多解。",
        ),
      },
    ],
  },
  diagonalization: {
    intuition: bi(
      "Can a change of coordinates turn this map into two independent scalings? Look for a pair of independent real eigenvectors.",
      "换一个坐标系，能否把这个变换化为两次独立缩放？关键是找到两个线性无关的实特征向量。",
    ),
    mechanism: [
      bi("Find invariant lines by solving Av=λv for nonzero v.", "解 Av=λv，寻找由非零向量 v 确定的不变直线。"),
      bi("Write x in the eigenbasis. Its coordinates are S⁻¹x.", "把 x 写在特征基下，坐标为 S⁻¹x。"),
      bi("Scale each coordinate by its eigenvalue.", "用各自的特征值缩放两个坐标。"),
      bi("Return to the original axes by adding the scaled directions.", "相加缩放后的两个方向，回到原坐标系。"),
    ],
    math: [
      {
        title: bi("Find candidate scales", "求候选伸缩量"),
        tex: "\\det(A-\\lambda I)=\\lambda^2-\\operatorname{tr}(A)\\lambda+\\det A=0",
        text: bi(
          "A nonzero solution of (A−λI)v=0 requires a singular matrix. A negative discriminant rules out a real eigenbasis.",
          "(A−λI)v=0 有非零解要求矩阵奇异。判别式为负时不存在实特征基。",
        ),
      },
      {
        title: bi("Stack the directions", "将方向并成列"),
        tex: "S=[v_1\\ v_2],\\quad AS=S\\Lambda",
        text: bi(
          "Apply the two eigenvector equations column by column. A repeated eigenvalue still needs two independent vectors.",
          "逐列应用特征方程。即使特征值重复，也需要两个线性无关的特征向量。",
        ),
      },
      {
        title: bi("Change coordinates", "变换坐标"),
        tex: "\\det S\\ne0\\ \\Longrightarrow\\ A=S\\Lambda S^{-1}",
        text: bi(
          "Multiply on the right by the inverse. Normalizing the columns alone does not make the transpose the inverse.",
          "右乘逆矩阵。仅把各列单位化，不能保证转置等于逆。",
        ),
      },
    ],
    code: [
      {
        title: bi("Real eigenbasis in two dimensions", "二维实特征基"),
        python:
          "w, S = np.linalg.eig(A)\nif np.iscomplexobj(w) or np.linalg.matrix_rank(S, tol=1e-9) < 2:\n    raise ValueError('No stable real eigenbasis / 无稳定实特征基')\nc = np.linalg.solve(S, x)\ny = S @ (w*c)",
      },
    ],
    experiment: [
      {
        kind: "conditions",
        prompt: bi(
          "Compare a shear with the identity. Each has eigenvalue 1 twice. What differs?",
          "比较剪切矩阵与单位矩阵。两者的特征值都是两个 1，差别在哪？",
        ),
        answer: bi(
          "A nontrivial shear has one eigenline. For the identity every nonzero vector is an eigenvector. Only the latter admits a basis of eigenvectors.",
          "非平凡剪切只有一条特征直线。单位矩阵的每个非零向量都是特征向量，因此能组成特征基。",
        ),
      },
    ],
  },
  "spectral-decomposition": {
    intuition: bi(
      "What does symmetry buy us? Split x into perpendicular shadows and watch each one scale independently.",
      "对称性带来什么？把 x 拆成垂直的两个投影，观察它们如何独立伸缩。",
    ),
    mechanism: [
      bi(
        "Use a real symmetric matrix. Editing either off-diagonal entry updates both.",
        "使用实对称矩阵。修改任一非对角元时，另一项同步更新。",
      ),
      bi("Take dot products with orthonormal eigenvectors.", "与标准正交的特征向量做点积。"),
      bi("Multiply each projection by λᵢ. Negative values reverse its direction.", "各投影乘以 λᵢ。负值会翻转方向。"),
      bi("Sum both contributions to recover Ax.", "将两项相加，恢复 Ax。"),
    ],
    math: [
      {
        title: bi("Orthogonality from symmetry", "由对称性推出正交"),
        tex: "\\lambda_i q_i^Tq_j=(Aq_i)^Tq_j=q_i^TAq_j=\\lambda_j q_i^Tq_j",
        text: bi(
          "For distinct eigenvalues the inner product must vanish. In a repeated eigenspace choose an orthonormal basis.",
          "特征值不同时内积必须为零。重特征值对应的子空间内可选一组标准正交基。",
        ),
      },
      {
        title: bi("Transpose undoes the basis change", "用转置撤销基变换"),
        tex: "Q^TQ=I_2,\\quad A=Q\\Lambda Q^T",
        text: bi(
          "The spectral theorem guarantees an orthonormal eigenbasis for every real symmetric matrix, including singular ones.",
          "谱定理保证任何实对称矩阵都有标准正交特征基，奇异矩阵也适用。",
        ),
      },
      {
        title: bi("Add two rank-one terms", "叠加两个秩一投影的加权项"),
        tex: "Ax=\\sum_{i=1}^2\\lambda_i q_i(q_i^Tx)",
        text: bi(
          "Each qᵢqᵢᵀ is an orthogonal projector. A zero eigenvalue deletes its contribution.",
          "每项 qᵢqᵢᵀ 都是正交投影矩阵。零特征值会消去相应贡献。",
        ),
      },
    ],
    code: [
      {
        title: bi("Symmetric eigensolver, decreasing eigenvalues", "对称特征分解，特征值按降序排列"),
        python:
          "assert np.allclose(A, A.T)\nw, Q = np.linalg.eigh(A)\nw, Q = w[::-1], Q[:, ::-1]\nterms = Q * (w * (Q.T @ x))\ny = terms.sum(axis=1)",
      },
    ],
    experiment: [
      {
        kind: "predict",
        prompt: bi(
          "Set one eigenvalue to zero. What happens to the image of the whole plane?",
          "将一个特征值设为零。整个平面的像会怎样？",
        ),
        answer: bi(
          "If the other eigenvalue is nonzero the image is its eigenline. If both vanish only the origin remains.",
          "若另一特征值非零，像是它对应的特征直线。若两个都为零，像只剩原点。",
        ),
      },
    ],
  },
} satisfies Record<string, LearningContent>;
export type FactorMode = keyof typeof factorLessons;
