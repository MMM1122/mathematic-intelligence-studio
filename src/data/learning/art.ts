import type { LearningContent } from "@/components/learning/types";

export const fourierContent: LearningContent = {
  intuition: { en: "Put a circle on the rim of a circle on the rim of a circle… each turning at its own whole-number speed. With enough of them, the tip of the last arm can trace any closed drawing.", zh: "在圆的边缘放一个圆，再在其边缘放一个圆……每个以自己的整数速度旋转。足够多时，最后一根臂的尖端能描出任意闭合图形。" },
  mechanism: [
    { en: "Sample the drawing as N complex numbers $z_n = x_n + i y_n$, equally spaced along its length.", zh: "把图形按弧长等距采样为 N 个复数 $z_n$。" },
    { en: "The discrete Fourier transform gives one coefficient $c_k$ per frequency: its modulus is a circle's radius, its argument the starting angle.", zh: "离散傅里叶变换为每个频率给出一个系数 $c_k$：模为圆半径，辐角为初始角。" },
    { en: "Sort circles by radius and chain them; circle k rotates k times per period.", zh: "按半径排序并串联；第 k 个圆每周期转 k 圈。" },
    { en: "Keeping only the largest K circles gives the best K-term approximation in the least-squares sense over the samples.", zh: "只保留最大的 K 个圆，即在采样点上的最小二乘意义下的最佳 K 项近似。" },
  ],
  math: [
    { title: { en: "DFT and its inverse", zh: "DFT 与逆变换" }, tex: "c_k = \\frac1N\\sum_{n=0}^{N-1} z_n e^{-2\\pi i kn/N},\\qquad z(t) = \\sum_k c_k e^{2\\pi i k t}" },
    { title: { en: "Square wave", zh: "方波" }, tex: "\\operatorname{sq}(x) = \\frac4\\pi\\sum_{k\\text{ odd}} \\frac{\\sin kx}{k}", text: { en: "Partial sums overshoot near the jump by about 9% no matter how many terms are used (Gibbs phenomenon); the overshoot narrows but does not shrink.", zh: "部分和在跳变附近约过冲 9%，无论取多少项（吉布斯现象）；过冲区变窄但幅度不减。" } },
    { title: { en: "Parseval", zh: "帕塞瓦尔定理" }, tex: "\\frac1N\\sum_n |z_n|^2 = \\sum_k |c_k|^2" },
  ],
  code: [{ title: { en: "Epicycles from a drawing", zh: "由图形得到本轮" }, python: `import numpy as np
z = x + 1j * y                      # (N,) closed path, equally spaced
c = np.fft.fft(z) / len(z)          # c_k
k = np.fft.fftfreq(len(z), 1 / len(z))
order = np.argsort(-np.abs(c))      # largest circles first
t = np.linspace(0, 1, 500)
K = 20
approx = sum(c[j] * np.exp(2j * np.pi * k[j] * t) for j in order[:K])` }],
  experiment: [
    { kind: "predict", prompt: { en: "How many circles does the square need before its corners look sharp?", zh: "正方形需要多少个圆，角看起来才尖锐？" }, answer: { en: "Many: corners need high frequencies, and convergence near them is slow; ringing persists (Gibbs).", zh: "很多：角需要高频，附近收敛慢，振铃一直存在（吉布斯）。" } },
    { kind: "what-if", prompt: { en: "What if you draw the same shape in the opposite direction?", zh: "如果反方向画同一个图形会怎样？" }, answer: { en: "Frequencies flip sign (k → −k): the circles spin the other way, but the radii are the same.", zh: "频率变号（k → −k）：圆反向旋转，但半径相同。" } },
  ],
};

