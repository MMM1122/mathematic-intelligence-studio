import type { LearningContent } from "@/components/learning/types";

export const clusteringContent: LearningContent = {
  intuition: {
    en: "Clustering looks for groups without labels. k-means pictures each group as a centre and every point belonging to its nearest centre. Hierarchical clustering instead keeps merging the two closest groups and records the whole history as a tree.",
    zh: "聚类在没有标签的情况下寻找分组。k-means 把每组想象成一个中心，每个点属于最近的中心；层次聚类则不断合并最近的两组，并把整个过程记录成一棵树。",
  },
  mechanism: [
    { en: "Assignment step: give each point the label of its nearest centre. For fixed centres this minimises the objective over labels.", zh: "分配步：把每个点分给最近的中心。中心固定时，这一步对标签最小化目标。" },
    { en: "Update step: move each centre to the mean of its points. For fixed labels this minimises the objective over centres.", zh: "更新步：把每个中心移到其所属点的均值。标签固定时，这一步对中心最小化目标。" },
    { en: "Because each step can only lower the objective and there are finitely many labelings, k-means stops, but at a local minimum that depends on the initial centres.", zh: "每一步只会降低目标，且标签组合有限，所以 k-means 一定停止，但停在依赖初始中心的局部最小值。" },
    { en: "Agglomerative clustering starts with n singletons and repeatedly merges the closest pair of clusters. The linkage rule (single, complete, average) defines 'closest' between groups.", zh: "凝聚式聚类从 n 个单点开始，反复合并最近的两个簇；链接方式（single、complete、average）定义簇之间的“最近”。" },
  ],
  math: [
    { title: { en: "k-means objective", zh: "k-means 目标" }, tex: "f(z, C) = \\sum_{i=1}^{n} \\|x_i - c_{z_i}\\|^2", text: { en: "Non-convex in (z, C) jointly. Finding the global minimum is NP-hard in general; Lloyd's algorithm only guarantees monotone decrease to a local minimum.", zh: "对 (z, C) 联合非凸。一般情况下求全局最小是 NP 难的；Lloyd 算法只保证单调下降到局部最小。" } },
    { title: { en: "Why the update is the mean", zh: "为什么更新是均值" }, tex: "\\nabla_{c_j} \\sum_{i: z_i=j}\\|x_i - c_j\\|^2 = -2\\sum_{i:z_i=j}(x_i - c_j) = 0 \;\\Rightarrow\; c_j = \\frac{1}{n_j}\\sum_{i:z_i=j} x_i" },
    { title: { en: "k-means++ seeding", zh: "k-means++ 初始化" }, tex: "P(\\text{pick } x) = \\frac{D(x)^2}{\\sum_{x'} D(x')^2}", text: { en: "D(x) is the distance to the nearest centre already chosen. Arthur & Vassilvitskii (2007) prove the expected objective is within O(log k) of optimal; it is a bound in expectation, not a guarantee for one run.", zh: "D(x) 为到已选中心的最近距离。Arthur 与 Vassilvitskii（2007）证明期望目标在最优的 O(log k) 倍以内；这是期望上界，不是单次运行的保证。" } },
    { title: { en: "Linkages", zh: "链接方式" }, tex: "d_{\\text{single}} = \\min_{a\\in A, b\\in B}\\|a-b\\|,\\quad d_{\\text{complete}} = \\max\\|a-b\\|,\\quad d_{\\text{average}} = \\frac{1}{|A||B|}\\sum\\|a-b\\|" },
  ],
  code: [
    {
      title: { en: "Lloyd's algorithm (illustrative)", zh: "Lloyd 算法（示意）" },
      python: `C = X[rng.choice(n, k, replace=False)]
while True:
    z = np.argmin(((X[:, None, :] - C[None]) ** 2).sum(-1), axis=1)  # assignment
    C_new = np.array([X[z == j].mean(0) if np.any(z == j) else C[j] for j in range(k)])
    if np.allclose(C_new, C):
        break
    C = C_new                                                            # update`,
    },
  ],
  experiment: [
    { kind: "predict", prompt: { en: "Run 50 restarts with random initialisation, then with k-means++. Which histogram has more mass at the lowest objective?", zh: "分别用随机初始化和 k-means++ 运行 50 次。哪一个直方图在最低目标值处更集中？" }, answer: { en: "Usually k-means++, but not always: it is a probabilistic improvement. The spread of random-init results shows the local optima directly.", zh: "通常是 k-means++，但不总是：它只是概率意义上的改进。随机初始化结果的分散程度直接展示了局部最优。" } },
    { kind: "failure", prompt: { en: "Pick k larger than the true number of blobs. What does the objective do?", zh: "选择比真实团块更多的 k，目标值会怎样？" }, answer: { en: "It keeps falling: more centres always fit at least as well. The objective alone cannot choose k.", zh: "目标值持续下降：更多中心至少拟合得一样好，仅凭目标值无法选择 k。" } },
    { kind: "conditions", prompt: { en: "When does single linkage behave badly?", zh: "single linkage 什么时候表现不好？" }, answer: { en: "When a thin chain of points connects two groups: it merges them early ('chaining'). Complete linkage resists this but prefers compact, similar-sized clusters.", zh: "当一串稀疏的点连接两组时，它会过早合并（“链式效应”）。complete linkage 能抵抗这一点，但偏好紧凑、大小相近的簇。" } },
  ],
};
