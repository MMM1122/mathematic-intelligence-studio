import type { LearningContent } from "@/components/learning/types";

export const regularizationContent: LearningContent = {
  intuition: {
    en: "The loss alone wants the parameters to go to the bottom of its bowl. A penalty pulls them back toward zero. A round penalty (L2) pulls gently in every direction; a pointed one (L1) has corners on the axes, and the solution likes to land exactly on a corner — where some coefficients are exactly zero.",
    zh: "仅有损失函数时，参数想去碗底；惩罚项把它们拉回零点。圆形惩罚（L2）在各个方向温和地拉；尖角惩罚（L1）在坐标轴上有角点，解往往恰好落在角点上——那里某些系数恰好为零。",
  },
  mechanism: [
    { en: "Ellipses are contours of the unpenalised loss $\\tfrac12\\|y - Xw\\|^2$; the cross marks the OLS solution.", zh: "椭圆是无惩罚损失 $\\tfrac12\\|y - Xw\\|^2$ 的等高线；十字是 OLS 解。" },
    { en: "For a given $\\lambda$, solve the penalised problem to get $w_\\lambda$. Then draw the norm ball whose radius equals $\\|w_\\lambda\\|$: the circle (ridge) or diamond (lasso) of that size.", zh: "对给定的 $\\lambda$ 求解惩罚问题得到 $w_\\lambda$，再画出半径等于 $\\|w_\\lambda\\|$ 的范数球：圆（ridge）或菱形（lasso）。" },
    { en: "At $w_\\lambda$ the loss contour just touches that ball: the solution is the lowest-loss point inside the ball. That is the constrained view of the same solution.", zh: "在 $w_\\lambda$ 处损失等高线恰好与该球相切：解是球内损失最低的点。这就是同一解的约束视角。" },
    { en: "Because the diamond has corners on the axes, the first contact often happens at a corner: one coordinate is exactly 0. The circle has no corners, so contact is generically off the axes.", zh: "菱形的角点在坐标轴上，首次接触往往发生在角点：某个坐标恰好为 0。圆没有角点，接触点一般不在坐标轴上。" },
    { en: "Increasing $\\lambda$ shrinks the ball; the trail shows the whole regularisation path from OLS (λ→0) to 0 (λ→∞).", zh: "增大 $\\lambda$ 会缩小球；轨迹展示从 OLS（λ→0）到 0（λ→∞）的整个正则化路径。" },
  ],
  math: [
    { title: { en: "Penalised formulations (used here; intercept not penalised)", zh: "惩罚形式（本工作室使用；截距不惩罚）" }, tex: "\\text{Ridge: } \\min_w \\tfrac12\\|y - Xw\\|^2 + \\tfrac\\lambda2\\|w\\|_2^2 \\qquad \\text{Lasso: } \\min_w \\tfrac12\\|y - Xw\\|^2 + \\lambda\\|w\\|_1" },
    { title: { en: "Constrained formulations", zh: "约束形式" }, tex: "\\min_w \\tfrac12\\|y - Xw\\|^2 \\ \\text{ s.t. } \\|w\\|_2 \\le t \\quad\\text{or}\\quad \\|w\\|_1\\le t" },
    {
      title: { en: "λ is not the radius t", zh: "λ 不是半径 t" },
      text: {
        en: "By convex duality, for every $\\lambda\\ge0$ the penalised solution $w_\\lambda$ also solves the constrained problem with $t = \\|w_\\lambda\\|$ (and λ is the Lagrange multiplier of the constraint). The map λ ↦ t is decreasing but data-dependent and nonlinear — the studio computes t from the solution instead of reusing the number λ. Large λ means a small ball.",
        zh: "由凸对偶，对每个 $\\lambda\\ge0$，惩罚解 $w_\\lambda$ 也是约束问题在 $t = \\|w_\\lambda\\|$ 时的解（λ 是约束的拉格朗日乘子）。λ ↦ t 单调递减但依赖数据且非线性——本工作室从解中计算 t，而不是复用 λ 的数值。λ 越大，球越小。",
      },
    },
    { title: { en: "Ridge closed form and its stable solve", zh: "Ridge 闭式解与稳定求解" }, tex: "(X^\\top X + \\lambda I)w = X^\\top y \\iff \\min_w \\left\\| \\begin{bmatrix}X\\\\ \\sqrt\\lambda I\\end{bmatrix} w - \\begin{bmatrix} y\\\\ 0\\end{bmatrix}\\right\\|^2", text: { en: "We solve the augmented least-squares system with Householder QR rather than inverting $X^\\top X + \\lambda I$. For λ > 0 the solution is unique even if $X$ is rank deficient.", zh: "我们用 Householder QR 求解增广最小二乘系统，而不是对 $X^\\top X + \\lambda I$ 求逆。λ > 0 时即使 X 秩亏，解也唯一。" } },
    {
      title: { en: "Lasso: coordinate descent with soft-thresholding", zh: "Lasso：带软阈值的坐标下降" },
      tex: "w_j \\leftarrow \\frac{S(\\rho_j, \\lambda)}{\\|x_j\\|^2},\\quad \\rho_j = x_j^\\top\\big(y - Xw + x_jw_j\\big),\\quad S(z,\\lambda) = \\operatorname{sign}(z)\\max(|z|-\\lambda, 0)",
      text: { en: "The soft-threshold returns exactly 0 whenever $|\\rho_j| \\le \\lambda$ — that is where exact sparsity comes from. Optimality (KKT): $x_j^\\top r = \\lambda\\operatorname{sign}(w_j)$ if $w_j\\ne0$, $|x_j^\\top r|\\le\\lambda$ if $w_j=0$. All coefficients are zero once $\\lambda \\ge \\|X^\\top y\\|_\\infty$ (centred data).", zh: "当 $|\\rho_j| \\le \\lambda$ 时软阈值恰好返回 0——这就是精确稀疏性的来源。最优性（KKT）条件如上；当 $\\lambda \\ge \\|X^\\top y\\|_\\infty$（中心化数据）时所有系数为零。" },
    },
    { title: { en: "Why ridge rarely gives exact zeros", zh: "为什么 ridge 很少给出精确零" }, tex: "\\frac{\\partial}{\\partial w_j}\\tfrac\\lambda2 w_j^2 = \\lambda w_j \\to 0 \\text{ as } w_j\\to0", text: { en: "The L2 penalty's pull vanishes near zero, so a coefficient only becomes exactly zero in special cases ($x_j^\\top r = 0$). The L1 pull has constant magnitude λ all the way to zero.", zh: "L2 惩罚在零附近的拉力趋于零，因此系数只有在特殊情况下才恰好为零。L1 的拉力大小恒为 λ，一直到零点。" } },
  ],
  code: [
    {
      title: { en: "Ridge and lasso in NumPy", zh: "NumPy 实现 Ridge 与 Lasso" },
      python: `import numpy as np

def ridge(X, y, lam):
    Xc, yc = X - X.mean(0), y - y.mean()          # do not penalise the intercept
    p = X.shape[1]
    A = np.vstack([Xc, np.sqrt(lam) * np.eye(p)]) # augmented system, (n+p, p)
    b = np.concatenate([yc, np.zeros(p)])
    w, *_ = np.linalg.lstsq(A, b, rcond=None)     # no explicit inverse
    return w

def soft(z, t):
    return np.sign(z) * np.maximum(np.abs(z) - t, 0.0)

def lasso(X, y, lam, iters=1000):
    Xc, yc = X - X.mean(0), y - y.mean()
    w = np.zeros(X.shape[1])
    r = yc.copy()
    col_sq = (Xc ** 2).sum(0)
    for _ in range(iters):
        for j in range(len(w)):
            rho = Xc[:, j] @ (r + Xc[:, j] * w[j])
            new = soft(rho, lam) / col_sq[j]
            r -= Xc[:, j] * (new - w[j])
            w[j] = new
    return w

# constrained radius that corresponds to lam:
# t_ridge = np.linalg.norm(ridge(X, y, lam)); t_lasso = np.abs(lasso(X, y, lam)).sum()`,
      mapping: [
        { math: "\\begin{bmatrix}X\\\\\\sqrt\\lambda I\\end{bmatrix}", code: "np.vstack([Xc, sqrt(lam)*I])", geometry: { en: "pull toward the origin", zh: "拉向原点" } },
        { math: "S(\\rho_j,\\lambda)", code: "soft(rho, lam)", geometry: { en: "snap to the diamond's corner", zh: "吸附到菱形角点" } },
      ],
    },
  ],
  experiment: [
    { kind: "predict", prompt: { en: "Before increasing λ: which lasso coefficient will hit zero first in the coefficient path?", zh: "增大 λ 之前：在系数路径中，哪个 lasso 系数会最先变为零？" }, answer: { en: "Typically one with weak correlation with the residual — often a feature whose true coefficient is 0 or that is redundant with a correlated feature. Its |xⱼᵀr| falls below λ first.", zh: "通常是与残差相关性较弱的特征——常是真实系数为 0 或与另一相关特征冗余的特征。它的 |xⱼᵀr| 最先低于 λ。" } },
    { kind: "what-if", prompt: { en: "What happens if you raise the feature correlation to 0.95?", zh: "如果把特征相关性提高到 0.95 会怎样？" }, answer: { en: "The loss ellipses become long and thin along w₁ = −w₂. Ridge spreads weight across both correlated features; lasso tends to pick one of them and zero the other — and which one can flip with the seed.", zh: "损失椭圆沿 w₁ = −w₂ 方向变得细长。Ridge 把权重分给两个相关特征；lasso 倾向于选其一、把另一个置零——选哪个可能随种子改变。" } },
    { kind: "conditions", prompt: { en: "Under which conditions does regularisation reduce test error compared with OLS?", zh: "在什么条件下正则化能比 OLS 降低测试误差？" }, answer: { en: "When OLS has high variance: few training points relative to features, noisy targets, correlated features. With lots of clean data, the bias introduced by the penalty can make test error worse. Check the error-vs-λ curve.", zh: "当 OLS 方差大时：训练点相对特征数少、目标噪声大、特征相关。数据多且干净时，惩罚引入的偏差可能让测试误差更差。查看误差-λ 曲线。" } },
    { kind: "falsify", prompt: { en: "Claim: 'L2 regularisation never produces exactly zero coefficients.' What would contradict it?", zh: "论断：“L2 正则化从不产生精确为零的系数。”什么会推翻它？" }, answer: { en: "A feature orthogonal to y (xⱼᵀy = 0 after centring) and to the other features gets wⱼ = 0 for every λ, including ridge. The accurate statement is that ridge zeros are non-generic, not impossible.", zh: "若某特征与 y（中心化后 xⱼᵀy = 0）及其他特征都正交，则对任意 λ（包括 ridge）wⱼ = 0。准确说法是：ridge 的零是非一般情形，而不是不可能。" } },
  ],
};