export const lissajousContent: LearningContent = {
  intuition: { en: "One point oscillates left–right, another up–down. Put them together and the frequency ratio becomes a shape.", zh: "一个点左右振动，另一个上下振动。合在一起，频率之比就变成了形状。" },
  mechanism: [
    { en: "$x(t) = A\\sin(at + \\delta)$ and $y(t) = B\\sin(bt)$ are independent oscillations.", zh: "$x(t)$ 与 $y(t)$ 是独立的振动。" },
    { en: "If $a/b$ is rational, the curve closes after a common period; otherwise it never closes and fills a rectangle densely.", zh: "若 $a/b$ 为有理数，曲线在公共周期后闭合；否则永不闭合并稠密填满矩形。" },
    { en: "The phase $\\delta$ morphs the figure; animating it makes the curve appear to rotate in 3D.", zh: "相位 $\\delta$ 使图形变形；对其做动画时曲线仿佛在三维旋转。" },
  ],
  math: [
    { title: { en: "Closure", zh: "闭合条件" }, tex: "\\frac ab = \\frac pq \\ (\\gcd(p,q)=1) \\Rightarrow \\text{period } T = \\frac{2\\pi q}{b} = \\frac{2\\pi p}{a}" },
    { title: { en: "Lobes", zh: "瓣数" }, text: { en: "For coprime integer frequencies a, b (and generic δ) the figure touches the vertical edges b times and the horizontal edges a times.", zh: "对于互素的整数频率 a、b（一般相位），图形触碰左右边 b 次、上下边 a 次。" } },
  ],
  code: [{ title: { en: "Lissajous in NumPy", zh: "NumPy 李萨如" }, python: `t = np.linspace(0, 2 * np.pi, 2000)
x = np.sin(a * t + delta)
y = np.sin(b * t)` }],
  experiment: [{ kind: "predict", prompt: { en: "Predict the shape for a = 1, b = 1, δ = π/2.", zh: "预测 a = 1, b = 1, δ = π/2 时的形状。" }, answer: { en: "A circle: x = cos t, y = sin t.", zh: "圆：x = cos t, y = sin t。" } }],
};

export const lorenzContent: LearningContent = {
  intuition: { en: "Three simple equations, no randomness — and yet two starting points a billionth apart end up in completely different places. Determinism does not mean predictability.", zh: "三个简单方程、没有随机性——但相差十亿分之一的两个起点最终会去往完全不同的地方。确定性不等于可预测性。" },
  mechanism: [
    { en: "Integrate the ODE with fourth-order Runge–Kutta using a fixed simulation step $\\Delta t$, independent of the frame rate.", zh: "用固定仿真步长 $\\Delta t$ 的四阶龙格-库塔积分，与帧率无关。" },
    { en: "Two trajectories start a tiny distance apart; their separation is plotted on a log scale.", zh: "两条轨迹起点相距极小；它们的距离以对数刻度绘制。" },
    { en: "The separation grows roughly exponentially (straight line on the log plot) until it saturates at the attractor's size.", zh: "距离大致指数增长（对数图上为直线），直到饱和于吸引子的尺度。" },
  ],
  math: [
    { title: { en: "System", zh: "方程组" }, tex: "\\dot x = \\sigma(y-x),\\quad \\dot y = x(\\rho - z) - y,\\quad \\dot z = xy - \\beta z" },
    { title: { en: "Sensitivity", zh: "敏感性" }, tex: "\\|\\delta(t)\\| \\approx \\|\\delta(0)\\|\\,e^{\\lambda_1 t},\\quad \\lambda_1 \\approx 0.9 \\text{ for } (\\sigma,\\rho,\\beta) = (10, 28, 8/3)", text: { en: "λ₁ is the largest Lyapunov exponent (a numerically estimated value from the literature, not computed here). The integration error of RK4 is O(Δt⁴) per unit time but is also amplified by chaos, so long-horizon trajectories are only statistically meaningful.", zh: "λ₁ 是最大李雅普诺夫指数（文献中的数值估计，未在此计算）。RK4 的误差同样会被混沌放大，因此长时间轨迹只在统计意义上有效。" } },
  ],
  code: [{ title: { en: "RK4 step", zh: "RK4 步" }, python: `def f(s, sigma=10, rho=28, beta=8/3):
    x, y, z = s
    return np.array([sigma*(y-x), x*(rho-z)-y, x*y-beta*z])

def rk4(s, dt):
    k1 = f(s); k2 = f(s + dt/2*k1); k3 = f(s + dt/2*k2); k4 = f(s + dt*k3)
    return s + dt/6*(k1 + 2*k2 + 2*k3 + k4)` }],
  experiment: [
    { kind: "conditions", prompt: { en: "Lower ρ below about 24.7. What happens to the trajectories?", zh: "把 ρ 降到约 24.7 以下，轨迹会怎样？" }, answer: { en: "Chaos disappears: trajectories eventually settle onto one of two fixed points (for ρ > 1). The exact threshold where the fixed points lose stability is ρ ≈ 24.74.", zh: "混沌消失：轨迹最终落到两个不动点之一（ρ > 1 时）。不动点失稳的阈值约为 ρ ≈ 24.74。" } },
    { kind: "falsify", prompt: { en: "Is the divergence caused by floating-point error? How would you test it?", zh: "发散是由浮点误差造成的吗？如何检验？" }, answer: { en: "Halve Δt and change the initial offset: divergence still grows at the same exponential rate, so it is a property of the dynamics, not of rounding.", zh: "减半 Δt 并改变初始偏移：发散仍以相同指数速率增长，说明这是动力学性质而非舍入误差。" } },
  ],
};

