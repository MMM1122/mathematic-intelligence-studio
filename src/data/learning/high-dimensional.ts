import type { LearningContent } from "@/components/learning/types";

export const highDimContent: LearningContent = {
  intuition: {
    en: "Our intuition was trained in two and three dimensions. In hundreds of dimensions, random points are all roughly the same distance apart, almost all of a ball's volume lives in a thin skin near its surface, and a cube's corners hold nearly all of its volume. Methods built on 'nearby' points feel this first.",
    zh: "我们的直觉来自二维和三维。在数百维中，随机点之间的距离几乎都一样，球的体积几乎都集中在表面附近的薄层里，立方体的体积几乎都在角上。依赖“邻近”点的方法最先受到影响。",
  },
  mechanism: [
    { en: "Squared distance between random points is a sum of $d$ independent terms, so its mean grows like $d$ while its standard deviation grows like $\\sqrt d$: relative spread shrinks like $1/\\sqrt d$.", zh: "随机点间距离的平方是 $d$ 个独立项之和，均值随 $d$ 增长而标准差随 $\\sqrt d$ 增长：相对离散度按 $1/\\sqrt d$ 缩小。" },
    { en: "The unit ball's share of its bounding cube is $\\pi^{d/2}/(\\Gamma(d/2+1)\\,2^d)$, which goes to zero faster than exponentially.", zh: "单位球占其外接立方体的比例为 $\\pi^{d/2}/(\\Gamma(d/2+1)\\,2^d)$，比指数更快地趋于零。" },
    { en: "Euclidean distance adds squared differences across features. A feature in large units, or many irrelevant features, can drown the informative ones; standardising fixes the first problem but not the second.", zh: "欧氏距离把各特征的平方差相加。单位很大的特征或大量无关特征会淹没有用特征；标准化能解决前者，不能解决后者。" },
  ],
  math: [
    { title: { en: "Volume ratio (exact)", zh: "体积比（精确）" }, tex: "\\frac{\\text{vol}(B_d)}{\\text{vol}([-1,1]^d)} = \\frac{\\pi^{d/2}}{\\Gamma(\\tfrac d2+1)\\,2^d}" },
    { title: { en: "Thin shell (exact)", zh: "薄壳（精确）" }, tex: "\\frac{\\text{vol}(B_d) - \\text{vol}((1-\\varepsilon)B_d)}{\\text{vol}(B_d)} = 1 - (1-\\varepsilon)^d \\to 1" },
    { title: { en: "Concentration of distances (uniform cube)", zh: "距离集中（均匀立方体）" }, tex: "\\mathbb E\\|x-x'\\|^2 = \\frac d6,\\qquad \\frac{\\text{sd}(\\|x-x'\\|^2)}{\\mathbb E\\|x-x'\\|^2} = \\sqrt{\\tfrac{7}{5d}}", text: { en: "For x, x′ uniform in [0,1]^d: each coordinate contributes (x_k − x′_k)², with mean 1/6 and variance 7/180.", zh: "x, x′ 在 [0,1]^d 中均匀：每个坐标贡献 (x_k − x′_k)²，均值 1/6、方差 7/180。" } },
  ],
  code: [
    {
      title: { en: "Measuring distance concentration (illustrative)", zh: "测量距离集中（示意）" },
      python: `from scipy.spatial.distance import pdist
for d in [2, 10, 100, 1000]:
    D = pdist(rng.random((100, d)))
    print(d, (D.max() - D.min()) / D.min(), D.std() / D.mean())`,
    },
    {
      title: { en: "Standardise before k-NN (illustrative)", zh: "k-NN 之前标准化（示意）" },
      python: `from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler
model = make_pipeline(StandardScaler(), KNeighborsClassifier(5))  # scaler fitted on training folds only`,
    },
  ],
  experiment: [
    { kind: "predict", prompt: { en: "At d = 1000, what will the histogram of distances divided by their mean look like?", zh: "d = 1000 时，距离除以均值后的直方图是什么样？" }, answer: { en: "A narrow spike near 1: the nearest and farthest pairs differ by only a few percent.", zh: "在 1 附近的窄峰：最近和最远的点对只相差几个百分点。" } },
    { kind: "failure", prompt: { en: "Add 50 irrelevant dimensions and standardise. Does k-NN recover?", zh: "加入 50 个无关维度并标准化，k-NN 能恢复吗？" }, answer: { en: "Not fully: standardising equalises scales, so the 50 noise features now each weigh as much as the 2 informative ones. Removing irrelevant features is a different problem.", zh: "不能完全恢复：标准化使尺度相同，50 个噪声特征现在与 2 个有用特征权重相同。去除无关特征是另一个问题。" } },
    { kind: "conditions", prompt: { en: "Does distance concentration doom every high-dimensional problem?", zh: "距离集中是否注定让所有高维问题失败？" }, answer: { en: "No. It describes independent, uniformly spread features. Real data often lies near a low-dimensional structure (compare PCA), where distances stay informative.", zh: "不是。它描述的是独立、均匀分布的特征。真实数据常位于低维结构附近（参见 PCA），那里的距离仍然有信息量。" } },
  ],
};
