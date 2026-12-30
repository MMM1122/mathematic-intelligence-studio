import type { L } from "@/i18n";

export type Domain = "linear-algebra" | "calculus" | "probability" | "optimization" | "machine-learning" | "dynamics" | "information" | "quantum";

export interface ConceptNode {
  id: string;
  label: L;
  domain: Domain;
  definition: L;
}

/**
 * Relationship types are deliberately distinguished: not every link is a strict prerequisite.
 * - prerequisite: you need the source to define or derive the target.
 * - builds-on: the target generalises or refines the source.
 * - applies: the source is a tool used by the target.
 * - related: conceptually connected; neither is required for the other.
 * - generalizes: the target generalises the source.
 * - special-case: the target is a special case of the source.
 * - equivalent: both describe the same object, but only under the stated condition.
 *
 * Every directed edge runs from the idea met first to the idea it leads to, so arrows never
 * claim that a concept has only one prerequisite or only one derivation.
 */
export type RelationType = "prerequisite" | "builds-on" | "applies" | "generalizes" | "special-case" | "equivalent" | "related";

export interface ConceptEdge {
  source: string;
  target: string;
  type: RelationType;
  /** Required for `equivalent`: when the equivalence holds. */
  condition?: L;
}

export const DOMAIN_LABELS: Record<Domain, L> = {
  "linear-algebra": { en: "Linear algebra", zh: "线性代数" },
  calculus: { en: "Calculus", zh: "微积分" },
  probability: { en: "Probability & statistics", zh: "概率与统计" },
  optimization: { en: "Optimization", zh: "优化" },
  "machine-learning": { en: "Machine learning", zh: "机器学习" },
  dynamics: { en: "Dynamics & art", zh: "动力系统与艺术" },
  information: { en: "Information & cryptography", zh: "信息论与密码学" },
  quantum: { en: "Quantum computation", zh: "量子计算" },
};

export const RELATION_LABELS: Record<RelationType, L> = {
  prerequisite: { en: "Requires", zh: "需要" },
  "builds-on": { en: "Derives from", zh: "由…导出" },
  applies: { en: "Applied in", zh: "应用于" },
  generalizes: { en: "Generalizes", zh: "推广" },
  "special-case": { en: "Special case of", zh: "特例" },
  equivalent: { en: "Equivalent under conditions", zh: "在条件下等价" },
  related: { en: "Related", zh: "相关" },
};

/** An edge as a sentence with S (source) and T (target), so its direction is unambiguous. */
export const RELATION_SENTENCE: Record<RelationType, L> = {
  prerequisite: { en: "T requires S", zh: "T 需要 S" },
  "builds-on": { en: "T derives from S", zh: "T 由 S 导出" },
  applies: { en: "S is applied in T", zh: "S 应用于 T" },
  generalizes: { en: "T generalizes S", zh: "T 推广了 S" },
  "special-case": { en: "T is a special case of S", zh: "T 是 S 的特例" },
  equivalent: { en: "S and T are equivalent under conditions", zh: "S 与 T 在条件下等价" },
  related: { en: "S and T are related", zh: "S 与 T 相关" },
};

const c = (id: string, domain: Domain, en: string, zh: string, def: string, defZh?: string): ConceptNode => ({
  id,
  domain,
  label: { en, zh: `${zh} ${en}` },
  definition: { en: def, zh: defZh },
});