export const flowContent: LearningContent = {
  intuition: { en: "Imagine a breeze defined at every point of the plane. Drop thousands of seeds and let the wind carry them: their paths reveal the invisible field.", zh: "想象平面上每一点都有一阵微风。撒下成千上万颗种子，让风带走它们：它们的路径揭示了看不见的场。" },
  mechanism: [
    { en: "A vector field assigns $v(x, y)$ to each point.", zh: "向量场为每一点指定 $v(x, y)$。" },
    { en: "Each particle follows $\\dot p = v(p)$, integrated with explicit Euler steps of fixed size.", zh: "每个粒子满足 $\\dot p = v(p)$，用固定步长的显式欧拉法积分。" },
    { en: "Fading previous frames leaves trails: dense streams show where trajectories converge.", zh: "淡化之前的帧形成轨迹：密集流线显示轨迹汇聚处。" },
  ],
  math: [
    { title: { en: "Fields used", zh: "使用的场" }, tex: "\\text{vortex: } v = \\frac{(-y, x)}{r^2+\\epsilon} \\quad \\text{sink/source: } v = \\pm(x,y) \\quad \\text{gradient: } v = -\\nabla f" },
    { title: { en: "Integration", zh: "积分" }, tex: "p_{k+1} = p_k + \\Delta t\\, v(p_k)", text: { en: "Euler's method has O(Δt) global error — adequate for art, but it would make closed orbits of the vortex slowly spiral outward. That drift is a numerical artefact, not a property of the field.", zh: "欧拉法全局误差 O(Δt)——对艺术足够，但会使涡旋的闭合轨道缓慢向外螺旋。这种漂移是数值伪影，不是场的性质。" } },
  ],
  code: [{ title: { en: "Particles in a field", zh: "场中的粒子" }, python: `p = rng.uniform(-3, 3, size=(2000, 2))
for _ in range(steps):
    p += dt * v(p)          # explicit Euler` }],
  experiment: [{ kind: "what-if", prompt: { en: "In the vortex field, increase the step size. Why do particles drift outward?", zh: "在涡旋场中增大步长，为什么粒子向外漂移？" }, answer: { en: "Each Euler step moves along the tangent of a circle, which always lands slightly outside it: radius grows by a factor √(1 + (Δt/r²)²) per step.", zh: "每个欧拉步沿圆的切线移动，总是略微落在圆外：半径每步乘以 √(1 + (Δt/r²)²)。" } }],
};
