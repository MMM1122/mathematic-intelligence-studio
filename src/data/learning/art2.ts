import type { LearningContent } from "@/components/learning/types";

export const chaosContent: LearningContent = {
  intuition: {
    en: "Two pendulums released from angles that differ by a millionth of a radian swing together for a few seconds, then go their separate ways. A one-line formula, x → r·x(1−x), does the same: as r grows, its long-run behaviour splits into 2, 4, 8 values, and then into chaos.",
    zh: "两个初始角度只差百万分之一弧度的双摆，同步摆动几秒钟后就各走各路。一行公式 x → r·x(1−x) 也是如此：随着 r 增大，长期行为分裂为 2、4、8 个值，最后进入混沌。",
  },
  mechanism: [
    { en: "The double pendulum is deterministic: the same start gives the same motion. Chaos means nearby starts separate roughly exponentially, so tiny measurement errors make long-term prediction impossible.", zh: "双摆是确定性的：相同起点得到相同运动。混沌意味着相邻起点大致按指数分离，所以微小的测量误差使长期预测不可能。" },
    { en: "The equations are integrated in Hamiltonian form (angles and their conjugate momenta). The implicit midpoint rule is symplectic: its energy error stays bounded. RK4 is more accurate per step but its energy error can drift.", zh: "方程以哈密顿形式（角度及其共轭动量）积分。隐式中点法是辛积分器：能量误差保持有界；RK4 每步更精确，但能量误差可能漂移。" },
    { en: "In the logistic map each column of the bifurcation diagram is one value of r: the map is iterated 600 times to forget the start, then 160 values are plotted.", zh: "在 logistic 映射中，分岔图的每一列对应一个 r：先迭代 600 次以忘记初值，再画出 160 个值。" },
    { en: "The Lyapunov exponent averages log|f′(x)| along the orbit: negative means nearby orbits converge (periodic), positive means they separate (chaos).", zh: "李雅普诺夫指数沿轨道平均 log|f′(x)|：为负表示邻近轨道收敛（周期），为正表示分离（混沌）。" },
  ],
  math: [
    { title: { en: "Hamilton's equations", zh: "哈密顿方程" }, tex: "\\dot\\theta_i = \\frac{\\partial H}{\\partial p_i},\\qquad \\dot p_i = -\\frac{\\partial H}{\\partial \\theta_i},\\qquad H = \\tfrac12 p^\\top M(\\theta_1-\\theta_2)^{-1}p - (m_1+m_2)gl_1\\cos\\theta_1 - m_2gl_2\\cos\\theta_2" },
    { title: { en: "Implicit midpoint (symplectic)", zh: "隐式中点法（辛）" }, tex: "s_{n+1} = s_n + \\Delta t\\, F\\!\\left(\\tfrac{s_n + s_{n+1}}{2}\\right)" },
    { title: { en: "Logistic map and its stability", zh: "Logistic 映射及其稳定性" }, tex: "x_{n+1} = r x_n(1-x_n),\\qquad x^* = 1 - \\tfrac1r \\text{ is stable iff } |f'(x^*)| = |2 - r| < 1 \\iff 1 < r < 3" },
    { title: { en: "Lyapunov exponent", zh: "李雅普诺夫指数" }, tex: "\\lambda(r) = \\lim_{N\\to\\infty}\\frac1N\\sum_{n=0}^{N-1}\\log|r(1-2x_n)|,\\qquad \\lambda(4) = \\ln 2", text: { en: "Computed numerically here with a finite N, so values near 0 (at bifurcation points) are uncertain.", zh: "这里用有限 N 数值计算，所以在分岔点附近接近 0 的值并不确定。" } },
  ],
  code: [
    {
      title: { en: "Bifurcation diagram (illustrative)", zh: "分岔图（示意）" },
      python: `for r in np.linspace(2.5, 4.0, 1200):
    x = 0.5
    for _ in range(600):           # transient
        x = r * x * (1 - x)
    for _ in range(160):           # attractor
        x = r * x * (1 - x)
        plt.plot(r, x, ',k')`,
    },
  ],
  experiment: [
    { kind: "predict", prompt: { en: "Set ε = 10⁻⁹ instead of 10⁻⁶. How much longer do the pendulums stay together?", zh: "把 ε 从 10⁻⁶ 改成 10⁻⁹，两个摆能多同步多久？" }, answer: { en: "Only a little: with exponential separation, 1000× smaller ε buys a fixed extra time of about ln(1000)/λ, not 1000× more time.", zh: "只多一点：在指数分离下，ε 缩小 1000 倍只增加约 ln(1000)/λ 的固定时间，而不是 1000 倍。" } },
    { kind: "what-if", prompt: { en: "Start both arms at small angles (≈ 0.1 rad). Is the motion still chaotic?", zh: "把两节摆都设为小角度（≈ 0.1 rad），运动还是混沌的吗？" }, answer: { en: "No: near the bottom the system is almost linear (two coupled oscillators), and the separation stays tiny.", zh: "不是：在底部附近系统几乎是线性的（两个耦合振子），分离保持很小。" } },
    { kind: "conditions", prompt: { en: "Find a window of order inside the chaotic region of the logistic map.", zh: "在 logistic 映射的混沌区找到一个有序窗口。" }, answer: { en: "Near r ≈ 3.83 a period-3 window appears: the diagram collapses to three points and the Lyapunov exponent turns negative.", zh: "在 r ≈ 3.83 附近出现周期 3 窗口：图收缩为三个点，李雅普诺夫指数变为负。" } },
  ],
};