export const CONCEPTS: ConceptNode[] = [
  // linear algebra
  c("vectors", "linear-algebra", "Vectors", "向量", "An element of a vector space; in ℝⁿ an ordered list of n numbers that can be added and scaled.", "向量空间中的元素；在 ℝⁿ 中是一组可以相加和数乘的 n 个数。"),
  c("dot-product", "linear-algebra", "Dot product", "点积", "uᵀv = Σᵢ uᵢvᵢ = ‖u‖‖v‖cos θ; measures alignment.", "uᵀv = Σ uᵢvᵢ = ‖u‖‖v‖cos θ，度量两个向量的对齐程度。"),
  c("orthogonality", "linear-algebra", "Orthogonality", "正交性", "x ⟂ y means x·y = 0. For nonzero vectors in ℝⁿ this is the same as meeting at 90°.", "x ⟂ y 即 x·y = 0。对 ℝⁿ 中的非零向量，这等价于夹角为 90°。"),
  c("span", "linear-algebra", "Span", "张成", "The set of all linear combinations of given vectors. It is always a subspace.", "给定向量的所有线性组合构成的集合，总是一个子空间。"),
  c("gram-schmidt", "linear-algebra", "Gram–Schmidt", "格拉姆-施密特正交化", "Turns independent vectors into an orthonormal set with the same span by subtracting projections one after another.", "依次减去投影，把线性无关的向量组化为张成相同空间的标准正交组。"),
  c("qr", "linear-algebra", "QR decomposition", "QR 分解", "A = QR with orthonormal columns in Q and an upper-triangular R; Gram–Schmidt written as a matrix product.", "A = QR，其中 Q 的列标准正交，R 为上三角；即写成矩阵乘积的 Gram–Schmidt。"),
  c("diagonalization", "linear-algebra", "Diagonalization", "对角化", "A = SΛS⁻¹, possible exactly when A has a basis of eigenvectors. Not every square matrix has one.", "A = SΛS⁻¹，当且仅当 A 有一组由特征向量构成的基；并非每个方阵都有。"),
  c("spectral-decomposition", "linear-algebra", "Spectral decomposition", "谱分解", "A real symmetric matrix can be written QΛQᵀ with orthonormal eigenvectors in Q.", "实对称矩阵可写成 QΛQᵀ，Q 的列为标准正交特征向量。"),
  c("low-rank", "linear-algebra", "Low-rank approximation", "低秩近似", "Keeping the k largest singular values gives the closest rank-k matrix in the Frobenius and spectral norms (Eckart–Young).", "保留最大的 k 个奇异值，得到 Frobenius 范数与谱范数下最接近的秩 k 矩阵（Eckart–Young）。"),
  c("linear-independence", "linear-algebra", "Linear independence", "线性无关", "No vector in the set is a linear combination of the others."),
  c("basis", "linear-algebra", "Basis & change of basis", "基与基变换", "A linearly independent spanning set; changing basis re-expresses the same vector with new coordinates."),
  c("matrix-multiplication", "linear-algebra", "Matrix multiplication", "矩阵乘法", "(AB)ᵢⱼ = Σₖ AᵢₖBₖⱼ; composition of linear maps, applied right to left."),
  c("linear-transformation", "linear-algebra", "Linear transformation", "线性变换", "A map T with T(au + bv) = aT(u) + bT(v); in coordinates, multiplication by a matrix."),
  c("determinant", "linear-algebra", "Determinant", "行列式", "Signed area/volume scaling factor of a linear map; negative when orientation flips."),
  c("rank", "linear-algebra", "Rank", "秩", "Dimension of the column space = number of non-zero singular values."),
  c("eigen", "linear-algebra", "Eigenvalues & eigenvectors", "特征值与特征向量", "Av = λv: directions that A only scales."),
  c("projection", "linear-algebra", "Orthogonal projection", "正交投影", "The closest point in a subspace; the residual is orthogonal to the subspace."),
  c("norms", "linear-algebra", "Vector & matrix norms", "范数", "Measures of size: ‖w‖₁ = Σ|wᵢ|, ‖w‖₂ = √Σwᵢ², operator norms for matrices."),
  c("orthogonal-matrix", "linear-algebra", "Orthogonal matrices", "正交矩阵", "QᵀQ = I; preserves lengths and angles. det Q = +1 (rotation) or −1 (reflection)."),
  c("svd", "linear-algebra", "Singular value decomposition", "奇异值分解", "A = UΣVᵀ with orthogonal U, V and non-negative diagonal Σ."),
  // calculus
  c("derivative", "calculus", "Derivative", "导数", "Instantaneous rate of change f'(x) = lim (f(x+h) − f(x))/h."),
  c("partial-derivatives", "calculus", "Partial derivatives", "偏导数", "Rate of change along one coordinate while the others are held fixed."),
  c("gradient", "calculus", "Gradient", "梯度", "∇f = (∂f/∂w₁, …, ∂f/∂wₙ); the direction of steepest ascent.", "∇f 是所有偏导组成的向量，指向函数增长最快的方向。"),
  c("chain-rule", "calculus", "Chain rule", "链式法则", "(f∘g)'(x) = f'(g(x)) g'(x); the basis of backpropagation."),
  c("jacobian", "calculus", "Jacobian", "雅可比矩阵", "Matrix of first partial derivatives of a vector-valued function."),
  c("hessian", "calculus", "Hessian", "黑塞矩阵", "Matrix of second partial derivatives; describes local curvature."),
  c("taylor", "calculus", "Taylor approximation", "泰勒近似", "f(x+h) ≈ Σₖ f⁽ᵏ⁾(x)hᵏ/k!; local polynomial model."),
  c("convexity", "calculus", "Convexity", "凸性", "f(θa + (1−θ)b) ≤ θf(a) + (1−θ)f(b); every local minimum is global."),
  // probability
  c("probability-distributions", "probability", "Probability distributions", "概率分布", "Assignments of probability (mass or density) to outcomes."),
  c("conditional-probability", "probability", "Conditional probability", "条件概率", "P(A|B) = P(A∩B)/P(B)."),
  c("bayes", "probability", "Bayesian inference", "贝叶斯推断", "posterior ∝ likelihood × prior."),
  c("expectation-variance", "probability", "Expectation & variance", "期望与方差", "E[X] is the probability-weighted average; Var[X] = E[(X − E[X])²]."),
  c("covariance", "probability", "Covariance & correlation", "协方差与相关", "Cov(X,Y) = E[(X−μₓ)(Y−μᵧ)]; the covariance matrix collects all pairs."),
  c("centered-data", "probability", "Centred data", "中心化数据", "Data with the mean of every feature subtracted, so that sums of squares measure variance.", "每个特征减去均值后的数据，此时平方和度量方差。"),
  c("bernoulli", "probability", "Bernoulli distribution", "伯努利分布", "P(y=1) = p, P(y=0) = 1 − p."),
  c("mle", "probability", "Maximum likelihood", "最大似然估计", "Choose parameters that maximise the probability of the observed data."),
  c("random-walk", "probability", "Random walks", "随机游走", "Cumulative sums of random steps."),
  c("clt", "probability", "Central limit theorem", "中心极限定理", "Standardised sums of i.i.d. finite-variance variables converge in distribution to N(0,1)."),
  c("sampling-distribution", "probability", "Sampling distributions", "抽样分布", "The distribution of a statistic over repeated samples."),
  // optimization
  c("objective", "optimization", "Objective functions", "目标函数", "The scalar quantity an algorithm minimises or maximises."),
  c("constraints", "optimization", "Constraints", "约束", "Restrictions on the feasible set, e.g. ‖w‖₁ ≤ t."),
  c("gradient-descent", "optimization", "Gradient descent", "梯度下降", "w ← w − η∇L(w)."),
  c("learning-rate", "optimization", "Learning rate", "学习率", "The step size η; too small is slow, too large oscillates or diverges."),
  c("condition-number", "optimization", "Condition number", "条件数", "κ = λmax/λmin of a positive-definite Hessian; large κ means narrow valleys and slow GD."),
  c("sgd", "optimization", "Stochastic gradient descent", "随机梯度下降", "Uses a gradient estimated from a random subset of the data."),
  c("momentum", "optimization", "Momentum", "动量法", "Accumulates past gradients: v ← βv − η∇L, w ← w + v."),
  c("newton", "optimization", "Newton's method", "牛顿法", "w ← w − H⁻¹∇L; uses curvature."),
  c("markov-chain", "probability", "Markov chains", "马尔可夫链", "A random process whose next state depends only on the current state, via a transition matrix P."),
  c("brownian-motion", "probability", "Brownian motion", "布朗运动", "Continuous limit of random walks; mean squared displacement grows linearly in time."),
  // information & cryptography
  c("entropy", "information", "Entropy", "熵", "H(p) = −Σ pᵢ log₂ pᵢ: average surprise, the minimum average code length in bits."),
  c("kl-divergence", "information", "Cross-entropy & KL divergence", "交叉熵与 KL 散度", "H(p,q) = −Σ p log q; KL(p‖q) = H(p,q) − H(p) ≥ 0. Cross-entropy is the classification loss."),
  c("coding", "information", "Source coding (Huffman)", "信源编码（霍夫曼）", "Prefix-free codes whose expected length is within one bit of the entropy."),
  c("mutual-information", "information", "Mutual information", "互信息", "I(X;Y) = H(X) − H(X|Y): how much knowing Y reduces uncertainty about X."),
  c("information-gain", "information", "Information gain", "信息增益", "The drop in label entropy after a split: H(Y) − H(Y | split). Decision trees choose splits by it.", "划分后标签熵的减少量 H(Y) − H(Y | 划分)，决策树据此选择划分。"),
  c("classical-ciphers", "information", "Classical ciphers & frequency analysis", "古典密码与频率分析", "Substitution ciphers leak letter statistics, so they can be broken by counting."),
  c("modular-arithmetic", "information", "Modular arithmetic", "模运算", "Arithmetic on remainders; modular inverses exist when gcd(a, m) = 1."),
  c("rsa", "information", "RSA public-key cryptography", "RSA 公钥密码", "c = mᵉ mod n, m = cᵈ mod n with ed ≡ 1 mod φ(n); security rests on factoring large n."),
  // quantum
  c("qubit", "quantum", "Qubits & superposition", "量子比特与叠加", "A unit vector α|0⟩ + β|1⟩ in ℂ²; measurement gives 0 with probability |α|²."),
  c("quantum-gates", "quantum", "Quantum gates", "量子门", "Unitary matrices acting on state vectors; single-qubit gates are rotations of the Bloch sphere."),
  c("measurement", "quantum", "Measurement (Born rule)", "测量（玻恩规则）", "Outcome i occurs with probability |⟨i|ψ⟩|²; repeated runs estimate these probabilities."),
  c("entanglement", "quantum", "Entanglement", "纠缠", "A two-qubit state that is not a product of single-qubit states; its parts have no pure state of their own."),
  // machine learning
  c("least-squares", "machine-learning", "Least squares", "最小二乘", "Minimise ‖Xw − y‖²; the fitted values are the projection of y onto col(X)."),
  c("linear-regression", "machine-learning", "Linear regression", "线性回归", "Predict y as a linear function of features."),
  c("polynomial-regression", "machine-learning", "Polynomial regression", "多项式回归", "Linear regression on polynomial features of x."),
  c("overfitting", "machine-learning", "Overfitting & underfitting", "过拟合与欠拟合", "Low training error but high test error, or high error on both."),
  c("bias-variance", "machine-learning", "Bias–variance", "偏差-方差", "Expected squared error = bias² + variance + noise, over random training sets."),
  c("regularization", "machine-learning", "Regularization", "正则化", "Adding a penalty to discourage complex models."),
  c("ridge", "machine-learning", "Ridge (L2)", "岭回归 L2", "Least squares + (λ/2)‖w‖²₂."),
  c("lasso", "machine-learning", "Lasso (L1)", "Lasso L1", "Least squares + λ‖w‖₁; produces exact zeros."),
  c("sparsity", "machine-learning", "Sparsity & feature selection", "稀疏性与特征选择", "Many coefficients exactly zero."),
  c("generalization", "machine-learning", "Generalization", "泛化", "Performance on new data drawn from the same distribution."),
  c("cross-validation", "machine-learning", "Cross-validation", "交叉验证", "Estimate test error by rotating held-out folds."),
  c("pca", "machine-learning", "PCA", "主成分分析", "Orthogonal directions of maximal variance; best rank-k linear reconstruction."),
  c("logistic-regression", "machine-learning", "Logistic regression", "逻辑回归", "Linear model for the log-odds; trained by maximum likelihood."),
  c("knn", "machine-learning", "K-nearest neighbours", "K 近邻", "Predict by majority vote of the k closest training points."),
  c("decision-trees", "machine-learning", "Decision trees", "决策树", "Recursive axis-aligned splits."),
  c("naive-bayes", "machine-learning", "Naive Bayes", "朴素贝叶斯", "Generative classifier assuming conditional independence of features."),
  c("svm", "machine-learning", "Support vector machines", "支持向量机", "Maximum-margin linear classifier (hinge loss)."),
  c("kernels", "machine-learning", "Kernel methods", "核方法", "Inner products in a feature space computed implicitly."),
  c("dbscan", "machine-learning", "Density-based clustering", "密度聚类", "Expand from core points through overlapping local neighbourhoods. Isolated points can remain unassigned.", "从核心点沿局部邻域扩展，孤立点可以不分配。"),
  c("ensembles", "machine-learning", "Ensemble learning", "集成学习", "Combine predictions from several learners by voting or adding scores.", "通过投票或累加得分组合多个学习器。"),
  c("softmax", "machine-learning", "Softmax", "多类归一化指数", "Normalize exponentiated class scores within each row to get probabilities.", "逐行归一化各类别得分的指数，得到概率。"),
  c("convolution", "machine-learning", "Discrete convolution", "离散卷积", "Move a reversed kernel over a grid and sum products at each position.", "将翻转的核在网格上滑动，在每个位置求乘积和。"),
  c("robust-regression", "machine-learning", "Robust regression", "稳健回归", "Reduce the influence of large residuals by changing their loss.", "改变残差损失以减小大残差的影响。"),
  c("map-estimate", "machine-learning", "Maximum a posteriori", "最大后验估计", "Maximize a posterior density with respect to the chosen parameterization.", "在选定参数化下最大化后验密度。"),
  c("recommendations", "machine-learning", "Collaborative filtering", "协同过滤", "Predict missing ratings using patterns in observed user–item interactions.", "利用已观测用户与物品间的交互模式预测缺失评分。"),
  c("mds", "machine-learning", "Metric MDS", "度量多维尺度分析", "Place points so embedded distances approximate target dissimilarities.", "选择嵌入点，使距离接近目标相异度。"),
  c("kmeans", "machine-learning", "K-means clustering", "K-means 聚类", "Alternate between assigning points and moving centroids."),
  c("computational-graph", "machine-learning", "Computational graphs", "计算图", "A DAG of elementary operations used to compute derivatives."),
  c("backpropagation", "machine-learning", "Backpropagation", "反向传播", "Reverse-mode chain rule on a computational graph."),
  c("neural-networks", "machine-learning", "Neural networks", "神经网络", "Compositions of linear maps and non-linear activations."),
  c("curse-of-dimensionality", "machine-learning", "Curse of dimensionality", "维度灾难", "Volume and distance behave counter-intuitively in high dimensions."),
  // dynamics / art
  c("fourier", "dynamics", "Fourier series", "傅里叶级数", "Representing periodic signals as sums of sinusoids."),
  c("parametric-curves", "dynamics", "Parametric curves", "参数曲线", "Curves traced by (x(t), y(t))."),
  c("ode", "dynamics", "Differential equations", "微分方程", "Laws of change dx/dt = f(x)."),
  c("chaos", "dynamics", "Chaos", "混沌", "Deterministic systems with sensitive dependence on initial conditions."),
  c("fractals", "dynamics", "Fractals & iterated maps", "分形与迭代映射", "Sets defined by iterating a simple map, e.g. z ← z² + c; self-similar detail at every scale."),
  c("emergence", "dynamics", "Emergence & cellular automata", "涌现与元胞自动机", "Global structure arising from local rules: Life, flocking, reaction–diffusion."),
  c("vector-fields", "dynamics", "Vector fields", "向量场", "Assign a vector to each point of space."),
];

