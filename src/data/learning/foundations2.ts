import type { LearningContent } from "@/components/learning/types";

export const basisContent: LearningContent = {
  intuition: {
    en: "A vector is an arrow; its coordinates are just instructions for building it out of chosen building blocks. Change the blocks (the basis) and the instructions change, but the arrow stays where it is. If the two blocks point along the same line, some arrows cannot be built at all.",
    zh: "向量是一支箭头；它的坐标只是用所选“积木”（基）搭出它的说明书。换一组积木，说明书就变了，但箭头本身不动。如果两块积木共线，有些箭头根本搭不出来。",
  },
  mechanism: [
    { en: "Coordinates $c$ of $v$ in the basis $(b_1, b_2)$ solve $c_1 b_1 + c_2 b_2 = v$, i.e. $Bc = v$ with $B = [b_1\\; b_2]$.", zh: "$v$ 在基 $(b_1, b_2)$ 下的坐标 $c$ 满足 $c_1 b_1 + c_2 b_2 = v$，即 $Bc = v$，其中 $B = [b_1\\; b_2]$。" },
    { en: "The skewed grid drawn on the canvas is the set of points with integer coordinates in the new basis.", zh: "画布上倾斜的网格是新基下坐标为整数的点。" },
    { en: "$b_1, b_2$ are linearly independent exactly when $\\det B \\ne 0$. Then they span the whole plane and every $v$ has unique coordinates.", zh: "当且仅当 $\\det B \\ne 0$ 时 $b_1, b_2$ 线性无关，此时它们张成整个平面，每个 $v$ 的坐标唯一。" },
  ],
  math: [
    { title: { en: "Change of basis", zh: "基变换" }, tex: "v = Bc \\iff c = B^{-1}v,\\qquad B = \\begin{bmatrix} b_1 & b_2 \\end{bmatrix} \\in \\mathbb{R}^{2\\times 2}" },
    { title: { en: "Linear independence", zh: "线性无关" }, tex: "c_1 b_1 + c_2 b_2 = 0 \\Rightarrow c_1 = c_2 = 0 \\iff \\det B \\neq 0", text: { en: "When det B = 0 the span collapses to a line (or a point), and only vectors on that line have coordinates, which are then not unique.", zh: "当 det B = 0 时张成空间坍缩成一条直线（或一点），只有该直线上的向量有坐标，而且不唯一。" } },
    { title: { en: "Matrix of a map in a new basis", zh: "新基下的映射矩阵" }, tex: "A' = B^{-1} A B" },
  ],
  code: [{ title: { en: "Coordinates in NumPy", zh: "NumPy 求坐标" }, python: `B = np.column_stack([b1, b2])   # 2×2
c = np.linalg.solve(B, v)       # coordinates of v in (b1, b2)
assert np.allclose(B @ c, v)
independent = abs(np.linalg.det(B)) > 1e-12` }],
  experiment: [
    { kind: "predict", prompt: { en: "Drag b₂ onto the line through b₁. What happens to the coordinates of v?", zh: "把 b₂ 拖到 b₁ 所在的直线上，v 的坐标会怎样？" }, answer: { en: "They blow up as det B → 0 and then stop existing: v is no longer in the span unless it lies on that line.", zh: "随着 det B → 0 坐标变得极大，然后不再存在：除非 v 在那条直线上，否则它不在张成空间内。" } },
    { kind: "what-if", prompt: { en: "Choose b₁ = (1, 0), b₂ = (0, 1). What are the coordinates?", zh: "选 b₁ = (1, 0)，b₂ = (0, 1)，坐标是什么？" }, answer: { en: "Exactly the entries of v: the standard basis is the one where coordinates and components coincide.", zh: "恰好是 v 的分量：标准基就是坐标与分量一致的基。" } },
  ],
};

