import type { LearningContent } from "@/components/learning/types";

export const dotProductContent: LearningContent = {
  intuition: { en: "Ask how far one arrow reaches in the direction of another, then multiply by the length of that other arrow. The answer is a single number: large when they agree, zero when they ignore each other, negative when they oppose.", zh: "看一支箭头在另一支箭头方向上伸展多远，再乘以后者的长度，得到一个数：方向一致时大，互不相干时为零，相逆时为负。" },
  mechanism: [
    { en: "Multiply matching components and add: $\\mathbf a\\cdot\\mathbf b = a_1b_1 + a_2b_2$.", zh: "对应分量相乘再相加：$\\mathbf a\\cdot\\mathbf b = a_1b_1 + a_2b_2$。" },
    { en: "The same number equals $\\|\\mathbf a\\|\\,\\|\\mathbf b\\|\\cos\\theta$, so its sign tells whether the angle is acute, right or obtuse.", zh: "它也等于 $\\|\\mathbf a\\|\\,\\|\\mathbf b\\|\\cos\\theta$，因此符号说明夹角是锐角、直角还是钝角。" },
    { en: "Dividing by the lengths leaves $\\cos\\theta$, known as cosine similarity. It is undefined when either vector is zero.", zh: "除以两长度得到 $\\cos\\theta$，即余弦相似度。任一向量为零时无定义。" },
  ],
  math: [
    { title: { en: "Any number of dimensions", zh: "任意维数" }, tex: "\\mathbf a\\cdot\\mathbf b = \\sum_{i=1}^{n} a_i b_i = \\mathbf a^\\top\\mathbf b", text: { en: "The law-of-cosines argument never used the number of coordinates, so it works in ℝⁿ.", zh: "余弦定理的论证未用到坐标个数，因此在 ℝⁿ 中同样成立。" } },
    { title: { en: "Cauchy–Schwarz inequality", zh: "柯西-施瓦茨不等式" }, tex: "|\\mathbf a\\cdot\\mathbf b| \\le \\|\\mathbf a\\|\\,\\|\\mathbf b\\|", text: { en: "Equality holds exactly when the vectors are linearly dependent.", zh: "等号成立当且仅当两向量线性相关。" } },
    { title: { en: "In machine learning", zh: "在机器学习中" }, tex: "\\hat y = \\mathbf w\\cdot\\mathbf x + b", text: { en: "A linear model scores an input by its dot product with the weight vector. Points with equal score lie on lines perpendicular to $\\mathbf w$.", zh: "线性模型用输入与权重向量的点积打分。得分相同的点位于垂直于 $\\mathbf w$ 的直线上。" } },
  ],
  code: [{ title: { en: "Dot product and angle in NumPy", zh: "NumPy 中的点积与夹角" }, python: `a = np.array([3.0, 2.0]); b = np.array([2.0, 1.0])
dot = a @ b                       # 8.0
na, nb = np.linalg.norm(a), np.linalg.norm(b)
if na > 0 and nb > 0:             # the angle needs both lengths
    cross = a[0] * b[1] - a[1] * b[0]
    theta = np.arctan2(abs(cross), dot)   # steadier than arccos near 0 and pi
    assert np.isclose(dot, na * nb * np.cos(theta))` }],
  experiment: [{ kind: "predict", prompt: { en: "Rotate a all the way around. Predict the shape of the dot-product curve.", zh: "让 a 旋转一整圈，预测点积曲线的形状。" }, answer: { en: "A cosine: it peaks when a aligns with b, crosses zero at the two right angles and is lowest when a points away.", zh: "余弦曲线：a 与 b 对齐时最大，在两个直角处过零，反向时最小。" } }],
};

