import type { LearningContent } from "@/components/learning/types";

export const raceContent: LearningContent = {
  intuition: {
    en: "Plain gradient descent forgets where it came from. Momentum remembers: it keeps a running velocity, so steps that keep pointing the same way add up, and steps that flip back and forth cancel.",
    zh: "普通梯度下降不记得来路；动量法保留一个速度，同方向的步子会累积，来回振荡的步子会相互抵消。",
  },
  mechanism: [
    { en: "Both methods start from the same point, use the same learning rate $\\eta$ and stop at the same tolerance on $\\|\\nabla L\\|$. Only the update rule differs.", zh: "两种方法从同一点出发，使用相同的学习率 $\\eta$ 和相同的 $\\|\\nabla L\\|$ 停止阈值，只有更新规则不同。" },
    { en: "Momentum: $v_{t+1} = \\beta v_t - \\eta \\nabla L(w_t)$, $w_{t+1} = w_t + v_{t+1}$. With $\\beta = 0$ it is exactly gradient descent.", zh: "动量：$v_{t+1} = \\beta v_t - \\eta \\nabla L(w_t)$，$w_{t+1} = w_t + v_{t+1}$。$\\beta = 0$ 时就是梯度下降。" },
    { en: "Repeating the race from many random starts turns one anecdote into an empirical distribution.", zh: "从许多随机起点重复比赛，把一次个例变成经验分布。" },
  ],
  math: [
    {
      title: { en: "Quadratic rates (guarantee, positive-definite quadratics only)", zh: "二次函数上的收敛率（仅对正定二次函数成立）" },
      tex: "\\text{GD with } \\eta = \\tfrac{2}{\\mu+L}:\\ \\rho = \\tfrac{\\kappa-1}{\\kappa+1} \\qquad \\text{heavy ball, tuned } \\eta,\\beta:\\ \\rho = \\tfrac{\\sqrt{\\kappa}-1}{\\sqrt{\\kappa}+1}",
      text: { en: "κ = L/μ is the condition number. These rates need the optimal, problem-specific η and β; with the sliders set elsewhere the comparison can go either way. On Rosenbrock or non-convex surfaces no such guarantee is shown here.", zh: "κ = L/μ 为条件数。这些速率需要针对问题调好的 η 和 β；其他设置下结果可能相反。Rosenbrock 或非凸曲面上这里不给出这样的保证。" },
    },
  ],
  code: [
    {
      title: { en: "Paired race in NumPy (illustrative)", zh: "NumPy 配对比赛（示意）" },
      python: `def run(grad, w0, lr, beta, tol=1e-6, max_iter=2000):
    w, v = w0.copy(), np.zeros_like(w0)
    for t in range(max_iter):
        g = grad(w)
        if np.linalg.norm(g) < tol:
            return t, "converged"
        v = beta * v - lr * g
        w = w + v
        if not np.isfinite(w).all():
            return t, "diverged"
    return max_iter, "budget"

rng = np.random.default_rng(seed)
starts = w_default + rng.uniform(-s, s, size=(trials, 2))
results = [(run(grad, w0, lr, 0.0), run(grad, w0, lr, beta)) for w0 in starts]`,
    },
  ],
  experiment: [
    { kind: "predict", prompt: { en: "Set κ = 1 (isotropic). Will momentum still win?", zh: "把 κ 设为 1（各向同性），动量法还会赢吗？" }, answer: { en: "Often not: with no narrow valley there is nothing to damp, and momentum can overshoot the minimum and spiral in.", zh: "通常不会：没有狭窄山谷可以抑制振荡，动量反而会越过极小值再盘旋进入。" } },
    { kind: "failure", prompt: { en: "Raise β towards 0.99. What happens to the iteration count?", zh: "把 β 提高到接近 0.99，迭代次数会怎样？" }, answer: { en: "It usually grows: the velocity barely decays, so the iterate circles the minimum for a long time before the gradient norm drops below the tolerance.", zh: "通常会增加：速度几乎不衰减，迭代点在极小值附近长时间绕圈。" } },
    { kind: "falsify", prompt: { en: "What result would falsify the claim \"momentum is always faster\"?", zh: "什么结果可以证伪“动量法总是更快”？" }, answer: { en: "A single trial where GD converges in fewer iterations. Try the isotropic bowl or a large β.", zh: "只要有一次 GD 用更少迭代收敛即可。试试各向同性碗或较大的 β。" } },
  ],
};

