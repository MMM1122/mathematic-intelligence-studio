import type { L } from "@/i18n";

export type Domain = "linear-algebra" | "calculus" | "probability" | "optimization" | "machine-learning" | "dynamics";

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
 */
export type RelationType = "prerequisite" | "builds-on" | "applies" | "related";

export interface ConceptEdge {
  source: string;
  target: string;
  type: RelationType;
}

export const DOMAIN_LABELS: Record<Domain, L> = {
  "linear-algebra": { en: "Linear algebra", zh: "线性代数" },
  calculus: { en: "Calculus", zh: "微积分" },
  probability: { en: "Probability & statistics", zh: "概率与统计" },
  optimization: { en: "Optimization", zh: "优化" },
  "machine-learning": { en: "Machine learning", zh: "机器学习" },
  dynamics: { en: "Dynamics & art", zh: "动力系统与艺术" },
};

export const RELATION_LABELS: Record<RelationType, L> = {
  prerequisite: { en: "prerequisite", zh: "先修" },
  "builds-on": { en: "builds on", zh: "建立于" },
  applies: { en: "applies / used by", zh: "被应用于" },
  related: { en: "related", zh: "相关" },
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
  c("condition-number", "optimization", "Condition number", "条件数", "κ = λmax/λmin of the Hessian; large κ means narrow valleys and slow GD."),
  c("sgd", "optimization", "Stochastic gradient descent", "随机梯度下降", "Uses a gradient estimated from a random subset of the data."),
  c("momentum", "optimization", "Momentum", "动量法", "Accumulates past gradients: v ← βv − η∇L, w ← w + v."),
  c("newton", "optimization", "Newton's method", "牛顿法", "w ← w − H⁻¹∇L; uses curvature."),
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
  c("vector-fields", "dynamics", "Vector fields", "向量场", "Assign a vector to each point of space."),
];

const e = (source: string, target: string, type: RelationType = "prerequisite"): ConceptEdge => ({ source, target, type });

export const EDGES: ConceptEdge[] = [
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
  e("linear-regression", "polynomial-regression", "builds-on"),
  e("polynomial-regression", "overfitting", "related"),
  e("overfitting", "bias-variance", "related"),
  e("expectation-variance", "bias-variance"),
  e("norms", "constraints", "applies"),
  e("constraints", "regularization", "related"),
  e("norms", "regularization"),
  e("regularization", "ridge", "builds-on"),
  e("regularization", "lasso", "builds-on"),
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
  e("probability-distributions", "decision-trees", "related"),
];

export function getConcept(id: string): ConceptNode | undefined {
  return CONCEPTS.find((n) => n.id === id);
}