export const projectionContent: LearningContent = {
  intuition: { en: "Shine a light straight at the line through b, so that the rays meet it at right angles. The shadow of a is its projection. The leftover piece, from the shadow up to a, stands exactly perpendicular.", zh: "让光线垂直照向 b 所在的直线，a 的影子就是投影；从影子到 a 的剩余部分恰好垂直。" },
  mechanism: [
    { en: "The dot product $\\mathbf a\\cdot\\mathbf b$ says how much of a lies along b, multiplied by the length of b.", zh: "点积 $\\mathbf a\\cdot\\mathbf b$ 表示 a 在 b 方向上的量，并多乘了 b 的长度。" },
    { en: "Dividing by $\\mathbf b\\cdot\\mathbf b$ gives the coefficient $t^*$, and $\\mathbf p = t^*\\mathbf b$ is the projected vector.", zh: "除以 $\\mathbf b\\cdot\\mathbf b$ 得到系数 $t^*$，$\\mathbf p = t^*\\mathbf b$ 即投影向量。" },
    { en: "The residual $\\mathbf r = \\mathbf a - \\mathbf p$ satisfies $\\mathbf r\\cdot\\mathbf b = 0$.", zh: "残差 $\\mathbf r = \\mathbf a - \\mathbf p$ 满足 $\\mathbf r\\cdot\\mathbf b = 0$。" },
  ],
  math: [
    { title: { en: "Projection is one-column least squares", zh: "投影即单列最小二乘" }, tex: "\\min_t \\|\\mathbf a - t\\mathbf b\\|^2 \\Rightarrow t^* = \\frac{\\mathbf a^\\top\\mathbf b}{\\mathbf b^\\top\\mathbf b}", text: { en: "Replace b by a matrix of features and a by the targets, and this becomes linear regression.", zh: "把 b 换成特征矩阵、a 换成目标值，就是线性回归。" } },
    { title: { en: "Pythagoras for projections", zh: "投影的勾股定理" }, tex: "\\|\\mathbf a\\|^2 = \\|\\mathbf p\\|^2 + \\|\\mathbf r\\|^2" },
    { title: { en: "The complementary projection", zh: "互补投影" }, tex: "\\mathbf r = (I - P)\\mathbf a", text: { en: "I − P is also a projection. It keeps exactly what P discards.", zh: "I − P 也是投影，它恰好保留 P 丢弃的部分。" } },
  ],
  code: [{ title: { en: "Projection in NumPy", zh: "NumPy 投影" }, python: `a = np.array([2.0, 3.0]); b = np.array([4.0, 1.0])
t = (a @ b) / (b @ b)      # needs b != 0
p = t * b                  # projection onto span(b)
r = a - p                  # residual
assert abs(r @ b) < 1e-12

A = np.column_stack([[1, 0, 1], [0, 1, 1]]).astype(float)
P = A @ np.linalg.pinv(A)  # works for any rank
assert np.allclose(P @ P, P) and np.allclose(P, P.T)` }],
  experiment: [{ kind: "what-if", prompt: { en: "In the matrix view, what happens to a point that is already on the line?", zh: "在矩阵视角中，已在直线上的点会怎样？" }, answer: { en: "Nothing. It is its own closest point, which is what P² = P says.", zh: "不动。它就是自身的最近点，这正是 P² = P 的含义。" } }],
};

export const taylorContent: LearningContent = {
  intuition: { en: "Near a point, every smooth function looks like a line; zoom out a little and it looks like a parabola; a little more and a cubic. Taylor polynomials stack these local pictures.", zh: "在一点附近，光滑函数看起来像直线；稍微拉远像抛物线；再远一点像三次曲线。泰勒多项式把这些局部图景叠加起来。" },
  mechanism: [
    { en: "Match the value, slope, curvature, … of $f$ at $a$: the k-th coefficient is $f^{(k)}(a)/k!$.", zh: "在 $a$ 处匹配函数值、斜率、曲率……：第 k 个系数为 $f^{(k)}(a)/k!$。" },
    { en: "Each new term fixes the next derivative without disturbing the earlier ones.", zh: "每个新项固定下一阶导数，不影响前面的项。" },
    { en: "The approximation improves near $a$; whether it improves far away depends on the radius of convergence.", zh: "近似在 $a$ 附近变好；远处是否变好取决于收敛半径。" },
  ],
  math: [
    { title: { en: "Taylor polynomial and remainder", zh: "泰勒多项式与余项" }, tex: "T_n(x) = \\sum_{k=0}^n \\frac{f^{(k)}(a)}{k!}(x-a)^k,\\qquad R_n(x) = \\frac{f^{(n+1)}(\\xi)}{(n+1)!}(x-a)^{n+1}" },
    { title: { en: "Why it matters for ML", zh: "对 ML 的意义" }, tex: "L(w + d) \\approx L(w) + \\nabla L(w)^\\top d + \\tfrac12 d^\\top \\nabla^2 L(w)\\, d", text: { en: "Gradient descent uses the first-order model; Newton's method minimises the second-order one.", zh: "梯度下降使用一阶模型；牛顿法最小化二阶模型。" } },
    { title: { en: "Radius of convergence", zh: "收敛半径" }, text: { en: "ln(1+x) and 1/(1−x) have a singularity at distance R from a; beyond it, adding terms makes things worse. sin, cos and eˣ have R = ∞.", zh: "ln(1+x) 与 1/(1−x) 在距 a 为 R 处有奇点；超出后增加项数会更差。sin、cos、eˣ 的 R = ∞。" } },
  ],
  code: [{ title: { en: "Taylor polynomial", zh: "泰勒多项式" }, python: `from math import factorial
def taylor(derivs_at_a, a, x):
    return sum(d / factorial(k) * (x - a) ** k for k, d in enumerate(derivs_at_a))` }],
  experiment: [{ kind: "failure", prompt: { en: "Pick 1/(1−x) at a = 0 and evaluate at x = 1.5 with increasing order. Why does it get worse?", zh: "选 1/(1−x)，a = 0，在 x = 1.5 处增加阶数。为什么越来越差？" }, answer: { en: "x = 1.5 lies outside the radius of convergence |x − a| < 1; the terms xᵏ grow without bound.", zh: "x = 1.5 在收敛半径 |x − a| < 1 之外；xᵏ 无界增长。" } }],
};

