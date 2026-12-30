import type { L } from "@/i18n";

export type StudioId = "foundations" | "machine-learning" | "equations" | "art" | "research" | "composer";

export interface ExperimentMeta {
  id: string;
  studio: StudioId;
  status: "available" | "planned";
  title: L;
  tagline: L;
  /** Section heading inside the studio (dependency layer). */
  group: L;
  /** Knowledge-graph concept ids this experiment teaches. */
  concepts: string[];
  /** Knowledge-graph concept ids that help before starting. */
  prerequisites: string[];
  /** Planned modules: the specification of what the module will contain. */
  plannedScope?: L[];
  /** Related lecture titles from the public UBC CPSC 340 materials (not a syllabus claim). */
  publicLectures?: string[];
}

const ML = "machine-learning" as const;

/**
 * The module registry. Adding an experiment = adding an entry here plus a component in
 * `src/components/experiments/registry.tsx`. Pages, navigation, the learning path and
 * the knowledge graph all read from this list.
 */
export const EXPERIMENTS: ExperimentMeta[] = [
  // ---------- Machine Learning Lab: Layer 1 — Geometry of data ----------
  {
    id: "matrix-svd",
    studio: ML,
    status: "available",
    title: { en: "Matrix Transformation & SVD", zh: "矩阵变换与奇异值分解 SVD" },
    tagline: {
      en: "Every matrix is a rotation, a stretch and another rotation (or reflection).",
      zh: "任何矩阵 = 旋转（或反射）→ 伸缩 → 旋转（或反射）。",
    },
    group: { en: "1 · Geometry of data", zh: "1 · 数据的几何" },
    concepts: ["linear-transformation", "determinant", "rank", "svd", "orthogonal-matrix"],
    prerequisites: ["vectors", "matrix-multiplication"],
    publicLectures: ["Principal Component Analysis", "More PCA"],
  },
  {
    id: "pca",
    studio: ML,
    status: "available",
    title: { en: "PCA Dimension Studio", zh: "主成分分析 PCA 维度工作室" },
    tagline: { en: "Find the direction in which the data varies the most.", zh: "寻找数据变化最大的方向。" },
    group: { en: "1 · Geometry of data", zh: "1 · 数据的几何" },
    concepts: ["pca", "covariance", "projection", "eigen", "low-rank", "centered-data"],
    prerequisites: ["svd", "projection", "covariance", "eigen"],
    publicLectures: ["Principal Component Analysis", "More PCA", "Beyond PCA"],
  },
  // ---------- Layer 2 — Learning as optimisation ----------
  {
    id: "gradient-descent",
    studio: ML,
    status: "available",
    title: { en: "Optimization Landscape", zh: "优化地形：梯度下降 Gradient Descent" },
    tagline: { en: "Walk downhill one gradient at a time, and watch when it fails.", zh: "沿梯度一步步下山，并观察它何时失败。" },
    group: { en: "2 · Learning as optimization", zh: "2 · 学习即优化" },
    concepts: ["gradient-descent", "gradient", "hessian", "learning-rate", "momentum", "convexity", "condition-number"],
    prerequisites: ["partial-derivatives", "gradient", "hessian"],
    publicLectures: [
      "Gradient Descent",
      "Convexity",
      "How many iterations of gradient descent do we need?",
      "Momentum, acceleration, and second-order methods",
    ],
  },
  {
    id: "regression",
    studio: ML,
    status: "available",
    title: { en: "Regression Studio", zh: "回归工作室 Regression" },
    tagline: { en: "Least squares, residuals, and the trade-off between fitting and generalising.", zh: "最小二乘、残差，以及拟合与泛化之间的权衡。" },
    group: { en: "3 · Learning from data", zh: "3 · 从数据中学习" },
    concepts: ["robust-regression", "least-squares", "linear-regression", "polynomial-regression", "overfitting", "bias-variance"],
    prerequisites: ["projection", "gradient", "matrix-multiplication"],
    publicLectures: ["Linear Regression", "Nonlinear Regression", "Fundamentals of Learning"],
  },
  {
    id: "regularization",
    studio: ML,
    status: "available",
    title: { en: "Regularization & Constraint Lab", zh: "正则化与约束实验室 Regularization" },
    tagline: { en: "Why L1 makes exact zeros and L2 only shrinks.", zh: "为什么 L1 产生精确的零，而 L2 只是收缩。" },
    group: { en: "4 · Generalization", zh: "4 · 泛化" },
    concepts: ["ridge", "lasso", "norms", "sparsity", "regularization", "constraints"],
    prerequisites: ["least-squares", "norms", "gradient"],
    publicLectures: ["Regularization", "More Regularization", "Feature Selection"],
  },
  // ---------- Beyond regression ----------
  {
    id: "classification",
    studio: ML,
    status: "available",
    title: { en: "Classification World", zh: "分类世界 Classification" },
    tagline: { en: "Decision boundaries from neighbours, probabilities, trees and margins.", zh: "来自近邻、概率、决策树与间隔的决策边界。" },
    group: { en: "5 · Beyond regression", zh: "5 · 回归之外" },
    concepts: ["knn", "logistic-regression", "decision-trees", "information-gain", "naive-bayes", "svm"],
    prerequisites: ["mle", "gradient-descent", "norms"],
    plannedScope: [
      { en: "K-nearest neighbours with live Voronoi-style decision regions", zh: "K 近邻与实时决策区域" },
      { en: "Logistic regression trained by gradient descent on the log-likelihood", zh: "以对数似然梯度下降训练的逻辑回归" },
      { en: "Decision trees with information-gain splits", zh: "基于信息增益划分的决策树" },
      { en: "Naive Bayes with explicit independence assumptions", zh: "显式独立性假设的朴素贝叶斯" },
      { en: "Linear SVM (hinge loss) and kernel feature maps", zh: "线性 SVM（hinge loss）与核特征映射" },
    ],
    publicLectures: ["Decision Trees", "Probabilistic Classifiers", "Non-Parametric Models", "Linear Classifiers", "Kernel Trick"],
  },
  {
    id: "clustering",
    studio: ML,
    status: "available",
    title: { en: "Clustering Garden", zh: "聚类花园 Clustering" },
    tagline: { en: "K-means as alternating minimisation, and its local optima.", zh: "K-means 作为交替最小化及其局部最优。" },
    group: { en: "5 · Beyond regression", zh: "5 · 回归之外" },
    concepts: ["kmeans", "dbscan"],
    prerequisites: ["norms"],
    plannedScope: [
      { en: "K-means assignment / update steps with Voronoi regions", zh: "K-means 分配/更新步骤与 Voronoi 区域" },
      { en: "Initialisation strategies (random, k-means++) and local optima", zh: "初始化策略与局部最优" },
      { en: "Hierarchical clustering dendrograms", zh: "层次聚类树状图" },
    ],
    publicLectures: ["Clustering", "More Clustering"],
  },
  {
    id: "neural-networks",
    studio: ML,
    status: "available",
    title: { en: "Neural Network Studio", zh: "神经网络工作室 Neural Networks" },
    tagline: { en: "Forward propagation, computational graphs and backpropagation.", zh: "前向传播、计算图与反向传播。" },
    group: { en: "5 · Beyond regression", zh: "5 · 回归之外" },
    concepts: ["backpropagation", "neural-networks", "computational-graph"],
    prerequisites: ["chain-rule", "gradient-descent"],
    plannedScope: [
      { en: "Activation functions and their derivatives", zh: "激活函数及其导数" },
      { en: "Computational graph with forward and backward passes", zh: "带前向与反向传播的计算图" },
      { en: "Gradient flow and vanishing gradients", zh: "梯度流与梯度消失" },
      { en: "Learned hidden representations", zh: "学习到的隐藏表示" },
    ],
    publicLectures: ["Neural Networks", "Deep Neural Networks"],
  },
  {
    id: "generalization",
    studio: ML,
    status: "available",
    title: { en: "Generalization Lab", zh: "泛化实验室 Generalization" },
    tagline: { en: "Cross-validation, leakage and distribution shift.", zh: "交叉验证、数据泄漏与分布偏移。" },
    group: { en: "5 · Beyond regression", zh: "5 · 回归之外" },
    concepts: ["cross-validation", "generalization"],
    prerequisites: ["overfitting", "bias-variance"],
    plannedScope: [
      { en: "k-fold cross-validation with visible folds", zh: "可视化的 k 折交叉验证" },
      { en: "Data leakage scenarios", zh: "数据泄漏场景" },
      { en: "Distribution shift between train and test", zh: "训练与测试之间的分布偏移" },
    ],
    publicLectures: ["Fundamentals of Learning"],
  },
  {
    id: "high-dimensional",
    studio: ML,
    status: "available",
    title: { en: "High-Dimensional World", zh: "高维世界 High Dimensions" },
    tagline: { en: "Distance concentration and the curse of dimensionality.", zh: "距离集中与维度灾难。" },
    group: { en: "5 · Beyond regression", zh: "5 · 回归之外" },
    concepts: ["curse-of-dimensionality"],
    prerequisites: ["norms"],
    plannedScope: [
      { en: "Distance concentration experiments", zh: "距离集中实验" },
      { en: "Feature scaling effects on distance-based models", zh: "特征缩放对基于距离模型的影响" },
    ],
  },
  // ---------- Model investigations ----------
  {
    id: "convolutions",
    studio: ML,
    status: "available",
    title: { en: "Sliding windows", zh: "滑动窗口" },
    tagline: { en: "What if an asymmetric edge filter is flipped?", zh: "翻转非对称边缘核会怎样？" },
    group: { en: "6 · Model investigations", zh: "6 · 模型探究" },
    concepts: ["convolution"],
    prerequisites: ["matrix-multiplication"],
  },
  {
    id: "autodiff",
    studio: ML,
    status: "available",
    title: { en: "Automatic differentiation", zh: "自动微分" },
    tagline: { en: "A residual connection bypasses a layer. May we overwrite its gradient?", zh: "残差连接绕过一层，可以覆盖该层输入的梯度吗？" },
    group: { en: "6 · Model investigations", zh: "6 · 模型探究" },
    concepts: ["chain-rule", "computational-graph", "backpropagation"],
    prerequisites: ["derivative"],
  },

  {
    id: "outlier-detection",
    studio: ML,
    status: "available",
    title: { en: "Outlier detection", zh: "异常检测" },
    tagline: { en: "Can a healthy small community look anomalous?", zh: "正常小群体也可能看似异常吗？" },
    group: { en: "6 · Model investigations", zh: "6 · 模型探究" },
    concepts: ["norms"],
    prerequisites: ["expectation-variance"],
  },
  {
    id: "factorization",
    studio: ML,
    status: "available",
    title: { en: "Matrix factorization", zh: "矩阵分解" },
    tagline: { en: "Can a nonnegative representation remain dense?", zh: "非负表示仍能稠密吗？" },
    group: { en: "6 · Model investigations", zh: "6 · 模型探究" },
    concepts: ["low-rank", "recommendations"],
    prerequisites: ["pca"],
  },
  {
    id: "manifold-learning",
    studio: ML,
    status: "available",
    title: { en: "Neighbourhoods and maps", zh: "邻域与嵌入" },
    tagline: { en: "Two maps show islands. Which preserves local identity?", zh: "两张图都有孤岛，哪张保留局部关系？" },
    group: { en: "6 · Model investigations", zh: "6 · 模型探究" },
    concepts: ["mds", "pca"],
    prerequisites: ["eigen"],
  },

  {
    id: "ensembles",
    studio: ML,
    status: "available",
    title: { en: "Tree ensembles", zh: "树集成" },
    tagline: { en: "Will copying a single tree reduce variance?", zh: "复制同一棵树能降低方差吗？" },
    group: { en: "6 · Model investigations", zh: "6 · 模型探究" },
    concepts: ["ensembles"],
    prerequisites: ["entropy"],
  },
  {
    id: "multiclass",
    studio: ML,
    status: "available",
    title: { en: "Multiclass scores", zh: "多类评分" },
    tagline: { en: "Does a common shift identify unique biases?", zh: "共同平移后偏置唯一吗？" },
    group: { en: "6 · Model investigations", zh: "6 · 模型探究" },
    concepts: ["softmax"],
    prerequisites: ["matrix-multiplication"],
  },
  {
    id: "kernels",
    studio: ML,
    status: "available",
    title: { en: "Kernel laboratory", zh: "核方法实验室" },
    tagline: { en: "Would a validation-only Gram matrix predict a new batch?", zh: "只计算验证集内部的 Gram 矩阵能预测新批次吗？" },
    group: { en: "6 · Model investigations", zh: "6 · 模型探究" },
    concepts: ["kernels"],
    prerequisites: ["dot-product", "regularization"],
  },
  {
    id: "feature-selection",
    studio: ML,
    status: "available",
    title: { en: "Feature selection", zh: "特征选择" },
    tagline: { en: "Can searching thousands of noise columns before CV inflate scores?", zh: "在交叉验证前搜索上千个噪声列会虚高得分吗？" },
    group: { en: "6 · Model investigations", zh: "6 · 模型探究" },
    concepts: ["sparsity", "cross-validation"],
    prerequisites: ["least-squares"],
  },
  {
    id: "data-exploration",
    studio: ML,
    status: "available",
    title: { en: "Exploring data", zh: "数据探索" },
    tagline: { en: "What if one reading is multiplied by a thousand?", zh: "单个读数误放大千倍会怎样？" },
    group: { en: "6 · Model investigations", zh: "6 · 模型探究" },
    concepts: ["expectation-variance"],
    prerequisites: ["probability-distributions"],
  },

  // ---------- Foundations ----------
  {
    id: "dot-product",
    studio: "foundations",
    status: "available",
    title: { en: "Dot Product", zh: "点积" },
    tagline: { en: "One number that knows about two lengths and an angle.", zh: "一个数，同时包含两个长度和一个夹角。" },
    group: { en: "Linear algebra", zh: "线性代数" },
    concepts: ["vectors", "dot-product", "orthogonality"],
    prerequisites: [],
  },
  {
    id: "vectors-projection",
    studio: "foundations",
    status: "available",
    title: { en: "Projection Laboratory", zh: "投影实验室" },
    tagline: {
      en: "How much of one vector points along another, reached by geometry, by optimization and by matrices.",
      zh: "一个向量有多少指向另一个向量：从几何、优化与矩阵三条路径得到。",
    },
    group: { en: "Linear algebra", zh: "线性代数" },
    concepts: ["projection", "orthogonality", "dot-product"],
    prerequisites: ["dot-product"],
  },
  {
    id: "basis-change",
    studio: "foundations",
    status: "available",
    title: { en: "Basis, Span & Linear Independence", zh: "基、张成与线性无关" },
    tagline: { en: "The same vector in different coordinates.", zh: "同一个向量在不同坐标系下的表示。" },
    group: { en: "Linear algebra", zh: "线性代数" },
    concepts: ["linear-independence", "basis", "vectors", "span", "gram-schmidt", "qr"],
    prerequisites: ["vectors"],
  },
  {
    id: "eigen-determinant",
    studio: "foundations",
    status: "available",
    title: { en: "Matrices as Maps: Determinant, Rank & Eigenvectors", zh: "矩阵即映射：行列式、秩与特征向量" },
    tagline: { en: "Area scaling, collapse, and the directions a matrix only stretches.", zh: "面积缩放、维度坍缩，以及矩阵只拉伸的方向。" },
    group: { en: "Linear algebra", zh: "线性代数" },
    concepts: ["matrix-multiplication", "linear-transformation", "determinant", "rank", "eigen", "norms", "diagonalization", "spectral-decomposition"],
    prerequisites: ["vectors", "basis"],
  },
  {
    id: "taylor",
    studio: "foundations",
    status: "available",
    title: { en: "Taylor Approximation", zh: "泰勒近似 Taylor Approximation" },
    tagline: { en: "Local polynomials built from derivatives.", zh: "由导数构造的局部多项式。" },
    group: { en: "Calculus", zh: "微积分" },
    concepts: ["derivative", "taylor"],
    prerequisites: [],
  },
  {
    id: "multivariable-calculus",
    studio: "foundations",
    status: "available",
    title: { en: "Gradient, Jacobian, Hessian & Chain Rule", zh: "梯度、雅可比、黑塞与链式法则" },
    tagline: { en: "Derivatives of functions of several variables.", zh: "多元函数的导数。" },
    group: { en: "Calculus", zh: "微积分" },
    concepts: ["partial-derivatives", "gradient", "hessian", "jacobian", "chain-rule", "convexity"],
    prerequisites: ["derivative", "taylor"],
  },
  {
    id: "clt",
    studio: "foundations",
    status: "available",
    title: { en: "Central Limit Theorem", zh: "中心极限定理 CLT" },
    tagline: { en: "Averages of many draws become Gaussian.", zh: "多次抽样的平均趋于高斯分布。" },
    group: { en: "Probability & statistics", zh: "概率与统计" },
    concepts: ["clt", "expectation-variance", "sampling-distribution"],
    prerequisites: ["expectation-variance"],
  },
  {
    id: "distributions",
    studio: "foundations",
    status: "available",
    title: { en: "Probability Distributions & Covariance", zh: "概率分布与协方差" },
    tagline: { en: "Exact mass/density functions next to seeded samples.", zh: "精确的概率质量/密度函数与带种子的样本并列。" },
    group: { en: "Probability & statistics", zh: "概率与统计" },
    concepts: ["probability-distributions", "bernoulli", "expectation-variance", "covariance"],
    prerequisites: [],
  },
  {
    id: "bayes-mle",
    studio: "foundations",
    status: "available",
    title: { en: "Conditional Probability, Bayes & Maximum Likelihood", zh: "条件概率、贝叶斯与最大似然" },
    tagline: { en: "Base rates, prior × likelihood, and MLE vs MAP.", zh: "基础率、先验 × 似然，以及 MLE 与 MAP。" },
    group: { en: "Probability & statistics", zh: "概率与统计" },
    concepts: ["map-estimate", "conditional-probability", "bayes", "mle", "bernoulli"],
    prerequisites: ["probability-distributions"],
  },
  {
    id: "optimizers",
    studio: "foundations",
    status: "available",
    title: { en: "Objectives, SGD, Newton & Constraints", zh: "目标函数、SGD、牛顿法与约束" },
    tagline: { en: "Four ways to walk downhill, and what each costs.", zh: "四种下山方法及其代价。" },
    group: { en: "Optimization", zh: "优化" },
    concepts: ["objective", "sgd", "newton", "momentum", "constraints", "gradient-descent"],
    prerequisites: ["gradient", "hessian"],
  },
  {
    id: "information-theory",
    studio: "foundations",
    status: "available",
    title: { en: "Entropy, Coding & KL Divergence", zh: "熵、编码与 KL 散度" },
    tagline: { en: "How many bits a message really needs.", zh: "一条消息真正需要多少比特。" },
    group: { en: "Information & cryptography", zh: "信息论与密码学" },
    concepts: ["entropy", "kl-divergence", "coding", "mutual-information"],
    prerequisites: ["probability-distributions"],
  },
  {
    id: "cryptography",
    studio: "foundations",
    status: "available",
    title: { en: "Ciphers, Frequency Analysis & RSA", zh: "密码、频率分析与 RSA" },
    tagline: { en: "Break classical ciphers by counting; build textbook RSA.", zh: "用计数破解古典密码；构建教科书式 RSA。" },
    group: { en: "Information & cryptography", zh: "信息论与密码学" },
    concepts: ["classical-ciphers", "modular-arithmetic", "rsa"],
    prerequisites: ["probability-distributions"],
  },
  {
    id: "quantum-canvas",
    studio: "foundations",
    status: "available",
    title: { en: "Quantum Canvas: Qubits, Gates & Entanglement", zh: "量子画布：量子比特、量子门与纠缠" },
    tagline: { en: "State vectors, the Bloch sphere and Bell states.", zh: "态矢量、布洛赫球与贝尔态。" },
    group: { en: "Quantum computation", zh: "量子计算" },
    concepts: ["qubit", "quantum-gates", "measurement", "entanglement"],
    prerequisites: ["vectors", "probability-distributions"],
  },
  // ---------- Art ----------
  {
    id: "fourier",
    studio: "art",
    status: "available",
    title: { en: "Fourier Studio", zh: "傅里叶工作室 Fourier" },
    tagline: { en: "Any closed drawing as a sum of rotating circles.", zh: "任意闭合图形都是旋转圆的叠加。" },
    group: { en: "Harmonic worlds", zh: "谐波世界" },
    concepts: ["fourier"],
    prerequisites: [],
  },
  {
    id: "lissajous",
    studio: "art",
    status: "available",
    title: { en: "Lissajous Curves", zh: "李萨如曲线 Lissajous" },
    tagline: { en: "Two perpendicular oscillations in conversation.", zh: "两个垂直振动的对话。" },
    group: { en: "Harmonic worlds", zh: "谐波世界" },
    concepts: ["parametric-curves"],
    prerequisites: [],
  },
  {
    id: "lorenz",
    studio: "art",
    status: "available",
    title: { en: "Lorenz Attractor", zh: "洛伦兹吸引子 Lorenz" },
    tagline: { en: "Deterministic chaos and sensitivity to initial conditions.", zh: "确定性混沌与初值敏感性。" },
    group: { en: "Chaos garden", zh: "混沌花园" },
    concepts: ["chaos", "ode"],
    prerequisites: [],
  },
  {
    id: "flow-field",
    studio: "art",
    status: "available",
    title: { en: "Flow Field Studio", zh: "流场工作室 Flow Fields" },
    tagline: { en: "Particles following a vector field.", zh: "沿着向量场流动的粒子。" },
    group: { en: "Flow & emergence", zh: "流动与涌现" },
    concepts: ["vector-fields", "ode"],
    prerequisites: [],
  },
  {
    id: "chaos-garden",
    studio: "art",
    status: "available",
    title: { en: "Chaos Garden: Double Pendulum & Logistic Map", zh: "混沌花园：双摆与 Logistic 映射" },
    tagline: { en: "Bifurcations and chaotic pendulums.", zh: "分岔与混沌摆。" },
    group: { en: "Chaos garden", zh: "混沌花园" },
    concepts: ["chaos"],
    prerequisites: [],
    plannedScope: [
      { en: "Double pendulum (symplectic integration)", zh: "双摆（辛积分）" },
      { en: "Logistic-map bifurcation diagram", zh: "Logistic 映射分岔图" },
    ],
  },
  {
    id: "infinite-worlds",
    studio: "art",
    status: "available",
    title: { en: "Infinite Worlds: Fractals", zh: "无限世界：分形" },
    tagline: { en: "Mandelbrot, Julia sets and recursive trees.", zh: "Mandelbrot 集、Julia 集与递归树。" },
    group: { en: "Flow & emergence", zh: "流动与涌现" },
    concepts: ["fractals"],
    prerequisites: [],
    plannedScope: [
      { en: "Mandelbrot and Julia sets", zh: "Mandelbrot 与 Julia 集" },
      { en: "Fractal trees", zh: "分形树" },
    ],
  },
  {
    id: "emergence",
    studio: "art",
    status: "available",
    title: { en: "Emergence Lab", zh: "涌现实验室" },
    tagline: { en: "Game of Life, boids and reaction–diffusion.", zh: "生命游戏、群体行为与反应扩散。" },
    group: { en: "Flow & emergence", zh: "流动与涌现" },
    concepts: ["emergence"],
    prerequisites: [],
    plannedScope: [
      { en: "Conway's Game of Life", zh: "康威生命游戏" },
      { en: "Boids", zh: "Boids 群体模型" },
      { en: "Reaction–diffusion", zh: "反应扩散系统" },
    ],
  },
  {
    id: "probability-universe",
    studio: "art",
    status: "available",
    title: { en: "Probability Universe", zh: "概率宇宙" },
    tagline: { en: "Random walks, Brownian clouds and Markov chains.", zh: "随机游走、布朗粒子云与马尔可夫链。" },
    group: { en: "Flow & emergence", zh: "流动与涌现" },
    concepts: ["random-walk", "brownian-motion", "markov-chain"],
    prerequisites: ["expectation-variance"],
  },
  // ---------- Research ----------
  {
    id: "optimization-race",
    studio: "research",
    status: "available",
    title: { en: "Optimization Race", zh: "优化竞赛：GD vs Momentum" },
    tagline: { en: "Gradient descent vs momentum under identical conditions.", zh: "相同条件下比较梯度下降与动量法。" },
    group: { en: "Controlled experiments", zh: "受控实验" },
    concepts: ["gradient-descent", "momentum"],
    prerequisites: ["gradient-descent"],
  },
  {
    id: "regularization-battle",
    studio: "research",
    status: "available",
    title: { en: "Regularization Battle", zh: "正则化对决：OLS / Ridge / Lasso" },
    tagline: { en: "OLS, ridge and lasso on identical train/test splits.", zh: "在相同训练/测试划分上比较三种方法。" },
    group: { en: "Controlled experiments", zh: "受控实验" },
    concepts: ["ridge", "lasso", "regularization"],
    prerequisites: ["least-squares"],
  },
];

export const STUDIO_ROUTES: Record<StudioId, string> = {
  foundations: "/foundations",
  "machine-learning": "/machine-learning",
  equations: "/equations",
  art: "/art",
  research: "/research",
  composer: "/composer",
};

export function getExperiment(id: string): ExperimentMeta | undefined {
  return EXPERIMENTS.find((e) => e.id === id);
}

export function experimentHref(e: ExperimentMeta): string {
  return `${STUDIO_ROUTES[e.studio]}/${e.id}`;
}

export function experimentsIn(studio: StudioId): ExperimentMeta[] {
  return EXPERIMENTS.filter((e) => e.studio === studio);
}

export function availableIds(studio: StudioId): string[] {
  return experimentsIn(studio)
    .filter((e) => e.status === "available")
    .map((e) => e.id);
}