export const fractalContent: LearningContent = {
  intuition: {
    en: "Take a point, square it, add a constant, repeat. Some starting points fly off to infinity, others stay bounded forever. The border between the two is infinitely detailed: zoom in anywhere on it and new structure keeps appearing. A tree built by 'split, shrink, repeat' shows the same idea with branches.",
    zh: "取一个点，平方后加上常数，再重复。有些起点会飞向无穷，有些永远有界。两者的边界无限精细：在边界上任意放大都会出现新的结构。“分叉、缩小、重复”构造的树用枝条展示了同样的思想。",
  },
  mechanism: [
    { en: "Mandelbrot set: fix $z_0 = 0$ and ask, for each $c$, whether $z_{n+1} = z_n^2 + c$ stays bounded. Julia set: fix $c$ and ask the same question for each starting $z_0$.", zh: "Mandelbrot 集：固定 $z_0 = 0$，对每个 $c$ 问 $z_{n+1} = z_n^2 + c$ 是否有界。Julia 集：固定 $c$，对每个起点 $z_0$ 问同样的问题。" },
    { en: "If $|z_n|$ ever exceeds 2 the orbit must escape, so colour shows how quickly it crossed that radius. Points still bounded after the iteration limit are drawn as 'inside'; raising the limit can reveal that some were outside after all.", zh: "一旦 $|z_n|$ 超过 2，轨道必然逃逸，颜色表示越过该半径的快慢。迭代上限内仍有界的点被画为“内部”；提高上限可能发现其中一些其实在外部。" },
    { en: "The fractal tree draws a segment, then two shorter copies rotated by ±angle at its tip, recursively. With ratio $r$ the total length is $\\sum_d (2r)^d$, which diverges as depth grows whenever $r \\ge 1/2$.", zh: "分形树先画一段，再在末端画两段旋转 ±角度 的较短副本，递归进行。比例为 $r$ 时总长为 $\\sum_d (2r)^d$，当 $r \\ge 1/2$ 时随深度发散。" },
  ],
  math: [
    { title: { en: "Escape criterion", zh: "逃逸判据" }, tex: "|z_n| > 2 \;\\Rightarrow\; |z_n| \\to \\infty \\quad (\\text{for } |c| \\le 2)" },
    { title: { en: "Smooth iteration count", zh: "平滑迭代计数" }, tex: "\\nu = n + 1 - \\log_2\\log|z_n|", text: { en: "Removes the colour bands of the integer count; it is a colouring device, not a physical quantity.", zh: "去除整数计数造成的色带；这是着色技巧，不是物理量。" } },
    { title: { en: "Main cardioid", zh: "主心形区" }, tex: "c = \\frac{e^{i\\phi}}{2}\\Big(1 - \\frac{e^{i\\phi}}{2}\\Big)", text: { en: "Points inside it have an attracting fixed point, so they are exactly in the set.", zh: "其内部的点具有吸引不动点，因此严格属于该集合。" } },
  ],
  code: [
    {
      title: { en: "Escape-time image (illustrative NumPy)", zh: "逃逸时间图（示意 NumPy）" },
      python: `c = x[None, :] + 1j * y[:, None]
z = np.zeros_like(c)
n = np.full(c.shape, max_iter)
for i in range(max_iter):
    z = z * z + c
    escaped = (np.abs(z) > 2) & (n == max_iter)
    n[escaped] = i`,
    },
  ],
  experiment: [
    { kind: "predict", prompt: { en: "Zoom far into the boundary with 100 iterations, then raise it to 2000. What changes?", zh: "迭代 100 次时深度放大边界，再提高到 2000 次，会有什么变化？" }, answer: { en: "Many 'inside' points turn out to escape late, revealing finer filaments. The picture at a fixed limit is an approximation from outside.", zh: "许多“内部”点其实较晚逃逸，显出更细的丝状结构。固定上限下的图像是从外部的近似。" } },
    { kind: "what-if", prompt: { en: "Choose a Julia constant c inside the Mandelbrot set, then one just outside. How do the Julia sets differ?", zh: "选一个在 Mandelbrot 集内的 Julia 常数 c，再选一个刚好在外的，有何区别？" }, answer: { en: "For c in the Mandelbrot set the Julia set is connected; for c outside it breaks into disconnected dust (a theorem of Fatou and Julia).", zh: "c 在 Mandelbrot 集内时 Julia 集连通；在外时碎成不连通的“尘埃”（Fatou 与 Julia 的定理）。" } },
  ],
};