export const eigenContent: LearningContent = {
  intuition: {
    en: "Apply a matrix to every vector in the plane. Most arrows turn. A few special directions do not: they only stretch, shrink or flip. Those are the eigenvectors, and how much they stretch is the eigenvalue. The determinant says how much area is scaled; zero means the plane is squashed onto a line.",
    zh: "把矩阵作用到平面上每一个向量。大多数箭头会转向，少数特殊方向不会：它们只被拉伸、压缩或翻转。这些就是特征向量，拉伸倍数就是特征值。行列式表示面积缩放倍数；为零表示平面被压扁到一条线上。",
  },
  mechanism: [
    { en: "The animation interpolates from $I$ to $A$ (or through $A_2$ then $A_1$ for a product). Arrows on the eigen-directions stay on their line throughout.", zh: "动画从 $I$ 插值到 $A$（乘积时先 $A_2$ 后 $A_1$）。特征方向上的箭头始终保持在自己的直线上。" },
    { en: "The unit square becomes a parallelogram with signed area $\\det A$. A negative sign means orientation flipped (the yellow corner goes the other way round).", zh: "单位正方形变成有向面积为 $\\det A$ 的平行四边形。负号表示方向翻转。" },
    { en: "Rank is the dimension of the image: 2 (the plane), 1 (a line) or 0 (a point). The 2-norm is the largest stretch of any unit vector.", zh: "秩是像空间的维数：2（平面）、1（直线）或 0（一点）。2-范数是单位向量被拉伸的最大倍数。" },
  ],
  math: [
    { title: { en: "Characteristic polynomial", zh: "特征多项式" }, tex: "\\det(A - \\lambda I) = \\lambda^2 - \\operatorname{tr}(A)\\lambda + \\det A = 0", text: { en: "A negative discriminant gives a complex pair: the map rotates, so no real direction is preserved.", zh: "判别式为负时得到一对复根：映射包含旋转，没有实方向被保持。" } },
    { title: { en: "Products compose right to left", zh: "乘积从右向左复合" }, tex: "(A_1A_2)x = A_1(A_2x),\\qquad \\det(A_1A_2) = \\det A_1 \\det A_2,\\qquad A_1A_2 \\ne A_2A_1 \\text{ in general}" },
    { title: { en: "Norms", zh: "范数" }, tex: "\\|A\\|_2 = \\sigma_{\\max}(A) \\ge \\max_i |\\lambda_i|,\\qquad \\|A\\|_F = \\sqrt{\\textstyle\\sum_{ij} a_{ij}^2} \\ge \\|A\\|_2" },
  ],
  code: [{ title: { en: "Eigen-decomposition in NumPy", zh: "NumPy 特征分解" }, python: `lam, V = np.linalg.eig(A)        # columns of V are eigenvectors
assert np.allclose(A @ V, V * lam)
np.linalg.det(A), np.linalg.matrix_rank(A)
np.linalg.norm(A, 2), np.linalg.norm(A, 'fro')` }],
  experiment: [
    { kind: "predict", prompt: { en: "Load the shear preset. How many independent eigenvectors does it have?", zh: "载入剪切预设，它有几个线性无关的特征向量？" }, answer: { en: "One. λ = 1 is repeated but only the x-axis is preserved, so the matrix is defective and cannot be diagonalised.", zh: "一个。λ = 1 是重根，但只有 x 轴被保持，所以矩阵是亏损的，不能对角化。" } },
    { kind: "conditions", prompt: { en: "Compare A₁A₂ and A₂A₁. What is always equal, and what usually is not?", zh: "比较 A₁A₂ 与 A₂A₁，什么总是相等，什么通常不相等？" }, answer: { en: "Their determinants (and traces and eigenvalues) agree, but the matrices and the pictures generally differ.", zh: "它们的行列式（以及迹与特征值）相同，但矩阵本身和图像通常不同。" } },
  ],
};

export const multivarContent: LearningContent = {
  intuition: {
    en: "On a hilly landscape, the gradient arrow points straight uphill and its length is the steepness. The Hessian describes how the ground bends: a bowl, a dome or a saddle. Walking along a path, the rate at which your height changes is the uphill arrow dotted with your velocity.",
    zh: "在起伏的地形上，梯度箭头指向正上坡方向，长度就是陡峭程度。黑塞矩阵描述地面如何弯曲：碗、穹顶或马鞍。沿一条路径行走时，高度的变化率就是上坡箭头与你速度的点积。",
  },
  mechanism: [
    { en: "Partial derivatives freeze all variables but one: $\\partial f/\\partial x$ is the slope of the slice through the point parallel to the x-axis.", zh: "偏导数冻结除一个以外的所有变量：$\\partial f/\\partial x$ 是过该点、平行于 x 轴切片的斜率。" },
    { en: "The gradient is perpendicular to the contour through the point. The analytic value is checked against central finite differences in the readout.", zh: "梯度垂直于过该点的等高线。读数中用中心差分检验解析值。" },
    { en: "The Jacobian of a map $g: \\mathbb{R}^2 \\to \\mathbb{R}^2$ sends a tiny square to a tiny parallelogram; $|\\det J|$ is the local area scaling.", zh: "映射 $g: \\mathbb{R}^2 \\to \\mathbb{R}^2$ 的雅可比把微小正方形映成微小平行四边形；$|\\det J|$ 是局部面积缩放。" },
  ],
  math: [
    { title: { en: "Gradient and Hessian", zh: "梯度与黑塞矩阵" }, tex: "\\nabla f = \\begin{bmatrix} f_x \\\\ f_y \\end{bmatrix},\\qquad \\nabla^2 f = \\begin{bmatrix} f_{xx} & f_{xy} \\\\ f_{yx} & f_{yy} \\end{bmatrix},\\quad f_{xy} = f_{yx} \\text{ (Schwarz, for } C^2 f)" },
    { title: { en: "Second-order Taylor model", zh: "二阶泰勒模型" }, tex: "f(p + d) \\approx f(p) + \\nabla f(p)^\\top d + \\tfrac12 d^\\top \\nabla^2 f(p)\\, d", text: { en: "f is convex on a region iff its Hessian is positive semidefinite there. Both eigenvalues > 0 at a critical point: local minimum; opposite signs: saddle.", zh: "f 在区域上为凸当且仅当黑塞矩阵在该区域半正定。临界点处两个特征值都 > 0：局部极小；异号：鞍点。" } },
    { title: { en: "Chain rule", zh: "链式法则" }, tex: "\\frac{d}{dt} f(p(t)) = \\nabla f(p(t))^\\top p'(t),\\qquad J_{f\\circ g} = J_f(g(u))\\, J_g(u)" },
  ],
  code: [{ title: { en: "Finite-difference gradient check", zh: "有限差分梯度检验" }, python: `def num_grad(f, w, h=1e-6):
    g = np.zeros_like(w)
    for i in range(len(w)):
        e = np.zeros_like(w); e[i] = h
        g[i] = (f(w + e) - f(w - e)) / (2 * h)
    return g
assert np.allclose(num_grad(f, w), grad_f(w), atol=1e-6)` }],
  experiment: [
    { kind: "predict", prompt: { en: "On the quartic, move the point between x = −1 and x = 1. Where does the surface stop being convex?", zh: "在四次函数上，把点在 x = −1 到 x = 1 之间移动，曲面在哪里不再是凸的？" }, answer: { en: "Where f_xx·f_yy − f_xy² = (12x² − 4)·2 − 1 < 0, i.e. |x| < √(3/8) ≈ 0.61: the Hessian has a negative eigenvalue there.", zh: "当 (12x² − 4)·2 − 1 < 0，即 |x| < √(3/8) ≈ 0.61 时：黑塞矩阵在那里有负特征值。" } },
    { kind: "falsify", prompt: { en: "How could you tell that an analytic gradient has a bug?", zh: "怎样判断解析梯度有错误？" }, answer: { en: "Compare it with finite differences at several random points; a mismatch much larger than O(h²) means the formula is wrong.", zh: "在多个随机点与有限差分比较；若误差远大于 O(h²)，说明公式有误。" } },
  ],
};

