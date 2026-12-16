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
    { title: { en: "Escape criterion", zh: "逃逸判据" }, tex: "|z_n| > 2 \\;\\Rightarrow\\; |z_n| \\to \\infty \\quad (\\text{for } |c| \\le 2)" },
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

export const emergenceContent: LearningContent = {
  intuition: {
    en: "No cell in the Game of Life knows what a glider is, no bird in a flock knows the flock's shape, and no molecule knows it is part of a spot. Each follows a short local rule, yet structure appears at a scale far larger than the rule can 'see'. That is emergence.",
    zh: "生命游戏里没有哪个细胞知道什么是滑翔机，鸟群中没有哪只鸟知道整个鸟群的形状，也没有哪个分子知道自己属于一个斑点。每个个体只遵循简短的局部规则，却在远大于规则“视野”的尺度上出现结构。这就是涌现。",
  },
  mechanism: [
    { en: "Life-like automata: every cell counts its 8 neighbours and all cells update at once. A rule $B3/S23$ means a dead cell is born with exactly 3 live neighbours and a live cell survives with 2 or 3. The grid wraps around (a torus).", zh: "类生命元胞自动机：每个细胞数它的 8 个邻居，所有细胞同时更新。规则 $B3/S23$ 表示死细胞恰有 3 个活邻居时诞生，活细胞有 2 或 3 个活邻居时存活。网格首尾相接（环面）。" },
    { en: "Boids: each agent steers by three forces computed only from neighbours within its perception radius: separation (avoid crowding), alignment (match heading), cohesion (move toward the local centre). Polarisation $|\\frac1N\\sum \\hat v_i|$ measures how aligned the flock is.", zh: "Boids：每个个体只根据感知半径内的邻居计算三种力来转向：分离（避免拥挤）、对齐（匹配朝向）、聚合（向局部中心移动）。极化度 $|\\frac1N\\sum \\hat v_i|$ 衡量鸟群的对齐程度。" },
    { en: "Gray–Scott: chemical $V$ converts $U$ into more $V$ ($U + 2V \\to 3V$), $U$ is fed in at rate $F$ and $V$ is removed at rate $F + k$. Because $U$ diffuses faster than $V$, small bumps can grow into spots, stripes or mazes (a Turing-type instability).", zh: "Gray–Scott：化学物 $V$ 把 $U$ 转化为更多 $V$（$U + 2V \\to 3V$），$U$ 以速率 $F$ 补充，$V$ 以速率 $F + k$ 移除。由于 $U$ 扩散比 $V$ 快，小扰动会长成斑点、条纹或迷宫（图灵型不稳定性）。" },
  ],
  math: [
    { title: { en: "Life update", zh: "生命游戏更新" }, tex: "s_{t+1}(x) = \\begin{cases} 1 & s_t(x) = 0,\\ n_t(x) \\in B \\\\ 1 & s_t(x) = 1,\\ n_t(x) \\in S \\\\ 0 & \\text{otherwise}\\end{cases}" },
    { title: { en: "Boid velocity update", zh: "Boid 速度更新" }, tex: "v_i \\leftarrow v_i + w_a(\\bar v_{N(i)} - v_i) + w_c(\\bar x_{N(i)} - x_i) - w_s \\sum_{j \\in N_s(i)} \\frac{x_j - x_i}{\\|x_j - x_i\\|^2}", text: { en: "Then the speed is clipped to [v_max/2, v_max]. The constant scale factors in the code are choices for this demo, not part of a standard.", zh: "随后速度被限制在 [v_max/2, v_max]。代码中的常数缩放因子是本演示的选择，不是标准的一部分。" } },
    { title: { en: "Gray–Scott equations", zh: "Gray–Scott 方程" }, tex: "\\partial_t u = D_u\\nabla^2 u - uv^2 + F(1-u),\\qquad \\partial_t v = D_v\\nabla^2 v + uv^2 - (F+k)v", text: { en: "Solved with explicit Euler and a 9-point Laplacian; with D_u = 1, D_v = 0.5 and Δt = 1 this is stable on a unit grid.", zh: "用显式欧拉法和 9 点拉普拉斯算子求解；D_u = 1、D_v = 0.5、Δt = 1 时在单位网格上稳定。" } },
  ],
  code: [
    {
      title: { en: "Game of Life step (NumPy)", zh: "生命游戏一步（NumPy）" },
      python: `n = sum(np.roll(np.roll(g, dy, 0), dx, 1)
        for dy in (-1, 0, 1) for dx in (-1, 0, 1) if (dx, dy) != (0, 0))
g = ((g == 0) & (n == 3)) | ((g == 1) & ((n == 2) | (n == 3)))`,
    },
  ],
  experiment: [
    { kind: "predict", prompt: { en: "Start Life from a random soup at 30% density. Does the population grow forever?", zh: "以 30% 密度的随机初始状态运行生命游戏，种群会一直增长吗？" }, answer: { en: "No: it usually drops quickly, then settles into still lifes, blinkers and a few gliders. On a finite torus the state must eventually repeat.", zh: "不会：通常先迅速下降，然后稳定为静物、闪烁器和少量滑翔机。在有限环面上，状态最终必然重复。" } },
    { kind: "what-if", prompt: { en: "Set boid alignment to 0. Do flocks still form?", zh: "把对齐权重设为 0，还会形成鸟群吗？" }, answer: { en: "Clusters still form from cohesion, but they do not move coherently: polarisation stays low. Alignment is what turns a swarm into a flock.", zh: "聚合仍会形成团簇，但它们不会一致运动：极化度保持很低。对齐才把“蜂拥”变成“鸟群”。" } },
    { kind: "conditions", prompt: { en: "Switch Gray–Scott between the presets. Which parameter changes the pattern type?", zh: "在 Gray–Scott 预设之间切换，哪个参数改变了图案类型？" }, answer: { en: "Both F and k: small moves in the (F, k) plane switch between spots, stripes, mazes and waves, and some choices let all the V die out.", zh: "F 和 k 都会：在 (F, k) 平面中的小幅移动就能在斑点、条纹、迷宫和波之间切换，某些选择会让 V 完全消失。" } },
  ],
};