export const battleContent: LearningContent = {
  intuition: {
    en: "OLS trusts the training data completely. Ridge shrinks every weight a little. Lasso pushes small weights all the way to zero. Which one predicts best depends on how much data you have and how the truth is shaped.",
    zh: "OLS 完全相信训练数据；Ridge 把所有权重都缩小一点；Lasso 把小权重直接压到零。哪个预测最好取决于数据量和真实模型的形状。",
  },
  mechanism: [
    { en: "Each trial draws one train/test split. All three estimators are fitted to that same split, so differences come from the estimator, not from luck of the draw.", zh: "每次试验抽取一个训练/测试划分，三个估计器都在同一划分上拟合，差异来自估计器而不是抽样运气。" },
    { en: "The true weight vector is sparse: only a few features matter. Lasso's ℓ₁ penalty can recover that support; ridge cannot set weights exactly to zero.", zh: "真实权重是稀疏的：只有少数特征有用。Lasso 的 ℓ₁ 惩罚可能恢复支撑集；Ridge 无法把权重精确置零。" },
    { en: "λ is a penalty weight, not a constraint radius. A larger λ corresponds to a smaller constraint region, but the mapping depends on the data.", zh: "λ 是惩罚权重，不是约束半径。λ 越大对应的约束区域越小，但对应关系依赖数据。" },
  ],
  math: [
    { title: { en: "Objectives (intercept not penalised)", zh: "目标函数（截距不惩罚）" }, tex: "\\hat w_{\\text{ridge}} = \\arg\\min_w \\tfrac12\\|y - b - Xw\\|^2 + \\tfrac{\\lambda}{2}\\|w\\|_2^2 \\qquad \\hat w_{\\text{lasso}} = \\arg\\min_w \\tfrac12\\|y - b - Xw\\|^2 + \\lambda\\|w\\|_1" },
    { title: { en: "Guarantee: training error ordering", zh: "保证：训练误差的大小关系" }, tex: "\\text{train MSE}(\\hat w_{\\text{OLS}}) \\le \\text{train MSE}(\\hat w_{\\lambda}) \\ \\text{for every } \\lambda \\ge 0", text: { en: "OLS minimises training error by definition. No such ordering holds for test error.", zh: "OLS 按定义最小化训练误差；测试误差没有这样的保证。" } },
  ],
  code: [
    {
      title: { en: "Identical splits in scikit-learn (illustrative)", zh: "scikit-learn 中的相同划分（示意）" },
      python: `from sklearn.linear_model import LinearRegression, Ridge, Lasso
rows = []
for trial in range(trials):
    Xtr, ytr, Xte, yte = make_split(rng)          # one split per trial
    for name, model in [("ols", LinearRegression()),
                        ("ridge", Ridge(alpha=lam_r)),
                        ("lasso", Lasso(alpha=lam_l / len(ytr)))]:  # sklearn scales by 1/n
        model.fit(Xtr, ytr)
        rows.append((trial, name, mse(yte, model.predict(Xte))))`,
    },
  ],
  experiment: [
    { kind: "predict", prompt: { en: "Increase n_train to 200 with 20 features. Which estimator wins now?", zh: "把训练样本增加到 200（20 个特征），现在谁赢？" }, answer: { en: "The gap shrinks: with plenty of data OLS's variance is small, so the bias added by the penalty buys little.", zh: "差距缩小：数据充足时 OLS 方差很小，惩罚带来的偏差换不来多少收益。" } },
    { kind: "conditions", prompt: { en: "Set the true sparsity equal to the number of features. Does lasso keep its advantage?", zh: "把真实非零个数设为特征数，Lasso 还有优势吗？" }, answer: { en: "Usually not: every feature matters, so zeroing some of them adds bias. Ridge tends to do better on dense truths.", zh: "通常没有：每个特征都有用，置零会引入偏差。真实模型稠密时 Ridge 往往更好。" } },
    { kind: "falsify", prompt: { en: "Can a single run prove that lasso is better than ridge?", zh: "一次运行能证明 Lasso 比 Ridge 好吗？" }, answer: { en: "No. One run is an observation. Even many trials give an empirical finding for this data-generating process, not a general theorem.", zh: "不能。一次运行只是观察；即使多次试验，也只是该数据生成过程下的经验发现，而非一般定理。" } },
  ],
};