export const distributionsContent: LearningContent = {
  intuition: {
    en: "A distribution is a recipe for randomness: how often each outcome should appear. Draw many samples and the histogram settles onto the recipe's shape. Two quantities can also move together; covariance measures how much.",
    zh: "分布是随机性的“配方”：每种结果应该多常出现。抽很多样本，直方图就会贴合配方的形状。两个量也会一起变化，协方差衡量其程度。",
  },
  mechanism: [
    { en: "The gold curve or bars are the exact pmf/pdf. The histogram comes from seeded samples built by inverse CDF or counting (shown in the code layer).", zh: "金色曲线或柱是精确的概率质量/密度函数。直方图来自带种子的样本，由逆 CDF 或计数构造（见代码层）。" },
    { en: "For discrete distributions bars are probabilities; for continuous ones the histogram is scaled to a density (area 1) so it is comparable with the pdf.", zh: "离散分布的柱高是概率；连续分布的直方图被缩放成密度（面积为 1），以便与 pdf 比较。" },
    { en: "The covariance tab samples $(X, \\rho X + \\sqrt{1-\\rho^2}Z)$, which has correlation exactly $\\rho$.", zh: "协方差页签抽样 $(X, \\rho X + \\sqrt{1-\\rho^2}Z)$，其相关系数恰为 $\\rho$。" },
  ],
  math: [
    { title: { en: "Expectation and variance", zh: "期望与方差" }, tex: "\\mathbb{E}[X] = \\sum_x x\\,p(x) \\text{ or } \\int x f(x)\\,dx,\\qquad \\operatorname{Var}[X] = \\mathbb{E}[X^2] - \\mathbb{E}[X]^2" },
    { title: { en: "Bernoulli → binomial", zh: "伯努利 → 二项" }, tex: "X = \\sum_{i=1}^n B_i,\\ B_i \\sim \\text{Bernoulli}(p) \\Rightarrow \\mathbb{E}X = np,\\ \\operatorname{Var}X = np(1-p)" },
    { title: { en: "Covariance and correlation", zh: "协方差与相关" }, tex: "\\operatorname{Cov}(X,Y) = \\mathbb{E}[(X-\\mu_X)(Y-\\mu_Y)],\\qquad \\rho = \\frac{\\operatorname{Cov}(X,Y)}{\\sigma_X\\sigma_Y} \\in [-1, 1]", text: { en: "ρ = 0 does not imply independence: Y = X² with symmetric X has ρ = 0.", zh: "ρ = 0 不意味着独立：X 对称时 Y = X² 的 ρ = 0。" } },
  ],
  code: [{ title: { en: "Sampling with a fixed seed", zh: "固定种子采样" }, python: `rng = np.random.default_rng(42)
x = rng.binomial(n=20, p=0.3, size=5000)
x.mean(), x.var()             # ≈ 6, 4.2
xy = rng.multivariate_normal([0, 0], [[1, .7], [.7, 1]], size=2000)
np.corrcoef(xy.T)[0, 1]        # ≈ 0.7` }],
  experiment: [
    { kind: "predict", prompt: { en: "Binomial with n = 60, p = 0.05 versus Poisson with λ = 3: how different are they?", zh: "n = 60、p = 0.05 的二项分布与 λ = 3 的泊松分布差多少？" }, answer: { en: "Very close: Binomial(n, λ/n) → Poisson(λ) as n grows with np fixed.", zh: "非常接近：当 np 固定而 n 增大时，Binomial(n, λ/n) → Poisson(λ)。" } },
    { kind: "conditions", prompt: { en: "With 20 samples, how far can the sample correlation be from ρ?", zh: "只有 20 个样本时，样本相关系数会偏离 ρ 多远？" }, answer: { en: "Quite far (often ±0.2 or more). Resample with new seeds to see the sampling distribution of the estimate.", zh: "相当远（常常 ±0.2 以上）。换种子重抽可以看到该估计的抽样分布。" } },
  ],
};

