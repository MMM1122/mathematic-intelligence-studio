import type { LearningContent } from "@/components/learning/types";

export const gradientDescentContent: LearningContent = {
  intuition: {
    en: "Stand on a foggy hillside. You cannot see the valley, but you can feel which way the ground slopes under your feet. Step against the slope, feel again, repeat. How far you step at each moment decides whether you glide down, zig-zag across the valley, or are flung out of it.",
    zh: "站在雾中的山坡上，看不见谷底，但能感觉脚下哪个方向在下坡。逆着坡度迈一步，再感受，再迈步。每一步迈多远，决定了你是平稳下山、在山谷两侧来回震荡，还是被甩出山谷。",
  },
  mechanism: [
    { en: "Evaluate the gradient $\\nabla L(w_t)$ at the current point. It points uphill, perpendicular to the contour line through $w_t$ (red arrow).", zh: "在当前位置计算梯度 $\\nabla L(w_t)$，它指向上坡，并垂直于经过 $w_t$ 的等高线（红色箭头）。" },
    { en: "Scale it by the learning rate and flip its sign: the proposed step is $-\\eta\\nabla L(w_t)$ (gold arrow, drawn at true scale).", zh: "乘以学习率并取反：更新步长为 $-\\eta\\nabla L(w_t)$（金色箭头，按真实比例绘制）。" },
    { en: "Move: $w_{t+1} = w_t - \\eta\\nabla L(w_t)$. With momentum, the step also carries a fraction $\\beta$ of the previous step.", zh: "移动：$w_{t+1} = w_t - \\eta\\nabla L(w_t)$。若使用动量，步长还包含上一步的 $\\beta$ 倍。" },
    { en: "Re-evaluate $L$ and $\\|\\nabla L\\|$. Stop when the gradient is tiny (a stationary point — minimum or saddle), when values explode (divergence), or when the iteration budget is spent.", zh: "重新计算 $L$ 与 $\\|\\nabla L\\|$。当梯度很小（驻点：极小值或鞍点）、数值爆炸（发散）或迭代次数用完时停止。" },
  ],
  math: [
    { title: { en: "Update rule", zh: "更新规则" }, tex: "w^{(t+1)} = w^{(t)} - \\eta\\,\\nabla L\\big(w^{(t)}\\big),\\qquad w\\in\\mathbb{R}^2,\\ \\nabla L(w)\\in\\mathbb{R}^2,\\ \\eta>0" },
    {
      title: { en: "Why it decreases L for small η (first-order Taylor)", zh: "为什么小步长会让 L 下降（一阶泰勒）" },
      tex: "L(w - \\eta g) = L(w) - \\eta\\,\\|g\\|^2 + O(\\eta^2),\\qquad g=\\nabla L(w)",
      text: { en: "For small enough η the linear term dominates, so the loss decreases whenever $g \\neq 0$. The $O(\\eta^2)$ term, governed by curvature (the Hessian), is what eventually causes overshooting.", zh: "η 足够小时线性项占主导，只要 $g\\neq 0$ 损失就会下降。由曲率（Hessian）决定的 $O(\\eta^2)$ 项最终导致越过最优点。" },
    },
    {
      title: { en: "Exact analysis on a positive-definite quadratic", zh: "正定二次函数上的精确分析" },
      tex: "L(w) = \\tfrac12 (w-w^*)^\\top H (w-w^*),\\quad H = Q\\Lambda Q^\\top \\succ 0 \\;\\Rightarrow\\; e^{(t+1)} = (I-\\eta H)\\,e^{(t)}",
      text: {
        en: "In the eigenbasis of $H$ each coordinate of the error is multiplied by $(1-\\eta\\lambda_i)$ every step. Fixed-step GD converges for every start iff $|1-\\eta\\lambda_i|<1$ for all $i$, i.e. $0<\\eta<2/\\lambda_{\\max}$. If $\\eta\\lambda_i>1$ that coordinate flips sign each step (oscillation); if $\\eta>2/\\lambda_{\\max}$ it grows (divergence). The worst-case rate is minimised by $\\eta^*=2/(\\lambda_{\\min}+\\lambda_{\\max})$, giving factor $(\\kappa-1)/(\\kappa+1)$ with $\\kappa=\\lambda_{\\max}/\\lambda_{\\min}$.",
        zh: "在 $H$ 的特征基下，误差的每个分量每步乘以 $(1-\\eta\\lambda_i)$。固定步长 GD 对任意初值收敛当且仅当所有 $|1-\\eta\\lambda_i|<1$，即 $0<\\eta<2/\\lambda_{\\max}$。若 $\\eta\\lambda_i>1$，该分量每步变号（震荡）；若 $\\eta>2/\\lambda_{\\max}$，则发散。最优固定步长 $\\eta^*=2/(\\lambda_{\\min}+\\lambda_{\\max})$，收敛因子为 $(\\kappa-1)/(\\kappa+1)$。",
      },
    },
    {
      title: { en: "This condition is not universal", zh: "该条件并不普适" },
      text: {
        en: "For non-quadratic functions the Hessian changes from point to point. The bound $\\eta<2/\\lambda_{\\max}$ is then only a local heuristic (using the local Hessian). For an $L$-smooth function (gradient Lipschitz with constant $L_s$), $\\eta\\le 1/L_s$ guarantees monotone decrease, but not convergence to a global minimum unless the function is also convex.",
        zh: "对非二次函数，Hessian 随位置变化，$\\eta<2/\\lambda_{\\max}$ 只是基于局部 Hessian 的经验判断。对 $L_s$-光滑函数，$\\eta\\le 1/L_s$ 保证函数值单调下降，但除非函数是凸的，否则不保证收敛到全局最小。",
      },
    },
    {
      title: { en: "Stationary points and saddles", zh: "驻点与鞍点" },
      tex: "\\nabla L(w)=0:\\quad H\\succ 0 \\Rightarrow \\text{local min},\\quad H \\text{ indefinite} \\Rightarrow \\text{saddle}",
      text: { en: "At a saddle the gradient vanishes, so GD started exactly there never moves. Started nearby, it escapes along the negative-curvature direction — but slowly, because the gradient is small near the saddle.", zh: "在鞍点梯度为零，恰好从鞍点出发的 GD 不会移动；从附近出发时会沿负曲率方向逃离，但由于梯度很小，逃离很慢。" },
    },
    {
      title: { en: "Heavy-ball momentum", zh: "重球动量法" },
      tex: "v^{(t+1)} = \\beta v^{(t)} - \\eta\\nabla L(w^{(t)}),\\qquad w^{(t+1)} = w^{(t)} + v^{(t+1)},\\qquad 0\\le\\beta<1",
    },
  ],
  code: [
    {
      title: { en: "Gradient descent in NumPy", zh: "NumPy 实现梯度下降" },
      python: `import numpy as np

H = np.array([[1.0, 0.0],
              [0.0, 10.0]])        # Hessian of L(w) = 0.5 * w^T H w

def loss(w):
    return 0.5 * w @ H @ w          # scalar

def grad(w):
    return H @ w                    # shape (2,)

w = np.array([2.6, 1.2])            # w0, shape (2,)
eta = 0.15                          # learning rate
lam_max = np.linalg.eigvalsh(H).max()
print("stable iff eta < 2/lam_max =", 2 / lam_max)

history = [loss(w)]
for t in range(100):
    g = grad(w)                     # 1. gradient at current point
    w = w - eta * g                 # 2. step against the gradient
    history.append(loss(w))
    if np.linalg.norm(g) < 1e-6:
        break`,
      mapping: [
        { math: "\\nabla L(w) = Hw", code: "H @ w", geometry: { en: "normal to the contour ellipse", zh: "等高线椭圆的法向量" } },
        { math: "-\\eta\\nabla L", code: "- eta * g", geometry: { en: "gold step arrow", zh: "金色步长箭头" } },
        { math: "\\lambda_{\\max}(H)", code: "np.linalg.eigvalsh(H).max()", geometry: { en: "steepest curvature direction", zh: "最陡曲率方向" } },
      ],
    },
    {
      title: { en: "Finite-difference gradient check", zh: "有限差分梯度检验" },
      python: `def numerical_grad(f, w, h=1e-6):
    g = np.zeros_like(w)
    for i in range(len(w)):
        e = np.zeros_like(w); e[i] = h
        g[i] = (f(w + e) - f(w - e)) / (2 * h)   # central difference, O(h^2) error
    return g

assert np.allclose(grad(w), numerical_grad(loss, w), atol=1e-5)`,
    },
  ],
  experiment: [
    {
      kind: "predict",
      prompt: { en: "Anisotropic quadratic with κ = 10: the Hessian is diag(1, 10). Predict what happens at η = 0.19 and at η = 0.21 before running.", zh: "κ=10 的各向异性二次函数，Hessian 为 diag(1,10)。运行前先预测 η=0.19 与 η=0.21 时会发生什么。" },
      answer: { en: "λmax = 10, so the threshold is 2/λmax = 0.2. At 0.19 the steep coordinate is multiplied by 1 − 1.9 = −0.9 each step: it oscillates but shrinks. At 0.21 the factor is −1.1: the oscillation grows and the run diverges. The flat direction converges slowly in both cases (factor 0.81 and 0.79).", zh: "λmax=10，阈值 2/λmax=0.2。η=0.19 时陡峭方向每步乘以 −0.9：震荡但收缩；η=0.21 时因子为 −1.1，震荡增大并发散。平坦方向两种情况都收敛得很慢（因子 0.81 与 0.79）。" },
    },
    {
      kind: "what-if",
      prompt: { en: "What happens if you increase κ while keeping η at its optimal value 2/(1+κ)?", zh: "如果增大 κ，同时把 η 保持在最优值 2/(1+κ)，会怎样？" },
      answer: { en: "The contraction factor (κ−1)/(κ+1) approaches 1, so the number of iterations grows roughly linearly with κ. Ill-conditioning, not the size of the valley, makes GD slow.", zh: "收缩因子 (κ−1)/(κ+1) 趋近 1，迭代次数大约随 κ 线性增长。导致 GD 变慢的是病态条件，而不是山谷大小。" },
    },
    {
      kind: "failure",
      prompt: { en: "On the saddle objective, start at (2.5, 0). Why does GD converge to the saddle point instead of a minimum?", zh: "在鞍点目标上从 (2.5, 0) 出发，为什么 GD 收敛到鞍点而不是极小值？" },
      answer: { en: "On the line w₂ = 0 the gradient's second component is exactly 0, so the iterates never leave that line, and along it the function is a convex bowl with minimum at the saddle. Any tiny perturbation in w₂ grows like (1 + ηc)ᵗ and eventually escapes — try (2.5, 0.001).", zh: "在 w₂=0 上梯度的第二个分量恰好为 0，迭代点永远不会离开这条线，而沿这条线函数是以鞍点为最小值的凸碗。w₂ 的任何微小扰动都会按 (1+ηc)ᵗ 增长并最终逃离——试试 (2.5, 0.001)。" },
    },
    {
      kind: "conditions",
      prompt: { en: "On the non-convex objective, which local minimum you reach depends on what? Test three starting points and two learning rates.", zh: "在非凸目标上，到达哪个局部极小值取决于什么？试三个起点和两个学习率。" },
      answer: { en: "On the basin of attraction containing the start — and, for large η, on the step size too, because big steps can jump across basins. GD gives no guarantee of reaching the global minimum on non-convex functions.", zh: "取决于起点所在的吸引域；当 η 较大时还取决于步长，因为大步长可以跨越吸引域。对非凸函数，GD 不保证到达全局最小值。" },
    },
    {
      kind: "falsify",
      prompt: { en: "Claim: 'momentum always converges faster than plain GD.' What observation would contradict it?", zh: "论断：“动量法总是比普通 GD 收敛更快。”什么观察会推翻它？" },
      answer: { en: "Any run with the same η where momentum needs more iterations or diverges — e.g. the isotropic quadratic with η = 1/a (plain GD hits the minimum in one step) and β = 0.9. A single counter-example refutes an 'always' claim. Compare systematically in the Research Playground.", zh: "在相同 η 下动量法需要更多迭代或发散的任何一次运行——例如各向同性二次函数，η=1/a（普通 GD 一步到达最小值），β=0.9。一个反例即可推翻“总是”类论断。可在研究实验场中系统比较。" },
    },
  ],
};