export const cltContent: LearningContent = {
  intuition: { en: "Average a handful of draws from almost any distribution — lopsided, flat, two-humped — and repeat. The averages pile up into a bell curve, and the bell narrows as you average more.", zh: "从几乎任何分布（偏斜、平坦、双峰）中抽取若干样本求平均并重复。平均值会堆成钟形曲线，且平均的样本越多，钟形越窄。" },
  mechanism: [
    { en: "Each step draws n independent values from the chosen distribution and records their mean $\\bar X_n$.", zh: "每一步从所选分布独立抽取 n 个值，记录其均值 $\\bar X_n$。" },
    { en: "The histogram collects many such means: the sampling distribution of the mean.", zh: "直方图收集许多这样的均值：均值的抽样分布。" },
    { en: "The overlaid curve is $\\mathcal N(\\mu, \\sigma^2/n)$, using the exact μ and σ of the source distribution.", zh: "叠加的曲线为 $\\mathcal N(\\mu, \\sigma^2/n)$，使用源分布的精确 μ 与 σ。" },
  ],
  math: [
    { title: { en: "Statement", zh: "定理" }, tex: "X_i \\overset{\\text{iid}}{\\sim} P,\\ \\mathbb E X_i = \\mu,\\ \\operatorname{Var} X_i = \\sigma^2 < \\infty \;\\Rightarrow\; \\sqrt n\\,\\frac{\\bar X_n - \\mu}{\\sigma} \\xrightarrow{d} \\mathcal N(0, 1)" },
    { title: { en: "Exact facts (any n)", zh: "精确事实（任意 n）" }, tex: "\\mathbb E[\\bar X_n] = \\mu,\\qquad \\operatorname{Var}(\\bar X_n) = \\sigma^2/n" , text: { en: "These hold for every n. The Gaussian shape is only a limit: for small n and skewed P the histogram is visibly skewed.", zh: "这对任意 n 成立。高斯形状只是极限：n 小且 P 偏斜时直方图明显偏斜。" } },
    { title: { en: "Assumptions", zh: "假设" }, text: { en: "Independence and finite variance. A Cauchy distribution violates it, because its mean and variance do not exist: its sample mean is Cauchy for every n.", zh: "独立且方差有限。柯西分布的均值与方差都不存在，违反此条件：其样本均值对任意 n 都仍是柯西分布。" } },
  ],
  code: [{ title: { en: "Simulating the CLT", zh: "模拟 CLT" }, python: `rng = np.random.default_rng(0)
n, trials = 10, 5000
means = rng.exponential(1.0, size=(trials, n)).mean(axis=1)
print(means.mean(), means.std(), 1 / np.sqrt(n))` }],
  experiment: [
    { kind: "predict", prompt: { en: "Exponential source, n = 2. Will the histogram look Gaussian?", zh: "指数分布，n = 2。直方图会像高斯分布吗？" }, answer: { en: "No — clearly right-skewed (it is a Gamma distribution). Increase n and the skew shrinks like 1/√n.", zh: "不会——明显右偏（它是 Gamma 分布）。增大 n，偏度按 1/√n 减小。" } },
    { kind: "falsify", prompt: { en: "Switch to the Cauchy source. Does increasing n narrow the histogram?", zh: "切换到柯西分布。增大 n 会使直方图变窄吗？" }, answer: { en: "No: the assumption of finite variance fails, and the mean of n Cauchy variables is again standard Cauchy.", zh: "不会：方差有限的假设不成立，n 个柯西变量的均值仍是标准柯西分布。" } },
  ],
};