export const bayesContent: LearningContent = {
  intuition: {
    en: "A positive test for a rare disease is less alarming than it sounds: most positives come from the large healthy group. Bayes' rule makes this precise. The same rule turns a prior belief about a coin into a posterior as flips arrive. Maximum likelihood ignores the prior and asks only which parameter makes the data most probable.",
    zh: "罕见病检测呈阳性没有听起来那么可怕：大多数阳性来自人数庞大的健康人群。贝叶斯公式把这一点精确化。同一公式把对硬币的先验信念随着抛掷结果更新为后验。最大似然则不考虑先验，只问哪个参数使数据最可能出现。",
  },
  mechanism: [
    { en: "Natural frequencies: out of N people, count true positives $TP$ and false positives $FP$. Then $P(D \\mid +) = TP/(TP + FP)$.", zh: "自然频数：在 N 人中数出真阳性 $TP$ 与假阳性 $FP$，则 $P(D \\mid +) = TP/(TP + FP)$。" },
    { en: "Coin: a Beta(α, β) prior times the Bernoulli likelihood $p^k(1-p)^{n-k}$ is Beta(α + k, β + n − k). Each flip updates the curve; the order of flips does not matter.", zh: "硬币：Beta(α, β) 先验乘以伯努利似然 $p^k(1-p)^{n-k}$ 得到 Beta(α + k, β + n − k)。每次抛掷更新曲线；抛掷顺序无关。" },
    { en: "MLE maximises the log-likelihood; MAP maximises log-likelihood + log-prior. With much data both agree; with little data the prior matters.", zh: "MLE 最大化对数似然；MAP 最大化对数似然 + 对数先验。数据多时两者一致；数据少时先验影响大。" },
  ],
  math: [
    { title: { en: "Bayes' rule", zh: "贝叶斯公式" }, tex: "P(D \\mid +) = \\frac{P(+ \\mid D)\\,P(D)}{P(+ \\mid D)P(D) + P(+ \\mid \\neg D)P(\\neg D)}" },
    { title: { en: "Beta–Bernoulli conjugacy", zh: "Beta–伯努利共轭" }, tex: "p(\\theta \\mid k, n) \\propto \\theta^{k}(1-\\theta)^{n-k}\\cdot\\theta^{\\alpha-1}(1-\\theta)^{\\beta-1} \\Rightarrow \\theta \\mid \\text{data} \\sim \\text{Beta}(\\alpha + k,\\ \\beta + n - k)" },
    { title: { en: "MLE vs MAP", zh: "MLE 与 MAP" }, tex: "\\hat\\theta_{\\text{MLE}} = \\frac{k}{n},\\qquad \\hat\\theta_{\\text{MAP}} = \\frac{k + \\alpha - 1}{n + \\alpha + \\beta - 2},\\qquad \\hat\\sigma^2_{\\text{MLE}} = \\frac1n\\sum (x_i - \\bar x)^2", text: { en: "The Gaussian σ² MLE divides by n and is biased low; it is still the maximiser of the likelihood.", zh: "高斯 σ² 的 MLE 除以 n，偏小，但它仍是似然的最大化者。" } },
  ],
  code: [{ title: { en: "Posterior update with SciPy", zh: "SciPy 后验更新" }, python: `from scipy import stats
a, b = 2, 2                     # prior
k, n = 7, 10                    # data
post = stats.beta(a + k, b + n - k)
post.mean(), post.interval(0.95)
p_mle = k / n` }],
  experiment: [
    { kind: "predict", prompt: { en: "Raise prevalence from 1% to 20% with the same test. What happens to P(D | +)?", zh: "检测不变，把患病率从 1% 提到 20%，P(D | +) 会怎样？" }, answer: { en: "It jumps (from about 9% to about 71%): the posterior depends on the base rate, not only on test accuracy.", zh: "大幅上升（约从 9% 到 71%）：后验依赖基础率，而不只依赖检测准确度。" } },
    { kind: "failure", prompt: { en: "After 3 heads in 3 flips, what does MLE say? Is that sensible?", zh: "3 次抛掷都是正面后，MLE 给出什么？合理吗？" }, answer: { en: "p̂ = 1: tails is declared impossible. A prior (e.g. Beta(2,2)) gives a less extreme MAP of 0.8.", zh: "p̂ = 1：反面被认为不可能。先验（如 Beta(2,2)）给出不那么极端的 MAP 0.8。" } },
  ],
};

