import type { LearningContent } from "@/components/learning/types";

export const pcaContent: LearningContent = {
  intuition: {
    en: "A cloud of points is longer in some directions than others. PCA finds the direction along which the cloud is most spread out, then the next one perpendicular to it. Keep only the first few directions and you keep most of the shape with fewer numbers.",
    zh: "点云在某些方向上比其他方向更“长”。PCA 找出点云最分散的方向，再找出与之垂直的下一个方向。只保留前几个方向，就能用更少的数字保留大部分形状。",
  },
  mechanism: [
    { en: "Compute the mean $\\mu = \\frac1n\\sum_i x_i$ (gold cross).", zh: "计算均值 $\\mu = \\frac1n\\sum_i x_i$（金色十字）。" },
    { en: "Center the data: $\\tilde x_i = x_i - \\mu$. The cloud slides so its mean sits at the origin.", zh: "中心化：$\\tilde x_i = x_i - \\mu$，点云平移使均值位于原点。" },
    { en: "Compute the covariance $\\Sigma = \\frac{1}{n-1}\\tilde X^\\top\\tilde X$; its 2-standard-deviation ellipse is drawn.", zh: "计算协方差 $\\Sigma = \\frac{1}{n-1}\\tilde X^\\top\\tilde X$，并画出 2 倍标准差椭圆。" },
    { en: "Eigen-decompose $\\Sigma = Q\\Lambda Q^\\top$. The eigenvectors are the principal directions, the eigenvalues the variance along them (arrows of length $\\sqrt{\\lambda_k}$).", zh: "对 $\\Sigma$ 做特征分解 $\\Sigma = Q\\Lambda Q^\\top$：特征向量是主方向，特征值是沿该方向的方差（箭头长度 $\\sqrt{\\lambda_k}$）。" },
    { en: "Project each centered point onto $u_1$: score $z_i = u_1^\\top\\tilde x_i$. The points slide along the dashed perpendiculars.", zh: "把每个中心化后的点投影到 $u_1$：得分 $z_i = u_1^\\top\\tilde x_i$。点沿虚线垂线滑动。" },
    { en: "Reconstruct $\\hat x_i = \\mu + z_i u_1$. The residuals $x_i - \\hat x_i$ are exactly the information that was discarded.", zh: "重构 $\\hat x_i = \\mu + z_i u_1$。残差 $x_i - \\hat x_i$ 正是被丢弃的信息。" },
  ],
  math: [
    { title: { en: "Data and dimensions", zh: "数据与维度" }, tex: "X\\in\\mathbb{R}^{n\\times d},\\ \\mu\\in\\mathbb{R}^d,\\ \\tilde X = X - \\mathbf 1\\mu^\\top,\\ \\Sigma = \\tfrac{1}{n-1}\\tilde X^\\top \\tilde X \\in\\mathbb{R}^{d\\times d},\\ W\\in\\mathbb{R}^{d\\times k},\\ Z=\\tilde X W\\in\\mathbb{R}^{n\\times k}" },
    {
      title: { en: "PCA maximises projected variance", zh: "PCA 最大化投影方差" },
      tex: "\\operatorname{Var}(\\tilde X u) = \\tfrac{1}{n-1}\\|\\tilde X u\\|^2 = u^\\top\\Sigma u,\\qquad \\max_{\\|u\\|=1} u^\\top\\Sigma u = \\lambda_1 \\text{ at } u=q_1",
      text: { en: "Write $u = \\sum_k c_k q_k$ with $\\sum c_k^2 = 1$. Then $u^\\top\\Sigma u = \\sum_k \\lambda_k c_k^2 \\le \\lambda_1$, with equality when all weight is on $q_1$. (Lagrangian view: $\\nabla_u[u^\\top\\Sigma u - \\lambda(u^\\top u - 1)] = 0 \\Rightarrow \\Sigma u = \\lambda u$.)", zh: "令 $u = \\sum_k c_k q_k$，$\\sum c_k^2 = 1$，则 $u^\\top\\Sigma u = \\sum_k \\lambda_k c_k^2 \\le \\lambda_1$，当全部权重在 $q_1$ 上时取等号。（拉格朗日视角：$\\Sigma u = \\lambda u$。）" },
    },
    {
      title: { en: "…and minimises squared reconstruction error", zh: "……并最小化平方重构误差" },
      tex: "\\sum_i\\|\\tilde x_i - (u^\\top\\tilde x_i)u\\|^2 = \\sum_i\\|\\tilde x_i\\|^2 - \\sum_i (u^\\top\\tilde x_i)^2",
      text: { en: "By Pythagoras (the residual is orthogonal to $u$), total = captured + residual. The total is fixed by the data, so maximising captured variance is the same as minimising the residual. This equivalence holds for linear projections onto subspaces through the mean, measured in squared Euclidean distance.", zh: "由勾股定理（残差与 $u$ 正交），总量 = 保留 + 残差。总量由数据固定，因此最大化保留方差等价于最小化残差。这一等价性适用于经过均值的线性子空间投影、以欧氏平方距离度量的情形。" },
    },
    { title: { en: "Explained variance ratio", zh: "方差解释比例" }, tex: "\\mathrm{EVR}_k = \\frac{\\lambda_k}{\\sum_j \\lambda_j},\\qquad \\sum_j\\lambda_j = \\operatorname{tr}\\Sigma" },
    { title: { en: "Equivalent SVD route", zh: "等价的 SVD 路线" }, tex: "\\tilde X = U S V^\\top \\Rightarrow \\Sigma = V\\frac{S^2}{n-1}V^\\top,\\quad \\lambda_k = \\frac{s_k^2}{n-1}", text: { en: "Assumptions: PCA is sensitive to feature scale (standardise if units differ), captures only linear structure, and principal directions are only defined up to sign — and are not unique when eigenvalues tie.", zh: "假设：PCA 对特征尺度敏感（单位不同时需标准化），只能捕捉线性结构；主方向只在符号意义下确定，特征值相等时不唯一。" } },
  ],
  code: [
    {
      title: { en: "PCA from scratch", zh: "从零实现 PCA" },
      python: `import numpy as np

X = np.random.default_rng(0).normal(size=(100, 2)) @ np.array([[2.0, 0.0], [1.2, 0.5]])
n, d = X.shape

mu = X.mean(axis=0)                  # (d,)
Xc = X - mu                          # (n, d) centred
S = Xc.T @ Xc / (n - 1)              # (d, d) covariance
lam, Q = np.linalg.eigh(S)           # ascending order
order = np.argsort(lam)[::-1]
lam, Q = lam[order], Q[:, order]

k = 1
W = Q[:, :k]                         # (d, k) principal directions
Z = Xc @ W                           # (n, k) scores
X_hat = mu + Z @ W.T                 # (n, d) reconstruction

print("explained variance ratio", lam / lam.sum())
print("residual variance", ((X - X_hat) ** 2).sum() / (n - 1), "=", lam[k:].sum())`,
      mapping: [
        { math: "\\tilde X = X - \\mathbf 1\\mu^\\top", code: "X - mu", geometry: { en: "slide the cloud to the origin", zh: "把点云平移到原点" } },
        { math: "\\Sigma = \\tilde X^\\top\\tilde X/(n-1)", code: "Xc.T @ Xc / (n-1)", geometry: { en: "the covariance ellipse", zh: "协方差椭圆" } },
        { math: "Z = \\tilde X W", code: "Xc @ W", geometry: { en: "drop perpendiculars onto u₁", zh: "向 u₁ 作垂线投影" } },
        { math: "\\hat X = \\mu + ZW^\\top", code: "mu + Z @ W.T", geometry: { en: "points on the principal line", zh: "主轴上的点" } },
      ],
    },
  ],
  experiment: [
    { kind: "predict", prompt: { en: "Rotate the candidate direction θ. Predict: at which angle is the captured variance smallest, and how does it relate to λ₂?", zh: "旋转候选方向 θ。预测：在哪个角度保留方差最小？它与 λ₂ 有何关系？" }, answer: { en: "At the direction perpendicular to u₁, i.e. u₂, where captured variance equals λ₂ — the minimum of uᵀΣu over unit vectors.", zh: "在与 u₁ 垂直的方向（即 u₂），保留方差等于 λ₂——即 uᵀΣu 在单位向量上的最小值。" } },
    { kind: "what-if", prompt: { en: "What happens if you drag one point far away from the cloud?", zh: "如果把一个点拖到远离点云的位置会怎样？" }, answer: { en: "Variance is a squared quantity, so a single outlier can rotate u₁ towards itself. PCA is not robust to outliers.", zh: "方差是平方量，单个离群点就能把 u₁ 拉向它。PCA 对离群点不稳健。" } },
    { kind: "failure", prompt: { en: "Generate an isotropic cloud (correlation 0, equal spreads). Why do the principal directions jump around as you nudge points?", zh: "生成各向同性点云（相关为 0、方差相等）。为什么轻推点时主方向会剧烈跳动？" }, answer: { en: "λ₁ ≈ λ₂: the eigenvectors are nearly non-unique, so tiny perturbations change them a lot. EVR ≈ 50% tells you no direction is special.", zh: "λ₁ ≈ λ₂，特征向量几乎不唯一，微小扰动会使其大幅变化。EVR ≈ 50% 说明没有特殊方向。" } },
    { kind: "falsify", prompt: { en: "Claim: 'the first principal component is the best line for predicting y from x.' What would contradict it?", zh: "论断：“第一主成分是用 x 预测 y 的最佳直线。”什么会推翻它？" }, answer: { en: "Compare with least-squares regression in the Regression Studio: regression minimises vertical distances, PCA minimises perpendicular distances, so their lines differ whenever the data are not perfectly correlated.", zh: "与回归工作室中的最小二乘回归比较：回归最小化竖直距离，PCA 最小化垂直距离，只要数据不完全相关，两条直线就不同。" } },
  ],
};