const e = (source: string, target: string, type: RelationType = "prerequisite", condition?: L): ConceptEdge => ({ source, target, type, condition });

export const EDGES: ConceptEdge[] = [
  e("norms", "dbscan"),
  e("decision-trees", "ensembles", "applies"),
  e("logistic-regression", "softmax", "generalizes"),
  e("dot-product", "convolution"),
  e("linear-regression", "robust-regression", "builds-on"),
  e("bayes", "map-estimate"),
  e("low-rank", "recommendations", "applies"),
  e("norms", "mds"),
  e("vectors", "dot-product"),
  e("vectors", "linear-independence"),
  e("linear-independence", "basis"),
  e("vectors", "matrix-multiplication"),
  e("matrix-multiplication", "linear-transformation", "related"),
  e("linear-transformation", "determinant"),
  e("linear-transformation", "rank"),
  e("basis", "rank", "related"),
  e("linear-transformation", "eigen"),
  e("dot-product", "projection"),
  e("dot-product", "norms"),
  e("dot-product", "orthogonal-matrix"),
  e("orthogonal-matrix", "svd"),
  e("eigen", "svd", "builds-on"),
  e("projection", "svd", "related"),
  e("svd", "pca", "applies"),
  e("projection", "pca"),
  e("covariance", "pca"),
  e("eigen", "pca", "applies"),
  e("derivative", "partial-derivatives"),
  e("partial-derivatives", "gradient"),
  e("derivative", "chain-rule"),
  e("partial-derivatives", "jacobian"),
  e("gradient", "hessian"),
  e("derivative", "taylor"),
  e("hessian", "convexity", "related"),
  e("taylor", "newton", "applies"),
  e("hessian", "newton"),
  e("gradient", "gradient-descent"),
  e("objective", "gradient-descent"),
  e("gradient-descent", "learning-rate"),
  e("hessian", "condition-number"),
  e("eigen", "condition-number"),
  e("condition-number", "learning-rate", "related"),
  e("gradient-descent", "momentum", "builds-on"),
  e("gradient-descent", "sgd", "builds-on"),
  e("convexity", "gradient-descent", "related"),
  e("probability-distributions", "expectation-variance"),
  e("probability-distributions", "conditional-probability"),
  e("conditional-probability", "bayes"),
  e("expectation-variance", "covariance"),
  e("probability-distributions", "bernoulli"),
  e("bernoulli", "mle", "applies"),
  e("mle", "logistic-regression"),
  e("bayes", "naive-bayes"),
  e("expectation-variance", "clt"),
  e("expectation-variance", "random-walk", "related"),
  e("clt", "sampling-distribution", "related"),
  e("projection", "least-squares"),
  e("gradient", "least-squares", "related"),
  e("least-squares", "linear-regression", "applies"),
  e("linear-regression", "polynomial-regression", "special-case"),
  e("polynomial-regression", "overfitting", "related"),
  e("overfitting", "bias-variance", "related"),
  e("expectation-variance", "bias-variance"),
  e("norms", "constraints", "applies"),
  e("constraints", "regularization", "related"),
  e("norms", "regularization"),
  e("regularization", "ridge", "special-case"),
  e("regularization", "lasso", "special-case"),
  e("least-squares", "ridge"),
  e("least-squares", "lasso"),
  e("lasso", "sparsity", "related"),
  e("regularization", "generalization", "related"),
  e("bias-variance", "generalization", "related"),
  e("generalization", "cross-validation", "applies"),
  e("gradient-descent", "logistic-regression", "applies"),
  e("norms", "knn"),
  e("norms", "kmeans"),
  e("dot-product", "svm"),
  e("svm", "kernels", "builds-on"),
  e("chain-rule", "computational-graph"),
  e("computational-graph", "backpropagation"),
  e("backpropagation", "neural-networks", "applies"),
  e("gradient-descent", "neural-networks", "applies"),
  e("norms", "curse-of-dimensionality", "related"),
  e("dot-product", "fourier", "related"),
  e("parametric-curves", "fourier", "related"),
  e("ode", "chaos"),
  e("vector-fields", "ode", "related"),
  e("gradient", "vector-fields", "related"),
  e("information-gain", "decision-trees", "applies"),
  e("random-walk", "brownian-motion", "builds-on"),
  e("conditional-probability", "markov-chain"),
  e("eigen", "markov-chain", "related"),
  e("probability-distributions", "entropy"),
  e("entropy", "kl-divergence", "builds-on"),
  e("entropy", "coding", "applies"),
  e("entropy", "mutual-information", "builds-on"),
  e("kl-divergence", "logistic-regression", "related"),
  e("mle", "kl-divergence", "equivalent", { en: "Maximising likelihood equals minimising KL from the empirical distribution to the model.", zh: "最大化似然等价于最小化经验分布到模型的 KL 散度。" }),
  e("probability-distributions", "classical-ciphers", "applies"),
  e("modular-arithmetic", "rsa"),
  e("vectors", "qubit"),
  e("probability-distributions", "measurement", "related"),
  e("qubit", "quantum-gates"),
  e("orthogonal-matrix", "quantum-gates", "related"),
  e("qubit", "measurement"),
  e("quantum-gates", "entanglement"),
  e("basis", "eigen", "related"),
  e("dot-product", "orthogonality"),
  e("orthogonality", "projection"),
  e("orthogonality", "orthogonal-matrix"),
  e("vectors", "span"),
  e("span", "basis"),
  e("orthogonality", "gram-schmidt"),
  e("projection", "gram-schmidt", "applies"),
  e("linear-independence", "gram-schmidt"),
  e("gram-schmidt", "qr", "builds-on"),
  e("qr", "least-squares", "applies"),
  e("eigen", "diagonalization"),
  e("basis", "diagonalization"),
  e("eigen", "spectral-decomposition"),
  e("diagonalization", "spectral-decomposition", "special-case"),
  e("orthogonal-matrix", "spectral-decomposition"),
  e("spectral-decomposition", "svd", "generalizes"),
  e("svd", "low-rank", "applies"),
  e("low-rank", "pca", "equivalent", { en: "The data matrix must be centred. Its best rank-k approximation is then the PCA reconstruction.", zh: "数据矩阵须先中心化，此时其最佳秩 k 近似就是 PCA 重建。" }),
  e("expectation-variance", "centered-data", "applies"),
  e("centered-data", "pca"),
  e("mle", "least-squares", "equivalent", { en: "Noise must be independent Gaussian with constant variance.", zh: "噪声须为独立、等方差的高斯噪声。" }),
  e("gradient", "jacobian", "generalizes"),
  e("entropy", "information-gain", "builds-on"),
  e("mutual-information", "information-gain", "equivalent", { en: "The gain of a split equals the mutual information between label and split, using empirical frequencies.", zh: "以经验频率计算时，划分的增益等于标签与划分之间的互信息。" }),
  e("jacobian", "chain-rule", "related"),
  e("chaos", "fractals", "related"),
  e("ode", "emergence", "related"),
  e("random-walk", "emergence", "related"),
];

export function getConcept(id: string): ConceptNode | undefined {
  return CONCEPTS.find((n) => n.id === id);
}