export const optimizersContent: LearningContent = {
  intuition: {
    en: "All four methods walk downhill on the same objective. Gradient descent takes careful full-data steps. SGD peeks at a few examples per step: cheap, noisy, and good enough early on. Momentum builds speed along consistent directions. Newton reads the curvature and, on a quadratic, jumps to the bottom in one step.",
    zh: "四种方法都在同一个目标函数上下山。梯度下降用全部数据谨慎迈步。SGD 每步只看几个样本：便宜、有噪声，但前期足够好。动量法在一致方向上积累速度。牛顿法读取曲率，在二次函数上一步跳到谷底。",
  },
  mechanism: [
    { en: "Regression problem: $L(w, b) = \\frac1n \\sum (wx_i + b - y_i)^2$, a convex quadratic. SGD uses a random mini-batch $B$ and costs $|B|$ example-gradients instead of $n$.", zh: "回归问题：$L(w, b) = \\frac1n \\sum (wx_i + b - y_i)^2$，凸二次函数。SGD 使用随机小批量 $B$，每步代价为 $|B|$ 个样本梯度而非 $n$ 个。" },
    { en: "Newton solves $H d = \\nabla L$ and steps $w \\leftarrow w - \\eta d$. Damping $\\mu$ adds $\\mu I$ to $H$, which helps where $H$ is not positive definite (Rosenbrock away from the valley).", zh: "牛顿法解 $H d = \\nabla L$ 并更新 $w \\leftarrow w - \\eta d$。阻尼 $\\mu$ 给 $H$ 加上 $\\mu I$，在 $H$ 非正定处（如远离谷底的 Rosenbrock）有帮助。" },
    { en: "Constraints: after each step the iterate is projected back onto the feasible set (ball or box). The constrained optimum sits on the boundary when the unconstrained one is outside.", zh: "约束：每步后把迭代点投影回可行集（球或盒子）。当无约束最优点在外部时，约束最优点位于边界上。" },
  ],
  math: [
    { title: { en: "Update rules", zh: "更新规则" }, tex: "\\text{GD: } w \\leftarrow w - \\eta\\nabla L,\\quad \\text{SGD: } w \\leftarrow w - \\eta\\nabla L_B,\\quad \\text{Newton: } w \\leftarrow w - \\eta(\\nabla^2 L + \\mu I)^{-1}\\nabla L" },
    { title: { en: "Unbiased stochastic gradient", zh: "无偏随机梯度" }, tex: "\\mathbb{E}_B[\\nabla L_B(w)] = \\nabla L(w)", text: { en: "Persistent noise at the optimum can prevent exact convergence at fixed η. For losses (w−a)²/2 sharing a, any 0 < η < 2 contracts the error.", zh: "最优点有持续噪声时固定步长可能不收敛。若各损失均为 (w−a)²/2 且共享 a，0 < η < 2 时误差收缩。" } },
    { title: { en: "Projected gradient", zh: "投影梯度" }, tex: "w \\leftarrow \\Pi_{\\mathcal{C}}(w - \\eta\\nabla L),\\qquad \\Pi_{\\|w\\|\\le r}(z) = z\\cdot\\min(1, r/\\|z\\|)" },
  ],
  code: [{ title: { en: "Mini-batch SGD", zh: "小批量 SGD" }, python: `rng = np.random.default_rng(0)
for t in range(T):
    idx = rng.integers(0, n, size=batch)
    r = X[idx] @ w - y[idx]
    g = 2 * X[idx].T @ r / batch     # unbiased estimate of ∇L
    w -= lr * g` }],
  experiment: [
    { kind: "predict", prompt: { en: "Run Newton on the regression problem with η = 1. How many steps does it take?", zh: "在回归问题上用 η = 1 运行牛顿法，需要几步？" }, answer: { en: "One: for a quadratic, the second-order Taylor model is exact, so its minimiser is the true minimiser.", zh: "一步：对二次函数，二阶泰勒模型是精确的，所以它的极小点就是真正的极小点。" } },
    { kind: "conditions", prompt: { en: "Compare loss versus gradient evaluations (not steps) for GD and SGD.", zh: "按梯度计算次数（而非步数）比较 GD 与 SGD 的损失。" }, answer: { en: "SGD usually reaches a moderate loss with far fewer example-gradients, while GD wins for high precision.", zh: "SGD 通常用少得多的样本梯度达到中等损失，而需要高精度时 GD 更好。" } },
  ],
};

