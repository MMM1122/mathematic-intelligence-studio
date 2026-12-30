import type { LearningContent } from "@/components/learning/types";

export const classificationContent: LearningContent = {
  intuition: {
    en: "A classifier splits the plane into regions, one per label. Every method here draws that split differently: neighbours vote, a line is tilted by likelihood, a tree cuts along axes, a generative model compares two bell curves, a margin pushes the boundary away from both classes.",
    zh: "分类器把平面划分为若干区域，每个区域对应一个标签。这里的方法用不同方式画出这条边界：近邻投票、按似然倾斜一条直线、决策树沿坐标轴切分、生成模型比较两个钟形曲线、间隔把边界推离两类数据。",
  },
  mechanism: [
    { en: "k-NN stores the training set and predicts the majority label among the $k$ closest points. Small $k$ gives jagged regions (low bias, high variance); large $k$ smooths them.", zh: "k-NN 记住训练集，用最近 $k$ 个点的多数标签预测。$k$ 小时区域破碎（低偏差高方差），$k$ 大时更平滑。" },
    { en: "Logistic regression models $P(y=1\\mid x) = \\sigma(w^\\top\\phi(x))$ and minimises the negative log-likelihood by gradient descent. With a non-linear feature map $\\phi$ the boundary can curve while the model stays linear in $w$.", zh: "逻辑回归建模 $P(y=1\\mid x) = \\sigma(w^\\top\\phi(x))$，用梯度下降最小化负对数似然。使用非线性特征映射 $\\phi$ 时，边界可以弯曲，而模型对 $w$ 仍是线性的。" },
    { en: "A decision tree greedily chooses the axis-aligned split with the largest drop in impurity (Gini or entropy), then recurses.", zh: "决策树贪心地选择使不纯度（Gini 或熵）下降最多的轴对齐划分，然后递归。" },
    { en: "Gaussian naive Bayes fits one Gaussian per feature per class and assumes the features are independent given the class; Bayes' rule turns these densities into $P(y\\mid x)$.", zh: "高斯朴素贝叶斯对每类每个特征拟合一个高斯，并假设给定类别时特征相互独立；贝叶斯公式把这些密度变成 $P(y\\mid x)$。" },
    { en: "A linear SVM minimises the hinge loss $\\max(0, 1 - \\tilde y\\, w^\\top\\phi(x))$ plus $\\tfrac{\\lambda}{2}w^\\top Dw$: only points inside the margin push on $w$.", zh: "线性 SVM 最小化 hinge 损失 $\\max(0, 1 - \\tilde y\\, w^\\top\\phi(x))$ 加 $\\tfrac{\\lambda}{2}w^\\top Dw$：只有间隔内的点会推动 $w$。" },
  ],
  math: [
    { title: { en: "Logistic loss and gradient", zh: "逻辑损失与梯度" }, tex: "L(w) = \\frac1n\\sum_i \\big[\\log(1+e^{z_i}) - y_i z_i\\big] + \\tfrac{\\lambda}{2}w^\\top Dw,\\quad z_i = w^\\top\\phi(x_i),\\qquad \\nabla L = \\frac1n\\sum_i (\\sigma(z_i) - y_i)\\,\\phi(x_i) + \\lambda Dw", text: { en: "Convex in w, so gradient descent with a small enough step converges to the global minimum. On perfectly separable data with λ = 0 there is no finite minimiser: ‖w‖ grows without bound.", zh: "对 w 是凸的，步长足够小时梯度下降收敛到全局最小。若数据完全可分且 λ = 0，则不存在有限的最小值点：‖w‖ 会无限增大。" } },
    { title: { en: "Hinge loss (labels ỹ ∈ {−1, +1})", zh: "Hinge 损失（标签 ỹ ∈ {−1, +1}）" }, tex: "L(w) = \\frac1n\\sum_i \\max(0,\\,1 - \\tilde y_i\\, w^\\top\\phi(x_i)) + \\tfrac{\\lambda}{2}w^\\top Dw", text: { en: "Convex but not differentiable at the kink; the lab uses a subgradient, so the loss curve need not decrease monotonically.", zh: "凸但在拐点不可微；本实验使用次梯度，所以损失曲线不一定单调下降。" } },
    { title: { en: "Information gain", zh: "信息增益" }, tex: "\\text{gain} = H(\\text{parent}) - \\frac{n_L}{n}H(L) - \\frac{n_R}{n}H(R),\\qquad H_{\\text{Gini}}(p) = 2p(1-p),\\ H_{\\text{ent}}(p) = -p\\log_2 p - (1-p)\\log_2(1-p)" },
    { title: { en: "Naive Bayes posterior", zh: "朴素贝叶斯后验" }, tex: "P(y\\mid x) \\propto P(y)\\prod_j \\mathcal N(x_j;\\ \\mu_{yj}, \\sigma^2_{yj})" },
    {title:{en:"Chain rule · mean loss",zh:"链式法则 · 平均损失"},tex:"F\\in\\mathbb R^{n\\times(d+1)},\\quad D=\\mathrm{diag}(0,1,\\dots,1),\\quad z=Fw,\\quad p=\\sigma(z),\\quad \\nabla L=F^\\top(p-y)/n+\\lambda Dw",text:{en:"The first column of F is one. D excludes the intercept in both objectives. Differentiating softplus gives σ, so each logit contributes pᵢ−yᵢ. The transpose sums each feature’s contributions across rows. Divide once for the mean. With summed loss use nλ for the same trade-off.",zh:"F 首列为 1。两个目标的 D 都排除截距。softplus 求导得到 σ，因此每个得分贡献 pᵢ−yᵢ。转置沿样本轴汇总各特征贡献，求平均只除一次。改用求和时用 nλ 保持同一权衡。"}},
    {title:{en:"Curvature of the smooth logistic loss",zh:"光滑逻辑损失的曲率"},tex:"H=F^\\top\\mathrm{diag}(p_i(1-p_i))F/n+\\lambda D",text:{en:"Differentiate σ again. H is (d+1) square. Each quadratic form is a weighted sum of squares with nonnegative weights for λ≥0. Rank loss can prevent strict positivity. A hinge kink has no such derivative.",zh:"再对 σ 求导。H 为 d+1 阶方阵。λ≥0 时二次型为非负加权平方和，秩亏时不保证正定。hinge 拐点不可如此求导。"}},
  ],
  code: [
    {
      title: { en: "Logistic regression by gradient descent (illustrative)", zh: "梯度下降训练逻辑回归（示意）" },
      python: `Phi = feature_map(X)                 # n × d, first column = 1
w = np.zeros(Phi.shape[1])
for t in range(T):
    p = 1 / (1 + np.exp(-Phi @ w))   # σ(z)
    grad = Phi.T @ (p - y) / n
    grad[1:] += lam * w[1:]          # bias not penalised
    w -= eta * grad`,
      mapping: [
        { math: "\\sigma(w^\\top\\phi(x_i))", code: "1 / (1 + np.exp(-Phi @ w))" },
        { math: "\\frac1n\\sum_i(\\sigma(z_i)-y_i)\\phi(x_i)", code: "Phi.T @ (p - y) / n" },
      ],
    },
    {
      title: { en: "k-NN prediction (illustrative)", zh: "k-NN 预测（示意）" },
      python: `d = np.sum((X_train - x) ** 2, axis=1)
nearest = np.argsort(d)[:k]
p1 = y_train[nearest].mean()        # fraction of neighbours with label 1
y_hat = int(p1 >= 0.5)`,
    },
  ],
  experiment: [
    { kind: "predict", prompt: { en: "On 'moons', set k = 1 and then k = 51. Predict which has the higher training accuracy and which has the higher test accuracy.", zh: "在 moons 上把 k 从 1 调到 51。预测哪个训练准确率高、哪个测试准确率高。" }, answer: { en: "k = 1 always scores 100% on training data (each point is its own neighbour) but usually tests worse than a moderate k. Very large k underfits.", zh: "k = 1 的训练准确率总是 100%（每个点是自己的近邻），但测试表现通常不如适中的 k；k 过大会欠拟合。" } },
    { kind: "failure", prompt: { en: "Fit logistic regression with a linear feature map on 'circles'. Why does it fail?", zh: "在 circles 上用线性特征映射拟合逻辑回归，为什么会失败？" }, answer: { en: "A linear boundary cannot separate a ring from its centre. Switch to the quadratic map: x₁² + x₂² is a feature, so a circle becomes a linear boundary in feature space.", zh: "直线无法把圆环与圆心分开。换成二次映射：x₁² + x₂² 成为特征，圆在特征空间中就是线性边界。" } },
    { kind: "conditions", prompt: { en: "When is naive Bayes' independence assumption harmless here?", zh: "这里朴素贝叶斯的独立性假设何时无害？" }, answer: { en: "When each class is roughly an axis-aligned blob. On XOR or moons the class-conditional densities are not products of 1-D Gaussians, and the boundary shows it.", zh: "当每一类大致是轴对齐的团块时。在 XOR 或 moons 上，类条件密度不是一维高斯的乘积，边界会反映出这一点。" } },
    { kind: "falsify", prompt: { en: "Claim: 'a deeper tree always generalises better.' How would you refute it here?", zh: "命题：“更深的树总是泛化更好。”如何在这里反驳？" }, answer: { en: "Raise the noise, set depth to the maximum and min-leaf to 1: training accuracy reaches 100% while test accuracy drops below a shallower tree.", zh: "提高噪声，把深度调到最大、最小叶子数设为 1：训练准确率达到 100%，测试准确率却低于较浅的树。" } },
  ],
};
