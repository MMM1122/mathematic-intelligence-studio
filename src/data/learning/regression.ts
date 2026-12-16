import type { LearningContent } from "@/components/learning/types";

export const regressionContent: LearningContent = {
  intuition: {
    en: "Draw a curve through noisy points. A stiff curve misses the pattern; a very flexible one chases every wiggle of the noise. The training points cannot tell you which is better — only points the model has never seen can.",
    zh: "在带噪声的点之间画一条曲线。太僵硬的曲线抓不住规律，太灵活的曲线追逐噪声的每一次抖动。训练点无法告诉你哪条更好——只有模型从未见过的点可以。",
  },
  mechanism: [
    { en: "Each training point has a residual $r_i = \\hat y_i - y_i$ (vertical segment). Squaring makes every residual a square whose area is $r_i^2$.", zh: "每个训练点都有残差 $r_i = \\hat y_i - y_i$（竖直线段）。平方后每个残差对应面积为 $r_i^2$ 的正方形。" },
    { en: "Least squares chooses the parameters that make the total area $\\sum_i r_i^2$ as small as possible.", zh: "最小二乘选择使总面积 $\\sum_i r_i^2$ 最小的参数。" },
    { en: "A polynomial of degree p is still linear in its parameters: build features $[1, x, x^2, \\dots, x^p]$, then solve an ordinary least-squares problem.", zh: "p 次多项式对参数仍是线性的：构造特征 $[1, x, x^2, \\dots, x^p]$，然后求解普通最小二乘。" },
    { en: "Increase p: training error can only go down (the models are nested). Test error first falls, then rises once the curve starts fitting noise.", zh: "增大 p：训练误差只会下降（模型是嵌套的）。测试误差先降后升，因为曲线开始拟合噪声。" },
  ],
  math: [
    { title: { en: "Model and objective", zh: "模型与目标" }, tex: "\\hat y = Xw,\\quad X\\in\\mathbb{R}^{n\\times(p+1)},\\ X_{ij} = u_i^{\\,j},\\ u_i = \\tfrac{x_i - c}{h},\\qquad f(w) = \\tfrac12\\|Xw - y\\|_2^2" },
    {
      title: { en: "Normal equations (derivation)", zh: "正规方程（推导）" },
      tex: "\\nabla f(w) = X^\\top(Xw - y) = 0 \\;\\Longrightarrow\\; X^\\top X\\,w = X^\\top y",
      text: { en: "Expand $f(w) = \\tfrac12 w^\\top X^\\top X w - w^\\top X^\\top y + \\tfrac12 y^\\top y$; the Hessian $X^\\top X$ is positive semidefinite, so $f$ is convex and every stationary point is a global minimum. It is unique iff $X$ has full column rank.", zh: "展开 $f(w)$，其 Hessian $X^\\top X$ 半正定，因此 $f$ 是凸函数，任何驻点都是全局最小值；当 $X$ 列满秩时唯一。" },
    },
    {
      title: { en: "Geometry: projection", zh: "几何：投影" },
      tex: "X^\\top(y - Xw^*) = 0 \\iff y - \\hat y \\perp \\operatorname{col}(X)",
      text: { en: "The fitted values are the orthogonal projection of $y$ onto the column space of $X$.", zh: "拟合值是 $y$ 在 $X$ 的列空间上的正交投影。" },
    },
    {
      title: { en: "How the studio solves it (numerical stability)", zh: "本工作室如何求解（数值稳定性）" },
      tex: "X = QR \\;\\Rightarrow\\; Rw = Q^\\top y",
      text: { en: "Forming $X^\\top X$ squares the condition number, so we never invert it. We use Householder QR and back-substitution; if $X$ is numerically rank deficient (e.g. degree ≥ number of distinct x values) we fall back to the SVD minimum-norm solution. Inputs are scaled to $[-1,1]$ before building powers.", zh: "构造 $X^\\top X$ 会使条件数平方，因此我们从不求逆。使用 Householder QR 与回代；若 $X$ 数值秩亏（如次数 ≥ 不同 x 值个数），退回 SVD 最小范数解。构造幂次前先把输入缩放到 $[-1,1]$。" },
    },
    {
      title: { en: "Bias–variance decomposition (needs many datasets)", zh: "偏差-方差分解（需要多个数据集）" },
      tex: "\\mathbb{E}_{\\mathcal D,\\varepsilon}\\big[(\\hat f_{\\mathcal D}(x) - y)^2\\big] = \\underbrace{(\\bar f(x) - f(x))^2}_{\\text{bias}^2} + \\underbrace{\\mathbb{E}_{\\mathcal D}[(\\hat f_{\\mathcal D}(x) - \\bar f(x))^2]}_{\\text{variance}} + \\sigma^2",
      text: { en: "Here $\\bar f(x) = \\mathbb E_{\\mathcal D}[\\hat f_{\\mathcal D}(x)]$ averages over random training sets. A single fitted curve cannot measure bias or variance; the demonstration below estimates them by fitting many independently sampled datasets.", zh: "其中 $\\bar f(x)$ 是对随机训练集的平均。单条拟合曲线无法度量偏差或方差；下方演示通过拟合许多独立采样的数据集来估计它们。" },
    },
  ],
  code: [
    {
      title: { en: "Polynomial least squares with a stable solver", zh: "使用稳定求解器的多项式最小二乘" },
      python: `import numpy as np

rng = np.random.default_rng(0)
x = rng.uniform(-3, 3, size=20)
y = np.sin(1.5 * x) + rng.normal(0, 0.3, size=20)

def features(x, p, c=0.0, h=3.0):
    u = (x - c) / h                        # scale to [-1, 1] for conditioning
    return np.vander(u, p + 1, increasing=True)   # (n, p+1): 1, u, u^2, ...

p = 5
X = features(x, p)
w, *_ = np.linalg.lstsq(X, y, rcond=None)  # SVD-based, never inverts X^T X
# or: Q, R = np.linalg.qr(X); w = np.linalg.solve(R, Q.T @ y)

residuals = X @ w - y
print("training MSE", np.mean(residuals ** 2))`,
      mapping: [
        { math: "X_{ij} = u_i^j", code: "np.vander(u, p+1, increasing=True)", geometry: { en: "feature map", zh: "特征映射" } },
        { math: "\\min_w \\|Xw-y\\|^2", code: "np.linalg.lstsq(X, y)", geometry: { en: "project y onto col(X)", zh: "把 y 投影到 col(X)" } },
        { math: "r = Xw - y", code: "X @ w - y", geometry: { en: "vertical residual segments", zh: "竖直残差线段" } },
      ],
    },
    {
      title: { en: "Bias and variance by simulation", zh: "用模拟估计偏差与方差" },
      python: `grid = np.linspace(-3, 3, 60)
preds = []
for trial in range(200):                     # many independent training sets
    xs = rng.uniform(-3, 3, 20)
    ys = np.sin(1.5 * xs) + rng.normal(0, 0.3, 20)
    w, *_ = np.linalg.lstsq(features(xs, p), ys, rcond=None)
    preds.append(features(grid, p) @ w)
preds = np.array(preds)                      # (200, 60)
bias2 = np.mean((preds.mean(0) - np.sin(1.5 * grid)) ** 2)
variance = np.mean(preds.var(0))`,
    },
  ],
  experiment: [
    { kind: "predict", prompt: { en: "With 12 training points, predict the training error at degree 11. What will the test error look like?", zh: "有 12 个训练点时，预测 11 次多项式的训练误差。测试误差会怎样？" }, answer: { en: "Training error ≈ 0: a degree-11 polynomial has 12 parameters and can interpolate 12 points with distinct x. Test error is typically enormous because the curve oscillates wildly between points (especially near the edges).", zh: "训练误差 ≈ 0：11 次多项式有 12 个参数，可以插值 12 个 x 不同的点。测试误差通常巨大，因为曲线在点之间（尤其边缘）剧烈振荡。" } },
    { kind: "what-if", prompt: { en: "What happens to the best degree (lowest test error) if you double the training size? If you double the noise?", zh: "若训练样本翻倍，最佳次数（测试误差最低）会怎样？若噪声翻倍呢？" }, answer: { en: "More data typically lets more flexible models generalise (variance shrinks), so the best degree tends to increase. More noise raises variance, so the best degree tends to decrease. These are tendencies — verify with several seeds.", zh: "更多数据通常让更灵活的模型也能泛化（方差减小），最佳次数趋于增大；更多噪声使方差增大，最佳次数趋于减小。这只是趋势——请用多个种子验证。" } },
    { kind: "failure", prompt: { en: "Switch to gradient descent with degree 9 and 300 iterations. Why is its fit worse than QR even on the training set?", zh: "切换到梯度下降，次数 9、迭代 300 次。为什么它在训练集上也比 QR 差？" }, answer: { en: "XᵀX for high-degree features is ill-conditioned: some directions have tiny curvature, so GD makes little progress there (see the Optimization Landscape). QR solves the problem directly.", zh: "高次特征的 XᵀX 病态：某些方向曲率极小，GD 在这些方向进展缓慢（参见优化地形实验）。QR 直接求解。" } },
    { kind: "falsify", prompt: { en: "Claim: 'the degree with the lowest test error on this one split is the truly best degree.' What evidence would contradict it?", zh: "论断：“这一次划分上测试误差最低的次数就是真正最佳的次数。”什么证据会推翻它？" }, answer: { en: "Change the seed: if the best degree changes, the single split was a noisy estimate. The bias–variance study (averaging over many datasets) or cross-validation gives a more reliable comparison.", zh: "更换种子：如果最佳次数改变，说明单次划分只是带噪声的估计。偏差-方差研究（对多数据集平均）或交叉验证给出更可靠的比较。" } },
  ],
};