export const infoContent: LearningContent = {
  intuition: {
    en: "A surprising message carries more information than a predictable one. Entropy averages that surprise and turns out to be the fewest bits per symbol any code can use on average. Huffman's greedy tree gets within one bit of it. Using the wrong probabilities costs extra bits: the KL divergence.",
    zh: "出人意料的消息比可预测的消息携带更多信息。熵是平均“惊讶度”，也恰好是任何编码平均每个符号所需的最少比特数。霍夫曼贪心树能做到与之相差不到 1 比特。使用错误的概率会多花比特：这就是 KL 散度。",
  },
  mechanism: [
    { en: "Symbol probabilities come from counting characters in your text. Rare symbols get long codewords, common ones short codewords.", zh: "符号概率来自对你输入文本的字符计数。罕见符号得到长码字，常见符号得到短码字。" },
    { en: "Huffman repeatedly merges the two lightest nodes. The resulting code is prefix-free, so it can be decoded without separators.", zh: "霍夫曼反复合并两个最轻的节点。得到的编码是前缀码，无需分隔符即可解码。" },
    { en: "Cross-entropy $H(p, q)$ is the average code length when you design the code for $q$ but the data follow $p$. It is exactly the loss minimised by logistic regression and neural classifiers.", zh: "交叉熵 $H(p, q)$ 是按 $q$ 设计编码而数据服从 $p$ 时的平均码长。它正是逻辑回归和神经网络分类器最小化的损失。" },
  ],
  math: [
    { title: { en: "Entropy and the source coding theorem", zh: "熵与信源编码定理" }, tex: "H(p) = -\\sum_i p_i\\log_2 p_i,\\qquad H(p) \\le \\bar L_{\\text{Huffman}} < H(p) + 1" },
    { title: { en: "Cross-entropy and KL", zh: "交叉熵与 KL" }, tex: "H(p, q) = -\\sum_i p_i \\log_2 q_i = H(p) + D_{\\mathrm{KL}}(p\\,\\|\\,q),\\qquad D_{\\mathrm{KL}} \\ge 0", text: { en: "KL is not symmetric and is infinite if q gives zero probability to something p can produce.", zh: "KL 不对称；若 q 给 p 可能产生的结果赋零概率，则 KL 为无穷大。" } },
    { title: { en: "Mutual information", zh: "互信息" }, tex: "I(X;Y) = \\sum_{x,y} p(x,y)\\log_2\\frac{p(x,y)}{p(x)p(y)} = H(X) - H(X\\mid Y)" },
  ],
  code: [{ title: { en: "Entropy of a text", zh: "文本的熵" }, python: `from collections import Counter
c = Counter(text); n = len(text)
p = np.array([v / n for v in c.values()])
H = -(p * np.log2(p)).sum()          # bits per symbol
kl = (p * np.log2(p / q)).sum()       # q: model probabilities` }],
  experiment: [
    { kind: "predict", prompt: { en: "Type a text of only one repeated letter. What are H and the Huffman length?", zh: "输入只由一个字母重复组成的文本，H 和霍夫曼码长是多少？" }, answer: { en: "H = 0, but any code needs at least 1 bit per symbol here, which is why the bound is H ≤ L < H + 1.", zh: "H = 0，但此处任何编码每个符号至少需要 1 比特，这就是界为 H ≤ L < H + 1 的原因。" } },
    { kind: "what-if", prompt: { en: "Make the joint table diagonal (X always equals Y). What is I(X;Y)?", zh: "把联合分布表设为对角（X 总等于 Y），I(X;Y) 是多少？" }, answer: { en: "I = H(X): knowing Y removes all uncertainty about X.", zh: "I = H(X)：知道 Y 就消除了关于 X 的全部不确定性。" } },
  ],
};

export const cryptoContent: LearningContent = {
  intuition: {
    en: "A Caesar cipher only relabels letters, so the most common ciphertext letter is probably E. Counting letters breaks it in a moment. Vigenère hides frequencies by cycling several shifts, but once you guess the key length each column is just a Caesar cipher again. RSA is different: its security rests on how hard it is to factor a huge number, which tiny textbook numbers do not have.",
    zh: "凯撒密码只是给字母换标签，所以密文中最常见的字母很可能是 E，数一数字母就能立刻破解。维吉尼亚密码循环使用多个位移来隐藏频率，但一旦猜出密钥长度，每一列又只是一个凯撒密码。RSA 则不同：它的安全性依赖于分解巨大整数的困难，而教科书里的小数字不具备这一点。",
  },
  mechanism: [
    { en: "For each candidate shift, compare the decrypted letter frequencies with English using $\\chi^2$; the smallest $\\chi^2$ wins.", zh: "对每个候选位移，用 $\\chi^2$ 比较解密后的字母频率与英语频率；$\\chi^2$ 最小者胜出。" },
    { en: "Index of coincidence: English text has IoC ≈ 0.066, uniformly random letters ≈ 0.038. Splitting the ciphertext into L columns gives English-like IoC when L is a multiple of the key length.", zh: "重合指数：英语文本约 0.066，均匀随机字母约 0.038。把密文分成 L 列时，若 L 是密钥长度的倍数，各列的重合指数就像英语。" },
    { en: "RSA: choose primes p, q; n = pq, φ = (p−1)(q−1), e coprime to φ, d = e⁻¹ mod φ. Encryption is $m^e \\bmod n$; decryption is $c^d \\bmod n$.", zh: "RSA：选素数 p、q；n = pq，φ = (p−1)(q−1)，e 与 φ 互素，d = e⁻¹ mod φ。加密 $m^e \\bmod n$，解密 $c^d \\bmod n$。" },
  ],
  math: [
    { title: { en: "Shift ciphers", zh: "移位密码" }, tex: "E_k(x) = (x + k) \\bmod 26,\\qquad \\text{Vigenère: } E(x_i) = (x_i + k_{i \\bmod L}) \\bmod 26" },
    { title: { en: "Why RSA decrypts correctly", zh: "RSA 为何能正确解密" }, tex: "ed = 1 + t\\,\\varphi(n) \\Rightarrow (m^e)^d = m\\cdot (m^{\\varphi(n)})^t \\equiv m \\pmod n", text: { en: "By Euler's theorem when gcd(m, n) = 1; the Chinese remainder theorem covers the other cases.", zh: "gcd(m, n) = 1 时由欧拉定理得出；其他情形由中国剩余定理覆盖。" } },
    { title: { en: "Fast modular exponentiation", zh: "快速模幂" }, tex: "m^e \\bmod n \\text{ in } O(\\log e) \\text{ multiplications by repeated squaring}" },
  ],
  code: [{ title: { en: "Textbook RSA (insecure, illustrative)", zh: "教科书 RSA（不安全，仅示意）" }, python: `p, q, e = 61, 53, 17
n, phi = p * q, (p - 1) * (q - 1)
d = pow(e, -1, phi)              # 2753
c = pow(65, e, n)                # encrypt
assert pow(c, d, n) == 65        # decrypt
# Real systems use 2048+ bit n and padding (OAEP); never textbook RSA.` }],
  experiment: [
    { kind: "failure", prompt: { en: "Crack a Vigenère ciphertext of only 30 letters. Why does it fail?", zh: "破解只有 30 个字母的维吉尼亚密文，为什么会失败？" }, answer: { en: "Each column has too few letters for reliable frequencies, so χ² and IoC are dominated by noise.", zh: "每列字母太少，频率不可靠，χ² 与重合指数被噪声主导。" } },
    { kind: "conditions", prompt: { en: "When does the factoring button stop being instant?", zh: "什么时候分解按钮不再是瞬间完成？" }, answer: { en: "Trial division takes about √n steps. For 2048-bit n that is about 2¹⁰²⁴ steps, far beyond any computer; better algorithms are still sub-exponential.", zh: "试除约需 √n 步。对 2048 位的 n 约为 2¹⁰²⁴ 步，远超任何计算机；更好的算法仍是亚指数级。" } },
  ],
};

