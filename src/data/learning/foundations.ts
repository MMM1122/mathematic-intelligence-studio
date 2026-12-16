import type { LearningContent } from "@/components/learning/types";

export const projectionContent: LearningContent = {
  intuition: { en: "Shine a light straight down onto the line through u. The shadow of v is its projection; the leftover piece, from the shadow up to v, stands exactly perpendicular.", zh: "让光垂直照向 u 所在的直线，v 的影子就是投影；从影子到 v 的剩余部分恰好垂直。" },
  mechanism: [
    { en: "The dot product $u^\\top v$ measures alignment: positive when the angle is acute, zero when perpendicular, negative when obtuse.", zh: "点积 $u^\\top v$ 度量对齐程度：锐角为正，垂直为零，钝角为负。" },
    { en: "Scale u by $\\alpha = u^\\top v / u^\\top u$ to get the projection $p = \\alpha u$.", zh: "将 u 乘以 $\\alpha = u^\\top v / u^\\top u$ 得到投影 $p = \\alpha u$。" },
    { en: "The residual $r = v - p$ satisfies $u^\\top r = 0$.", zh: "残差 $r = v - p$ 满足 $u^\\top r = 0$。" },
  ],
  math: [
    { title: { en: "Dot product", zh: "点积" }, tex: "u^\\top v = \\sum_i u_i v_i = \\|u\\|\\,\\|v\\|\\cos\\theta" },
    { title: { en: "Projection as least squares", zh: "投影即最小二乘" }, tex: "\\min_\\alpha \\|v - \\alpha u\\|^2 \\Rightarrow -2u^\\top(v - \\alpha u) = 0 \\Rightarrow \\alpha = \\frac{u^\\top v}{u^\\top u}", text: { en: "This is the one-column version of the normal equations used in regression. Boundary case: u = 0 makes the projection undefined.", zh: "这是回归中正规方程的单列版本。边界情况：u = 0 时投影无定义。" } },
    { title: { en: "Cauchy–Schwarz", zh: "柯西-施瓦茨" }, tex: "|u^\\top v| \\le \\|u\\|\\,\\|v\\|" },
  ],
  code: [{ title: { en: "Projection in NumPy", zh: "NumPy 投影" }, python: `u = np.array([2.0, 0.5]); v = np.array([1.0, 1.5])
alpha = (u @ v) / (u @ u)
p = alpha * u          # projection onto span(u)
r = v - p              # residual
assert abs(u @ r) < 1e-12` }],
  experiment: [{ kind: "predict", prompt: { en: "Rotate v all the way around. Predict the shape of the dot-product curve.", zh: "让 v 旋转一整圈，预测点积曲线的形状。" }, answer: { en: "A cosine: uᵀv = ‖u‖‖v‖cos θ, peaking when v aligns with u and negative when it points away.", zh: "余弦曲线：在 v 与 u 对齐时最大，反向时为负。" } }],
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
    { title: { en: "Assumptions", zh: "假设" }, text: { en: "Independence and finite variance. A Cauchy distribution (infinite variance) violates it: its sample mean is Cauchy for every n.", zh: "独立且方差有限。柯西分布（方差无穷）违反此条件：其样本均值对任意 n 都仍是柯西分布。" } },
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