export const quantumContent: LearningContent = {
  intuition: {
    en: "A qubit is a unit arrow on a sphere. Gates rotate the arrow. Measuring asks a yes/no question along the vertical axis and gets a random answer whose odds depend on the arrow's height. Two qubits can be entangled: each looks completely random on its own, yet their outcomes always agree.",
    zh: "量子比特是球面上的一个单位箭头，量子门旋转这个箭头。测量沿竖直轴提一个是/否问题，得到随机答案，其概率取决于箭头的高度。两个量子比特可以纠缠：各自看起来完全随机，结果却总是一致。",
  },
  mechanism: [
    { en: "The state is a complex vector; each gate is a 2×2 unitary applied to one qubit (or CNOT on two). The simulator multiplies the full state vector, nothing is pre-computed.", zh: "状态是复向量；每个门是作用在一个量子比特上的 2×2 酉矩阵（或作用在两个量子比特上的 CNOT）。模拟器直接乘以完整态矢量，没有任何预先计算。" },
    { en: "Measurement samples outcome $i$ with probability $|\\alpha_i|^2$ using the seeded generator. The histogram of many shots estimates these probabilities; the exact values are shown next to it.", zh: "测量用带种子的生成器以概率 $|\\alpha_i|^2$ 抽取结果 $i$。多次测量的直方图估计这些概率，旁边显示精确值。" },
    { en: "For two qubits, each qubit's Bloch vector comes from the partial trace. Inside the sphere (length < 1) means that qubit alone is not in a pure state: the signature of entanglement for a pure pair.", zh: "两个量子比特时，每个量子比特的布洛赫向量来自偏迹。位于球内（长度 < 1）表示单个量子比特不处于纯态：这是纯态对纠缠的标志。" },
  ],
  math: [
    { title: { en: "Qubit and Bloch sphere", zh: "量子比特与布洛赫球" }, tex: "|\\psi\\rangle = \\cos\\tfrac\\theta2|0\\rangle + e^{i\\varphi}\\sin\\tfrac\\theta2|1\\rangle,\\qquad \\vec r = (\\sin\\theta\\cos\\varphi,\\ \\sin\\theta\\sin\\varphi,\\ \\cos\\theta)" },
    { title: { en: "Gates", zh: "量子门" }, tex: "H = \\tfrac{1}{\\sqrt2}\\begin{bmatrix}1&1\\\\1&-1\\end{bmatrix},\\quad R_y(\\theta) = \\begin{bmatrix}\\cos\\frac\\theta2 & -\\sin\\frac\\theta2\\\\ \\sin\\frac\\theta2 & \\cos\\frac\\theta2\\end{bmatrix},\\quad U^\\dagger U = I" },
    { title: { en: "Bell state and concurrence", zh: "贝尔态与共生纠缠度" }, tex: "\\text{CNOT}\\,(H\\otimes I)|00\\rangle = \\tfrac{1}{\\sqrt2}(|00\\rangle + |11\\rangle),\\qquad C = 2|\\alpha_{00}\\alpha_{11} - \\alpha_{01}\\alpha_{10}|", text: { en: "C = 0 exactly for product states and 1 for maximally entangled pure states. The simulator is exact for 1–2 qubits; it says nothing about the speed of real quantum hardware.", zh: "乘积态 C = 0，最大纠缠纯态 C = 1。模拟器对 1–2 个量子比特是精确的，但不能说明真实量子硬件的速度。" } },
  ],
  code: [{ title: { en: "State-vector simulation in NumPy", zh: "NumPy 态矢量模拟" }, python: `H = np.array([[1, 1], [1, -1]]) / np.sqrt(2)
CNOT = np.array([[1,0,0,0],[0,1,0,0],[0,0,0,1],[0,0,1,0]])
psi = np.kron(H @ [1, 0], [1, 0])   # careful with qubit ordering
bell = CNOT @ psi
p = np.abs(bell) ** 2
shots = np.random.default_rng(0).choice(4, size=1000, p=p)` }],
  experiment: [
    { kind: "predict", prompt: { en: "Apply H twice to |0⟩. What do you measure?", zh: "对 |0⟩ 连续施加两次 H，会测到什么？" }, answer: { en: "Always 0: H is its own inverse. The amplitudes interfere; probabilities alone (50/50 then 50/50) would wrongly predict randomness.", zh: "总是 0：H 是自身的逆。振幅发生干涉；仅用概率（50/50 再 50/50）会错误地预测随机结果。" } },
    { kind: "falsify", prompt: { en: "Each qubit of a Bell pair gives 0 or 1 with probability ½. What observation shows they are still correlated?", zh: "贝尔对中每个量子比特以 ½ 的概率给出 0 或 1。什么观察表明它们仍然相关？" }, answer: { en: "The joint histogram: only 00 and 11 appear, never 01 or 10.", zh: "联合直方图：只出现 00 和 11，从不出现 01 或 10。" } },
  ],
};

export const probabilityUniverseContent: LearningContent = {
  intuition: {
    en: "Release thousands of walkers who each flip a coin to step left or right. No single path is predictable, yet the crowd spreads into a bell curve whose width grows like the square root of time. In two dimensions the same rule makes a Brownian cloud. A Markov chain adds memory of one step: where you go next depends only on where you are.",
    zh: "放出成千上万个行者，每人抛硬币决定向左或向右走一步。没有哪条路径可预测，但整体会散开成钟形曲线，宽度随时间的平方根增长。在二维中，同样的规则形成布朗粒子云。马尔可夫链加入一步记忆：下一步去哪只取决于现在在哪。",
  },
  mechanism: [
    { en: "1D: each walker adds +1 with probability p, −1 otherwise. The gold bars are the exact binomial distribution of the position; the sage bars are the simulated crowd.", zh: "一维：每个行者以概率 p 加 +1，否则 −1。金色柱是位置的精确二项分布；鼠尾草色柱是模拟人群。" },
    { en: "2D Brownian motion: each coordinate gains a Gaussian increment with variance $2D\\Delta t$. The mean squared displacement chart is compared with the line $4Dt$.", zh: "二维布朗运动：每个坐标增加方差为 $2D\\Delta t$ 的高斯增量。均方位移图与直线 $4Dt$ 对比。" },
    { en: "Markov chain: the distribution evolves as $\\pi_{t+1} = \\pi_t P$; a single simulated token hops between states and its visit frequencies are shown beside the exact stationary distribution.", zh: "马尔可夫链：分布按 $\\pi_{t+1} = \\pi_t P$ 演化；一个模拟标记在状态间跳转，其访问频率与精确平稳分布并列显示。" },
  ],
  math: [
    { title: { en: "Random walk moments", zh: "随机游走的矩" }, tex: "S_t = \\sum_{i=1}^t X_i,\\quad \\mathbb{E}S_t = t(2p-1),\\quad \\operatorname{Var}S_t = 4tp(1-p)" },
    { title: { en: "Diffusion", zh: "扩散" }, tex: "\\mathbb{E}\\|x_t - x_0\\|^2 = 2dDt \\quad (d = 2 \\text{ here})" },
    { title: { en: "Stationary distribution", zh: "平稳分布" }, tex: "\\pi = \\pi P,\\quad \\sum_i \\pi_i = 1", text: { en: "Unique and reached from any start when the chain is irreducible and aperiodic.", zh: "当链不可约且非周期时，平稳分布唯一，且从任意起点都会到达。" } },
  ],
  code: [{ title: { en: "Many walkers at once", zh: "同时模拟多个行者" }, python: `rng = np.random.default_rng(1)
steps = rng.choice([-1, 1], size=(walkers, T), p=[1 - p, p])
S = steps.cumsum(axis=1)
S[:, -1].var()                # ≈ 4 T p (1 - p)` }],
  experiment: [
    { kind: "predict", prompt: { en: "Double the number of steps. How much wider does the crowd get?", zh: "把步数加倍，人群会变宽多少？" }, answer: { en: "By √2, not 2: variance grows linearly in t, so the standard deviation grows like √t.", zh: "√2 倍而不是 2 倍：方差随 t 线性增长，所以标准差像 √t 增长。" } },
    { kind: "conditions", prompt: { en: "Make one Markov state absorbing (stay with probability 1). What happens to the stationary distribution?", zh: "让一个马尔可夫状态成为吸收态（以概率 1 停留），平稳分布会怎样？" }, answer: { en: "All mass ends up there if it is reachable from every state; the chain is no longer irreducible.", zh: "若从每个状态都能到达它，所有概率质量最终都集中在那里；链不再不可约。" } },
  ],
};
