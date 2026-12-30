import { bi, lectures } from "./curriculum";
type Text = ReturnType<typeof bi>;
export type Task = { q: Text; answer: number[][]; rule: Text; error: Text; options?: string[]; order?: Text[] };
export function task(
  en: string,
  zh: string,
  a: number | number[][],
  rule: string,
  rzh: string,
  err: string,
  ez: string,
  extra?: Partial<Task>,
): Task {
  return { q: bi(en, zh), answer: typeof a === "number" ? [[a]] : a, rule: bi(rule, rzh), error: bi(err, ez), ...extra };
}
export type Lesson = {
  lecture: number;
  prerequisite?: { concept: string; title: Text; hint: Text };
  tasks: (v: number) => Task[];
  transfer: Text;
  evidence: Text;
  second?: [Text, Text];
};
export const practice: Record<string, Lesson> = {
  // The lecture supplies a related practice group, not a claim about the historical syllabus.
  "basis-change": {
    lecture: 11,
    prerequisite: { concept: "span", title: bi("Span", "张成空间"), hint: bi("Linear combinations", "线性组合") },
    tasks: (v) => [
      task(
        `b₁=(1,2), b₂=(2,${4 + v}). Give the dimension of their span.`,
        `b₁=(1,2)，b₂=(2,${4 + v})。求张成空间的维数。`,
        1 + v,
        "Count independent directions. Test whether the second column is twice the first.",
        "数独立方向，检验第二列是否为第一列的两倍。",
        "A second vector adds a dimension only if it lies outside the first line.",
        "只有第二个向量落在第一条直线外时，维数才会增加。",
      ),
    ],
    transfer: bi(
      "A robot can move by any multiple of (1,2) or (2,4). Can it reach (3,5) from rest at the origin?",
      "机器人可沿 (1,2) 和 (2,4) 移动任意倍数。从原点能到达 (3,5) 吗？",
    ),
    evidence: bi(
      "Every move preserves y=2x, which the target violates. A new direction off this line would restore reachability.",
      "每次移动都保持 y=2x，目标不满足。加入直线外的新方向即可恢复平面内的可达性。",
    ),
    second: [
      bi(
        "Both actuators fail and their vectors become zero. Which destinations remain?",
        "两个执行器同时失效，方向向量都变成零，还能到达哪里？",
      ),
      bi("Every linear combination is zero. Only the starting point remains.", "所有线性组合都是零，只能留在起点。"),
    ],
  },
  "basis-change:gram-schmidt": {
    lecture: 11,
    prerequisite: {
      concept: "gram-schmidt",
      title: bi("Gram–Schmidt", "格拉姆–施密特正交化"),
      hint: bi("Projection onto a line", "直线上的正交投影"),
    },
    tasks: (v) => [
      task(
        `a₁=(1,1), a₂=(${3 + 2 * v},1). Remove the projection onto a₁. Give the residual in one row.`,
        `a₁=(1,1)，a₂=(${3 + 2 * v},1)。从 a₂ 减去沿 a₁ 的投影，一行写出余量。`,
        [[1 + v, -1 - v]],
        "Subtract a₁(a₁ᵀa₂)/(a₁ᵀa₁).",
        "减去 a₁(a₁ᵀa₂)/(a₁ᵀa₁)。",
        "The axis has squared length 2. Check that the residual components sum to zero.",
        "方向的长度平方为 2，余量的两个分量之和应为零。",
      ),
    ],
    transfer: bi(
      "Two sensors report almost the same signal. Is normalizing their tiny residual reliable?",
      "两个传感器几乎报告同一信号。把微小余量单位化可靠吗？",
    ),
    evidence: bi(
      "Subtraction can lose significant digits. Normalization magnifies relative noise. Inspect the residual relative to the input scale.",
      "相减可能丢失有效数字，单位化会放大噪声的影响。应对照输入尺度检查余量。",
    ),
    second: [
      bi("Swap the columns before orthogonalizing. What stays fixed?", "先交换两列再正交化，什么量不变？"),
      bi(
        "The span of an independent pair is unchanged. The first axis follows the new first column.",
        "线性无关向量对张成的空间不变，第一条轴改为沿新首列。",
      ),
    ],
  },
  "basis-change:qr": {
    lecture: 11,
    prerequisite: { concept: "qr", title: bi("QR decomposition", "QR 分解"), hint: bi("Orthonormal coordinates", "标准正交坐标") },
    tasks: (v) => [
      task(
        `Q=[[0,−1],[1,0]], A=[[0,−2],[1,${3 + v}]]. Enter R in A=QR, one row per line.`,
        `Q=[[0,−1],[1,0]]，A=[[0,−2],[1,${3 + v}]]。逐行填写 A=QR 中的 R。`,
        [
          [1, 3 + v],
          [0, 2],
        ],
        "Multiply A on the left by Qᵀ.",
        "用 Qᵀ 左乘 A。",
        "The rows of Qᵀ take dot products with each column of A.",
        "用 Qᵀ 的各行与 A 的各列做点积。",
      ),
    ],
    transfer: bi(
      "A least-squares design duplicates one column. Can you solve uniquely by back substitution?",
      "最小二乘设计矩阵有两列重复。能用回代求唯一解吗？",
    ),
    evidence: bi(
      "A null direction remains. A triangular pivot vanishes, even though a QR product exists. An SVD can select a minimum-norm solution.",
      "存在零空间方向。即便 QR 乘积成立，三角矩阵仍有零主元。可用 SVD 选最小范数解。",
    ),
    second: [
      bi(
        "Two libraries give opposite signs in column 1 of Q. Must one be wrong?",
        "两个库给出的 Q 第一列符号相反，一定有一个错了吗？",
      ),
      bi(
        "Flipping the corresponding row of R keeps QR fixed. Compare reconstruction and orthogonality.",
        "同步翻转 R 的对应行可保持 QR 不变。应比较重构和正交误差。",
      ),
    ],
  },
  "eigen-determinant:diagonalization": {
    lecture: 26,
    prerequisite: {
      concept: "diagonalization",
      title: bi("Diagonalization", "对角化"),
      hint: bi("Coordinates in a basis", "基下的坐标"),
    },
    tasks: (v) => [
      task(
        `Eigenvectors (1,0), (1,1) have eigenvalues 2, −1 respectively. For x=(${3 + v},1), give Ax in one row.`,
        `特征向量 (1,0)、(1,1) 的特征值分别是 2、−1。取 x=(${3 + v},1)，一行写出 Ax。`,
        [[3 + 2 * v, -1]],
        "Solve x=c₁v₁+c₂v₂, then scale each term by its eigenvalue.",
        "先解 x=c₁v₁+c₂v₂，再把各项乘以对应特征值。",
        "The two axes are oblique. Using Sᵀx would give incorrect coordinates.",
        "两轴斜交，不能用 Sᵀx 求坐标。",
      ),
    ],
    transfer: bi(
      "A recurrence uses a shear with both eigenvalues equal to one. Are all trajectories bounded?",
      "递推使用两个特征值均为 1 的剪切矩阵，所有轨迹都有界吗？",
    ),
    evidence: bi(
      "For A=[[1,1],[0,1]], Aⁿ(0,1)=(n,1). The single eigenline misses the accumulated shear.",
      "取 A=[[1,1],[0,1]]，Aⁿ(0,1)=(n,1)。仅有的特征直线无法反映累积剪切。",
    ),
    second: [
      bi("A quarter-turn has no real eigenline. Is the map singular?", "旋转 90° 没有实特征直线，矩阵奇异吗？"),
      bi(
        "Its determinant is one and rotating back gives an inverse. Real diagonalizability is a different condition.",
        "行列式为一，反向旋转就是逆变换。实对角化有不同的条件。",
      ),
    ],
  },
  "eigen-determinant:spectral-decomposition": {
    lecture: 26,
    prerequisite: {
      concept: "spectral-decomposition",
      title: bi("Spectral decomposition", "谱分解"),
      hint: bi("Unit-vector projection", "单位向量投影"),
    },
    tasks: (v) => [
      task(
        `For q=(1,1)/√2, λ=${2 + v}, x=(2,0), give the single term λqqᵀx as one row.`,
        `q=(1,1)/√2，λ=${2 + v}，x=(2,0)。一行写出单项贡献 λqqᵀx。`,
        [[2 + v, 2 + v]],
        "Compute the scalar qᵀx, multiply by q and then scale by λ.",
        "先算标量 qᵀx，再乘 q，最后乘 λ。",
        "The normalization factor appears twice in qqᵀ.",
        "qqᵀ 中单位化因子要用两次。",
      ),
    ],
    transfer: bi(
      "A covariance matrix has a repeated top eigenvalue. Is a rotated first principal axis evidence of a bug?",
      "协方差矩阵最大特征值重复。第一主轴发生旋转就表示程序出错吗？",
    ),
    evidence: bi(
      "Any orthonormal basis inside the tied eigenspace works. Compare the projector for the whole group.",
      "重特征空间内任意标准正交基都可用。应比较整组对应的投影矩阵。",
    ),
    second: [
      bi(
        "Can a symmetric map reverse one direction and still have an orthonormal eigenbasis?",
        "对称变换若翻转某个方向，还能有标准正交特征基吗？",
      ),
      bi(
        "Yes. Negative eigenvalues reverse directions. Symmetry guarantees orthogonal diagonalization independently of sign.",
        "可以。负特征值使方向翻转，对称性保证正交对角化，与符号无关。",
      ),
    ],
  },
  "pca:centered-data": {
    lecture: 26,
    prerequisite: { concept: "centered-data", title: bi("Centred data", "数据中心化"), hint: bi("Column means", "列均值") },
    tasks: (v) => [
      task(
        `Centre the rows (1,2) and (${5 + 2 * v},4) by column means. Enter two rows.`,
        `将 (1,2)、(${5 + 2 * v},4) 按列均值中心化，逐行写出结果。`,
        [
          [-2 - v, -1],
          [2 + v, 1],
        ],
        "Subtract the same mean vector from both rows.",
        "两行减去同一个均值向量。",
        "Check that each column sums to zero and row differences are unchanged.",
        "检查每列之和是否为零，行间差是否保持不变。",
      ),
    ],
    transfer: bi(
      "All sensors receive a fixed offset before fitting PCA. What happens to the centred covariance?",
      "拟合 PCA 前，所有样本都加上同一个偏移向量，中心化后的协方差怎样变化？",
    ),
    evidence: bi(
      "The mean shifts by the same amount. Subtraction cancels the offset and preserves the covariance.",
      "均值发生相同平移，减均值后偏移抵消，协方差不变。",
    ),
    second: [
      bi("Should each new prediction batch be centred using its own mean?", "每个新预测批次都应减去自己的均值吗？"),
      bi(
        "For a fixed inductive model use the training mean. Batch centring changes the representation of each sample as its neighbours change.",
        "固定的归纳模型应使用训练均值。按批次中心化会让同一样本的表示随同批样本改变。",
      ),
    ],
  },
  generalization: {
    lecture: 4,
    tasks: (v) => [
      task(
        `One fold trains on 2 and ${6 + 2 * v}, then validates on 20. What mean should centre the validation value?`,
        `一折的训练值为 2 和 ${6 + 2 * v}，验证值为 20。验证值应减去哪个均值？`,
        4 + v,
        "Estimate the centre using only the training pair.",
        "只用训练对估计中心。",
        "Including 20 leaks the held-out distribution.",
        "把 20 计入均值会泄漏留出集的分布。",
      ),
    ],
    transfer: bi(
      "A patient appears at two visits. Can random row splitting estimate performance on new patients?",
      "同一患者有两次就诊记录。随机按行切分能估计新患者上的表现吗？",
    ),
    evidence: bi(
      "One patient can span both sets. Split by patient and reserve a final test group before model selection.",
      "同一患者可能横跨两组。按患者切分，并在选模型前预留最终测试组。",
    ),
  },
  "classification:knn": {
    lecture: 6,
    tasks: (v) => [
      task(
        `From the origin to (3, ${4 + v}), give L1, L2 and L∞ distances in one row. Use four decimal places.`,
        `从原点到 (3, ${4 + v})，按 L1、L2、L∞ 顺序写一行距离，保留四位小数。`,
        [[7 + v, Math.hypot(3, 4 + v), 4 + v]],
        "Sum magnitudes, take the Euclidean length, then find the largest magnitude.",
        "依次求绝对值之和、欧氏长度和最大绝对值。",
        "For L2 take the square root after summing the squares.",
        "L2 要在平方和外开方。",
      ),
    ],
    transfer: bi(
      "A sensor changes from metres to centimetres. Does a Euclidean neighbourhood survive?",
      "一个传感器从米改用厘米，欧氏近邻会保留吗？",
    ),
    evidence: bi(
      "A single rescaled axis can change neighbour order. Convert units or fit scales on training data.",
      "单轴缩放可能改变距离排序。可统一单位或在训练集拟合尺度。",
    ),
  },
  "clustering:kmeans": {
    lecture: 8,
    tasks: (v) => [
      task(
        `One-dimensional centres are 0 and 10. Assign 1, ${3 + v} and 9 to their nearest centres, then give both updated centres in order.`,
        `一维中心为 0 和 10。将 1、${3 + v}、9 分给最近的中心，按原顺序写一行更新后的两个中心。`,
        [[2 + v / 2, 9]],
        "The mean minimizes the within-cluster sum of squares.",
        "均值最小化簇内平方和。",
        "Keep assignments fixed while updating both means.",
        "更新两个均值时先固定分配。",
      ),
    ],
    transfer: bi(
      "Can a lower sum of squares certify that two curved clusters were recovered?",
      "平方和更低能证明找回两个弯曲的簇吗？",
    ),
    evidence: bi(
      "Nearest-centre regions use straight bisectors. The objective can prefer cutting a moon across its arc. Inspect density connectivity.",
      "最近中心的区域由垂直平分线划分。目标可能偏好切断月牙，可再检查密度连通性。",
    ),
  },
  regression: {
    lecture: 11,
    tasks: (v) => [
      task(
        `Fit y=wx to (1,1) and (2,${3 + v}) by least squares. Give w.`,
        `用最小二乘拟合 y=wx，样本为 (1,1) 和 (2,${3 + v})。求 w。`,
        (7 + 2 * v) / 5,
        "Residuals are orthogonal to the column x, so xᵀx w = xᵀy.",
        "残差与列 x 正交，故 xᵀx w = xᵀy。",
        "There is no intercept. Divide the inner product by the squared column length.",
        "模型没有截距。内积应除以列长度的平方。",
      ),
      task(
        `Build the design matrix for x = −1, ${2 + v}, with columns 1, x, x² in that order.`,
        `x 取 −1 和 ${2 + v}。按 1、x、x² 的列顺序写出设计矩阵。`,
        [
          [1, -1, 1],
          [1, 2 + v, (2 + v) ** 2],
        ],
        "Apply all basis functions to each input.",
        "对每个输入分别计算全部基函数。",
        "Each input gets one row. Include the constant column.",
        "每个输入占一行，别漏掉常数列。",
      ),
    ],
    transfer: bi(
      "A quadratic fits every training point. Is it nonlinear in its parameters, and will it extrapolate?",
      "二次曲线穿过所有训练点。它对参数非线性吗？能可靠外推吗？",
    ),
    evidence: bi(
      "The design is fixed before fitting and coefficients enter linearly. Interpolation alone gives no extrapolation guarantee.",
      "拟合前设计矩阵已固定，系数线性进入模型。插值准确不能保证外推可靠。",
    ),
    second: [
      bi("What if all inputs are equal?", "若所有输入都相同呢？"),
      bi(
        "With a constant column the polynomial design has rank one. Many coefficients give the same predictions there.",
        "含常数列的多项式设计矩阵秩为一。多组系数在该点预测相同。",
      ),
    ],
  },
  "gradient-descent": {
    lecture: 13,
    tasks: (v) => [
      task(
        `For L(w)=2w² start at w=${2 + v}. Take one gradient step of size 0.1. Give the new w.`,
        `L(w)=2w²，从 w=${2 + v} 出发，步长为 0.1。求一步后的 w。`,
        0.6 * (2 + v),
        "Differentiate first, then subtract a scaled gradient.",
        "先求导，再减去步长乘梯度。",
        "The derivative is 4w. Evaluate it at the old point.",
        "导数是 4w，要在旧位置求值。",
      ),
    ],
    transfer: bi("Does doubling the step from 0.25 to 0.5 speed up this quadratic?", "本例步长从 0.25 翻倍到 0.5 会更快吗？"),
    evidence: bi(
      "The multiplier 1−4η changes from zero to −1. A nonzero start now oscillates forever.",
      "迭代乘数 1−4η 从零变为 −1。非零初值会一直振荡。",
    ),
  },
  regularization: {
    lecture: 16,
    tasks: (v) => [
      task(
        `Minimize ½(w−${4 + v})² + ½w². Give the ridge solution.`,
        `最小化 ½(w−${4 + v})² + ½w²。求岭回归解。`,
        (4 + v) / 2,
        "Set the sum of derivatives to zero.",
        "令两项导数之和为零。",
        "The derivative of ½w² contributes one more w.",
        "½w² 的导数再贡献一个 w。",
      ),
      task(
        `Minimize ½(w−${1 + v})² + 1.5|w|. Give the Lasso solution.`,
        `最小化 ½(w−${1 + v})² + 1.5|w|。求 Lasso 解。`,
        v ? 0.5 : 0,
        "Shrink the magnitude by 1.5, stopping at zero.",
        "绝对值缩小 1.5，至多缩到零。",
        "At zero the penalty subgradient ranges from −1.5 to 1.5.",
        "零点处惩罚项的次梯度范围为 −1.5 到 1.5。",
      ),
    ],
    transfer: bi(
      "Two predictors are identical. Do L1 and L2 have to split the effect equally?",
      "两个预测变量完全相同。L1、L2 都会均分效应吗？",
    ),
    evidence: bi(
      "For a fixed positive sum, nonnegative splits tie under L1. L2 uniquely prefers equal parts for a positive penalty.",
      "固定正系数和时，非负拆分的 L1 相同。惩罚强度为正时，L2 唯一偏好均分。",
    ),
  },
  "neural-networks": {
    lecture: 31,
    tasks: (v) => [
      task(
        `h=ReLU(wx), f=3h, x=${2 + v}, w=1. Give h, f, ∂f/∂w in one row.`,
        `h=ReLU(wx)，f=3h，x=${2 + v}，w=1。一行写出 h、f、∂f/∂w。`,
        [[2 + v, 6 + 3 * v, 6 + 3 * v]],
        "The preactivation is positive, so the local ReLU derivative is one.",
        "激活前的值为正，ReLU 在此处导数为一。",
        "The chain includes both the output multiplier and x.",
        "链式法则中要计入输出倍数和输入 x。",
      ),
    ],
    transfer: bi("What happens if the same unit receives only negative preactivations?", "同一单元的激活前输入若全部为负会怎样？"),
    evidence: bi(
      "ReLU sends zero gradient through this branch on every such example. Another path or a nonzero negative slope can change that.",
      "这些样本在该 ReLU 分支上的梯度均为零。其他路径或非零负半轴斜率可能改变结论。",
    ),
  },
  "neural-networks:training": {
    lecture: 32,
    tasks: (v) => [
      task(
        "48 samples in batches of #. How many updates per epoch?".replace("#", String(2 + v)),
        "48 个样本，批量大小为 #。每轮更新多少次？".replace("#", String(2 + v)),
        48 / (2 + v),
        "Divide sample count by batch size.",
        "样本总量除以批量大小。",
        "Check this step · " + "Divide sample count by batch size.",
        "检查此步 · " + "样本总量除以批量大小。",
      ),
    ],
    transfer: bi("Can more steps help if all hidden weights start identical?", "所有隐藏权重都相同时，增加步数能打破对称吗？"),
    evidence: bi(
      "With identical incoming and outgoing weights identical gradients preserve symmetry. Random initialization can break it.",
      "输入与输出权重都相同会产生相同梯度，保持对称。随机初始化可以打破对称。",
    ),
  },
  convolutions: {
    lecture: 21,
    tasks: (v) => [
      task(
        "5 × 5 input, 3 × 3 kernel, stride # and no padding. Give the output width.".replace("#", String(2 + v)),
        "输入 5 × 5，核 3 × 3，步幅 #，无填充。求输出宽度。".replace("#", String(2 + v)),
        Math.floor(2 / (2 + v)) + 1,
        "Count full windows only, including the first one.",
        "计入第一个完整窗口，舍弃不完整窗口。",
        "Check this step · " + "Count full windows only, including the first one.",
        "检查此步 · " + "计入第一个完整窗口，舍弃不完整窗口。",
      ),
    ],
    transfer: bi("What if an asymmetric edge filter is flipped?", "翻转非对称边缘核会怎样？"),
    evidence: bi(
      "A directional derivative filter can reverse sign. Symmetric kernels can hide the distinction.",
      "方向导数核可能反号。对称核会掩盖区别。",
    ),
  },
  "convolutions:cnn": {
    lecture: 33,
    tasks: (v) => [
      task(
        "Two windows contribute gradients # and −1 to one weight. Give its total gradient.".replace("#", String(2 + v)),
        "两个窗口对同一权重的梯度为 # 与 −1，求总梯度。".replace("#", String(2 + v)),
        1 + v,
        "Add both uses of the parameter.",
        "累加参数两次使用的贡献。",
        "Check this step · " + "Add both uses of the parameter.",
        "检查此步 · " + "累加参数两次使用的贡献。",
      ),
    ],
    transfer: bi("Would separate filters at each location generalize a shifted edge?", "若每个位置使用独立核，能识别平移后的边缘吗？"),
    evidence: bi(
      "An untrained position receives no update from another. Sharing transfers the feature, though pooling and borders can still matter.",
      "独立位置之间不会传递更新。共享可迁移特征，但池化和边界仍有影响。",
    ),
  },
  autodiff: {
    lecture: 34,
    tasks: (v) => [
      task(
        "u=xy, f=u²+u, x=# and y=3. Find ∂f/∂x.".replace("#", String(2 + v)),
        "u=xy，f=u²+u，x=# 且 y=3，求 ∂f/∂x。".replace("#", String(2 + v)),
        (6 * (2 + v) + 1) * 3,
        "Add both paths to u before multiplying by y.",
        "先累加 u 的两条路径，再乘 y。",
        "Check this step · " + "Add both paths to u before multiplying by y.",
        "检查此步 · " + "先累加 u 的两条路径，再乘 y。",
      ),
    ],
    transfer: bi(
      "A residual connection bypasses a layer. May we overwrite its gradient?",
      "残差连接绕过一层，可以覆盖该层输入的梯度吗？",
    ),
    evidence: bi(
      "Both paths depend on the same input. The bypass adds an identity contribution.",
      "两路都依赖同一个输入。旁路贡献单位映射。",
    ),
  },

  "clustering:dbscan": {
    lecture: 9,
    tasks: (v) => [
      task(
        "A point has # other neighbours. Give the count used for minPts.".replace("#", String(2 + v)),
        "一个点另有 # 个邻居，minPts 比较的数量是多少？".replace("#", String(2 + v)),
        3 + v,
        "Include the point itself.",
        "计入自身。",
        "Check this step · " + "Include the point itself.",
        "检查此步 · " + "计入自身。",
      ),
    ],
    transfer: bi("Should a sparse bridge join two crowds?", "稀疏桥梁会连接两个人群吗？"),
    evidence: bi(
      "A chain of core points can connect them. Border points alone cannot expand a cluster.",
      "核心点链能连接两簇。只有边界点不能扩展簇。",
    ),
  },
  "outlier-detection": {
    lecture: 10,
    tasks: (v) => [
      task(
        "Mean 1, SD 2. Absolute z-score at #?".replace("#", String(2 + v)),
        "均值 1，标准差 2，值 # 的绝对标准分数是多少？".replace("#", String(2 + v)),
        (1 + v) / 2,
        "Divide the absolute deviation by SD.",
        "绝对偏差除以标准差。",
        "Check this step · " + "Divide the absolute deviation by SD.",
        "检查此步 · " + "绝对偏差除以标准差。",
      ),
    ],
    transfer: bi("Can a healthy small community look anomalous?", "正常小群体也可能看似异常吗？"),
    evidence: bi(
      "When k exceeds its size the kth neighbour may be remote. A distance is not a posterior probability.",
      "当 k 超过群体大小，第 k 个邻居可能很远。距离不是后验概率。",
    ),
  },
  "pca:svd": {
    lecture: 27,
    tasks: (v) => [
      task(
        "Singular values of centred data are 4 and #. Give rank-one mean squared reconstruction error for 4 rows.".replace(
          "#",
          String(2 + v),
        ),
        "中心化数据奇异值为 4 和 #，四行数据秩一重构的平均平方误差是多少？".replace("#", String(2 + v)),
        (2 + v) ** 2 / 4,
        "Square discarded singular values and divide by row count.",
        "丢弃奇异值的平方和除以行数。",
        "Check this step · " + "Square discarded singular values and divide by row count.",
        "检查此步 · " + "丢弃奇异值的平方和除以行数。",
      ),
    ],
    transfer: bi("Does a repeated singular value fix a unique direction?", "重复奇异值能确定唯一方向吗？"),
    evidence: bi(
      "Rotations within the tied subspace are equally good. Compare projectors on the whole block.",
      "相同奇异值对应子空间内的旋转同样好，应比较整块投影。",
    ),
  },
  factorization: {
    lecture: 28,
    tasks: (v) => [
      task(
        "For a tile pixel with basis values [1,2] and coefficients [#,1], reconstruct the uncentred entry.".replace(
          "#",
          String(2 + v),
        ),
        "像素对应基值为 [1,2]，系数为 [#,1]，重构未中心化的元素。".replace("#", String(2 + v)),
        4 + v,
        "Take the coefficient–basis dot product.",
        "系数与基值做内积。",
        "Check this step · " + "Take the coefficient–basis dot product.",
        "检查此步 · " + "系数与基值做内积。",
      ),
    ],
    transfer: bi("Can a nonnegative representation remain dense?", "非负表示仍能稠密吗？"),
    evidence: bi(
      "All coefficients may be strictly positive. Sparsity requires a separate incentive.",
      "所有系数可以严格为正，稀疏需要额外机制。",
    ),
  },
  "factorization:recommendations": {
    lecture: 29,
    tasks: (v) => [
      task(
        "Predictions [#,8] and ratings [1,0]. Only entry one is observed. Give half squared training loss without penalties.".replace(
          "#",
          String(2 + v),
        ),
        "预测 [#,8]，评分 [1,0]，仅第一项已观测。求无惩罚的半平方训练损失。".replace("#", String(2 + v)),
        (1 + v) ** 2 / 2,
        "Mask before summing squared residuals.",
        "平方残差求和前应用掩码。",
        "Check this step · " + "Mask before summing squared residuals.",
        "检查此步 · " + "平方残差求和前应用掩码。",
      ),
    ],
    transfer: bi("Can a new user with no observations be personalized?", "没有评分的新用户能个性化吗？"),
    evidence: bi(
      "Their vector has no data gradient. A population mean can serve as fallback.",
      "没有数据梯度可用于其向量，可退回总体均值。",
    ),
  },
  "manifold-learning": {
    lecture: 30,
    tasks: (v) => [
      task(
        "A pair moves from distance 5 to #. Give its raw MDS stress contribution.".replace("#", String(2 + v)),
        "一对点从距离 5 变为 #，原始 MDS 应力贡献是多少？".replace("#", String(2 + v)),
        (3 - v) ** 2,
        "Square the distance difference once per unordered pair.",
        "无序点对的距离差平方只计一次。",
        "Check this step · " + "Square the distance difference once per unordered pair.",
        "检查此步 · " + "无序点对的距离差平方只计一次。",
      ),
    ],
    transfer: bi("Two maps show islands. Which preserves local identity?", "两张图都有孤岛，哪张保留局部关系？"),
    evidence: bi(
      "Compare original and embedded neighbours at fixed k. Gaps in t-SNE do not certify global distances.",
      "固定 k 比较原始和嵌入近邻。t-SNE 的间隔不能证明全局距离。",
    ),
  },

  "regression:robust": {
    lecture: 14,
    tasks: (v) => [
      task(
        "For Huber δ=1, r=4, x=#. Give the slope contribution.".replace("#", String(2 + v)),
        "Huber 阈值 1，r=4，x=#，斜率贡献是多少？".replace("#", String(2 + v)),
        2 + v,
        "Multiply x by the clipped derivative.",
        "x 乘截断后的导数。",
        "Check this step · " + "Multiply x by the clipped derivative.",
        "检查此步 · " + "x 乘截断后的导数。",
      ),
    ],
    transfer: bi("Can horizontal outliers still control a robust fit?", "横向异常点仍能主导稳健拟合吗？"),
    evidence: bi(
      "A bounded residual derivative still multiplies an unbounded x. Inspect leverage as well.",
      "残差导数虽有界，仍会乘以无界的 x。还要检查杠杆。",
    ),
  },
  ensembles: {
    lecture: 7,
    tasks: (v) => [
      task(
        "Of five trees, # vote positive. What fraction is positive?".replace("#", String(2 + v)),
        "五棵树中 # 棵投正类，求正类比例。".replace("#", String(2 + v)),
        (2 + v) / 5,
        "Count positive votes over all five trees.",
        "正票数除以全部五棵树。",
        "Check this step · " + "Count positive votes over all five trees.",
        "检查此步 · " + "正票数除以全部五棵树。",
      ),
    ],
    transfer: bi("Will copying a single tree reduce variance?", "复制同一棵树能降低方差吗？"),
    evidence: bi(
      "Identical errors survive every vote. Diversity depends on sampling and features.",
      "完全相同的错误会保留。多样性取决于采样和特征。",
    ),
  },
  "ensembles:boosting": {
    lecture: 24,
    tasks: (v) => [
      task(
        "With half squared loss, target # and prediction −1, what should the next tree fit?".replace("#", String(2 + v)),
        "半平方损失，目标 #，预测 −1，下一棵树拟合什么值？".replace("#", String(2 + v)),
        3 + v,
        "Negative gradient equals target minus prediction.",
        "负梯度为目标减预测。",
        "Check this step · " + "Negative gradient equals target minus prediction.",
        "检查此步 · " + "负梯度为目标减预测。",
      ),
    ],
    transfer: bi("Can AdaBoost use a stump with 50% weighted error?", "AdaBoost 能用加权错误率为 50% 的树桩吗？"),
    evidence: bi("The log odds vanish. This stump adds no information.", "对数赔率为零，该树桩没有贡献。"),
  },
  "classification:perceptron": {
    lecture: 18,
    tasks: (v) => [
      task(
        "Start at zero. Input (1,#), y=−1. Give the new row at step size 1.".replace("#", String(2 + v)),
        "初始为零，输入 (1,#)，y=−1，步长 1，写出更新后的一行。".replace("#", String(2 + v)),
        [[-1, -2 - v]],
        "Add y times the augmented input at a tie.",
        "平局时加上 y 乘增广输入。",
        "Check this step · " + "Add y times the augmented input at a tie.",
        "检查此步 · " + "平局时加上 y 乘增广输入。",
      ),
    ],
    transfer: bi("Why might a sensor with XOR labels never stop updating?", "异或标签的传感器为何可能永远更新？"),
    evidence: bi(
      "Opposite corners have the same label. No line separates the two diagonals.",
      "对角点同类，一条直线不能分开两条对角线。",
    ),
  },
  multiclass: {
    lecture: 19,
    tasks: (v) => [
      task(
        "All # logits equal 9000. Give the first Softmax probability.".replace("#", String(2 + v)),
        "# 个得分全为 9000，求首类 Softmax 概率。".replace("#", String(2 + v)),
        1 / (2 + v),
        "Subtract the maximum, then normalize all ones.",
        "减最大值后将全 1 向量归一化。",
        "Check this step · " + "Subtract the maximum, then normalize all ones.",
        "检查此步 · " + "减最大值后将全 1 向量归一化。",
      ),
    ],
    transfer: bi("Does a common shift identify unique biases?", "共同平移后偏置唯一吗？"),
    evidence: bi(
      "The exponential factor cancels. A shared bias shift is unidentifiable without another constraint.",
      "指数公因子抵消。没有其他约束时共同偏移不可辨识。",
    ),
  },
  kernels: {
    lecture: 22,
    tasks: (v) => [
      task(
        "For # validation and 7 training rows, enter cross-kernel dimensions as one row.".replace("#", String(2 + v)),
        "# 个验证样本与 7 个训练样本，一行写出交叉核矩阵维度。".replace("#", String(2 + v)),
        [[2 + v, 7]],
        "Each validation row compares to every training row.",
        "每个验证样本与每个训练样本比较。",
        "Check this step · " + "Each validation row compares to every training row.",
        "检查此步 · " + "每个验证样本与每个训练样本比较。",
      ),
    ],
    transfer: bi("Would a validation-only Gram matrix predict a new batch?", "只计算验证集内部的 Gram 矩阵能预测新批次吗？"),
    evidence: bi(
      "The coefficients index training points. Use validation × train, choose lowest validation error and reserve test for confirmation.",
      "系数对应训练点。使用验证 × 训练矩阵，按验证误差最小选择，测试只做最终确认。",
    ),
  },
  "classification:bernoulli": {
    lecture: 5,
    tasks: (v) => [
      task(
        "A word occurs in # of 5 class documents. Find its smoothed probability at a=1.".replace("#", String(2 + v)),
        "一类的 5 篇文档中有 # 篇出现某词，a=1 时平滑概率是多少？".replace("#", String(2 + v)),
        (3 + v) / 7,
        "Add one to the count and two to the denominator.",
        "分子加一，分母加二。",
        "Check this step · " + "Add one to the count and two to the denominator.",
        "检查此步 · " + "分子加一，分母加二。",
      ),
    ],
    transfer: bi(
      "An in-vocabulary token is new to one class. Can it overturn a prediction?",
      "词表中的词从未在某类出现，它能改变预测吗？",
    ),
    evidence: bi(
      "Without smoothing a single zero annihilates the likelihood. A token outside the entire vocabulary is ignored.",
      "不平滑时一个零会抹去整个似然。完全不在词表的词则被忽略。",
    ),
  },
  "bayes-mle:map": {
    lecture: 25,
    tasks: (v) => [
      task(
        "Gaussian noise s=# and prior τ=2. Give ridge λ for half SSE.".replace("#", String(2 + v)),
        "高斯噪声 s=#，高斯先验 τ=2。半残差平方和对应的岭 λ 为多少？".replace("#", String(2 + v)),
        (2 + v) ** 2 / 4,
        "Match variances, not standard deviations.",
        "用方差之比。",
        "Check this step · " + "Match variances, not standard deviations.",
        "检查此步 · " + "用方差之比。",
      ),
    ],
    transfer: bi("Does heavy-tailed noise imply sparse coefficients?", "重尾噪声意味着系数稀疏吗？"),
    evidence: bi(
      "The noise controls residual loss. Sparsity needs a coefficient constraint or prior.",
      "噪声决定残差损失。稀疏性来自系数约束或先验。",
    ),
  },
  "feature-selection": {
    lecture: 15,
    tasks: (v) => [
      task(
        "Gaussian regression has # slopes, unknown intercept and variance. Give k.".replace("#", String(2 + v)),
        "高斯回归有 # 个斜率，截距和方差未知，求 k。".replace("#", String(2 + v)),
        4 + v,
        "Include both nuisance parameters.",
        "另计截距与方差。",
        "Check this step · " + "Include both nuisance parameters.",
        "检查此步 · " + "另计截距与方差。",
      ),
    ],
    transfer: bi("Can searching thousands of noise columns before CV inflate scores?", "在交叉验证前搜索上千个噪声列会虚高得分吗？"),
    evidence: bi(
      "Validation labels influenced the shortlist. Repeat selection within each training fold.",
      "验证标签影响了候选列表。每折应仅在训练部分重做筛选。",
    ),
  },
  "data-exploration": {
    lecture: 2,
    tasks: (v) => [
      task(
        "Median of 1, #, 90?".replace("#", String(2 + v)),
        "1、#、90 的中位数？".replace("#", String(2 + v)),
        2 + v,
        "Order the observations and take the middle.",
        "排序后取中间值。",
        "Check this step · " + "Order the observations and take the middle.",
        "检查此步 · " + "排序后取中间值。",
      ),
    ],
    transfer: bi("What if one reading is multiplied by a thousand?", "单个读数误放大千倍会怎样？"),
    evidence: bi(
      "The mean and plot scale can move sharply while the middle rank barely changes. Check units.",
      "均值和坐标尺度可能剧变，中间次序变化很小。应核对单位。",
    ),
  },
  "data-exploration:features": {
    lecture: 20,
    tasks: (v) => [
      task(
        "Training mean 1, SD 2. Standardize validation value #.".replace("#", String(2 + v)),
        "训练均值 1，标准差 2，标准化验证值 #。".replace("#", String(2 + v)),
        (1 + v) / 2,
        "Subtract the training mean and divide by training scale.",
        "减训练均值，除训练尺度。",
        "Check this step · " + "Subtract the training mean and divide by training scale.",
        "检查此步 · " + "减训练均值，除训练尺度。",
      ),
    ],
    transfer: bi("Can we add a one-hot column only at deployment?", "部署时才增加独热列可以吗？"),
    evidence: bi(
      "A trained coefficient vector expects the original width. Reserve an unknown bucket or define an all-zero policy.",
      "已训练的系数向量维度固定。应预留未知类或规定全零编码。",
    ),
  },

  "classification:tree": {
    lecture: 3,
    tasks: (v) => [
      task(
        `Labels 0,0,1,1 at x = 1,2,3,4. Entropy gain in bits for x ≤ ${v ? 1.5 : 2.5}?`,
        `x 为 1,2,3,4，标签为 0,0,1,1。按 x ≤ ${v ? 1.5 : 2.5} 切分，信息增益是多少比特？`,
        v ? 1 - 0.75 * Math.log2(3) + 0.5 : 1,
        "Subtract child entropies weighted by sample share from one bit.",
        "从 1 比特中减去按样本比例加权的子节点熵。",
        "Check the child weights and use log base 2.",
        "检查子节点权重，并使用以 2 为底的对数。",
      ),
      task(
        "Order the stump search.",
        "按顺序排列树桩搜索步骤。",
        [[2, 3, 1]],
        "Sort once, scan counts, then maximize gain. One feature costs O(n log n) vs O(n²) for repeated recounting.",
        "先排序，再扫描累积计数，最后最大化增益。单特征复杂度从反复计数的 O(n²) 降至 O(n log n)。",
        "Counts must correspond to sorted prefixes.",
        "计数要对应有序前缀。",
        { order: [bi("Choose best gain", "选最大增益"), bi("Sort", "排序"), bi("Scan counts", "扫描计数")] },
      ),
    ],
    transfer: bi(
      "All readings of the only sensor are identical. Can a stump split the sample?",
      "唯一传感器的读数完全相同，树桩还能分裂吗？",
    ),
    evidence: bi(
      "Any threshold leaves an empty child. Stop at a leaf even with mixed labels.",
      "任何阈值都会产生空子节点，即使标签混杂也要停止。",
    ),
  },
  "classification:trace": {
    lecture: 18,
    tasks: (v) => {
      const x = v ? 4 : 2;
      return [
        task(
          `F has ${x} rows and 3 columns. Choose the shape of Fᵀ(p−y), with column vectors.`,
          `F 有 ${x} 行 3 列，p 和 y 为列向量。选择 Fᵀ(p−y) 的形状。`,
          2,
          "The transpose contracts the sample axis.",
          "转置后沿样本轴求和。",
          "One entry per parameter must remain.",
          "每个参数应保留一项。",
          { options: [x + " × 1", "3 × 1", "3 × " + x] },
        ),
        task(
          `F=[[1,0],[1,${x}]], y=[0,1], w=0, η=0.2, λ=0. Give the new (bias, slope) in one row after one mean logistic step.`,
          `F=[[1,0],[1,${x}]]，y=[0,1]，w=0，η=0.2，λ=0。按平均逻辑损失走一步，一行写出新截距和斜率。`,
          [[0, 0.05 * x]],
          "At zero both probabilities are ½. Average row gradients once and subtract η times the result.",
          "零点两概率均为 ½。对逐行梯度只求一次平均，再减去 η 倍梯度。",
          "The two bias terms cancel. Check the sign and whether you divided by n twice.",
          "两个截距项抵消。检查符号，是否多除了一次 n？",
        ),
        task(
          `At w=(${x},3), λ=0.5, give only the penalty gradient in one row.`,
          `w=(${x},3)，λ=0.5，一行写出惩罚项梯度。`,
          [[0, 1.5]],
          "Multiply by λD with D=diag(0,1).",
          "乘以 λD，其中 D=diag(0,1)。",
          "The intercept is exempt.",
          "截距不受惩罚。",
        ),
        task(
          "F=[[1,0],[1,".concat(
            String(x),
            "]], y=[0,1]. At zero weights, approximate the slope derivative of mean logistic loss by central differences with h=0.001 (4 decimals).",
          ),
          "F=[[1,0],[1," + x + "]]，y=[0,1]。零权重时用 h=0.001 的中心差分近似平均逻辑损失对斜率的导数（四位小数）。",
          -x / 4,
          "Subtract losses at ±h and divide by 2h. The even part cancels and the linear part gives −x/4.",
          "取 ±h 处的损失差除以 2h。偶函数部分抵消，线性项给出 −x/4。",
          "Use the two opposite perturbations on the slope only.",
          "只对斜率做正负两个扰动。",
        ),
      ];
    },
    transfer: bi(
      "Duplicate every row of a regularized training set. Does the optimum change for a sum? For a mean?",
      "将有正则项的训练集逐行复制一遍。使用求和与平均，最优解各会怎样变化？",
    ),
    evidence: bi(
      "A mean is unchanged. A sum doubles only the data term, effectively halving λ. Double λ to preserve the trade-off.",
      "平均保持不变。求和只会将数据项翻倍，相当于 λ 减半。同步将 λ 翻倍可保留权衡。",
    ),
  },
  "pca:quiet": {
    lecture: 26,
    tasks: (v) => [
      task(
        `Four equally likely (±10, ±${v ? 2 : 1}) points. Labels follow sign(x₂). With only PC1, what is the best deterministic accuracy in percent?`,
        `四个等概率点 (±10, ±${v ? 2 : 1})，标签由 x₂ 符号决定。仅用第一主成分，最优确定性准确率为百分之几？`,
        50,
        "PC1 is horizontal. Each score contains one point of each class. At most two of four can be right.",
        "第一主方向水平。每个得分对应两种标签，各对一个，四个中最多对两个。",
        "Count labels at each score. Explained variance measures another objective.",
        "逐个得分数标签。解释方差度量的是另一个目标。",
      ),
      task(
        `Four equally likely points (±10, ±${v ? 2 : 1}). Give the variance fraction (0–1) retained by PC1.`,
        `四个等概率点 (±10, ±${v ? 2 : 1})，求第一主成分保留的方差比例（0 到 1）。`,
        100 / (v ? 104 : 101),
        "Divide the larger coordinate variance by their sum.",
        "较大坐标方差除以总方差。",
        "Square each amplitude before adding.",
        "先平方各幅度再相加。",
      ),
    ],
    transfer: bi(
      "Extension · A device stores only PC1. Deployment labels switch from horizontal to vertical sign. Can retraining recover them?",
      "拓展 · 设备只存第一主成分。部署后标签从水平符号改由竖直符号决定，重训能恢复吗？",
    ),
    evidence: bi(
      "On this rectangle opposite labels share the same saved score. Reconstruction optimizes average squared distance. No deterministic decoder can undo a collision. Horizontal labels would survive.",
      "在这个矩形上，相反标签共享得分。重构优化平均平方距离，确定性解码无法逆转碰撞。若标签取水平符号则可以保留。",
    ),
  },
};
// Reuse path prompts when the concept already has one. These extensions cover new concepts.
export const extensions: Record<string, [Text, Text]> = {
  "decision-trees": [
    bi("All useful structure is XOR. Should a greedy tree split on zero gain?", "若结构为异或，贪心树应接受零增益吗？"),
    bi(
      "Neither axis helps alone. A zero-gain first split could unlock two pure second splits, which the positive-gain rule misses.",
      "单轴没有信息。首层零增益可能让下一层分纯，严格正增益规则会错过它。",
    ),
  ],
  "naive-bayes": [
    bi("Duplicate a token ten times. Does the posterior change?", "同一词重复十遍，后验改变吗？"),
    bi(
      "A Bernoulli feature was already one. A count model would instead observe new events.",
      "伯努利特征已经是 1。计数模型才会观察到新事件。",
    ),
  ],
  ensembles: [
    bi("A row is missing from every bootstrap sample. Can we score it?", "所有自助样本都漏掉某行，还能评分吗？"),
    bi(
      "Every tree is out of bag for this row. With no out-of-bag trees, exclude the row and report coverage.",
      "每棵树都能给该行袋外预测。反过来若没有袋外树，应排除该行并报告覆盖量。",
    ),
  ],
  dbscan: [
    bi("Reduce ε to zero for distinct observations with minPts=2. What remains?", "样本互异且 minPts=2，ε 降为零会怎样？"),
    bi(
      "Each neighbourhood contains only its centre. No core exists, so all points become noise.",
      "邻域只含自身，没有核心点，全部为噪声。",
    ),
  ],
  "robust-regression": [
    bi("What if every observation receives zero weight?", "若所有样本权重为零会怎样？"),
    bi("Every line minimizes zero weighted loss. The fit is unidentifiable.", "所有直线加权损失均为零，无法辨识拟合。"),
  ],
  "map-estimate": [
    bi("Let the Gaussian prior variance grow. What becomes of MAP?", "高斯先验方差增大时，MAP 怎样变化？"),
    bi(
      "With fixed observation variance the penalty weight tends to zero. For an identifiable Gaussian location this approaches MLE.",
      "固定观测方差，惩罚权重趋零。可辨识的高斯位置估计趋近 MLE。",
    ),
  ],
  convolution: [
    bi("Will stride two preserve an alternating stripe texture?", "步幅为 2 能保留交替条纹吗？"),
    bi(
      "Subsampling can pick only one phase. Inspect the input and filter response before interpreting a flat output.",
      "下采样可能只取一个相位。解释平坦输出前先看输入与滤波结果。",
    ),
  ],
  "low-rank": [
    bi("Double a dictionary column and halve its coefficients. What changes?", "字典一列翻倍，对应系数减半，什么改变了？"),
    bi(
      "Reconstruction stays fixed but the L1 charge drops. Bounds on columns prevent this shortcut.",
      "重构不变但 L1 惩罚减小，因此要限制列尺度。",
    ),
  ],
  recommendations: [
    bi("An explicit zero replaces a missing rating. Does training change?", "用真实零分替换缺失值会改变训练吗？"),
    bi(
      "A zero rating has a residual and updates both factors. A missing entry contributes no data term.",
      "零分有残差，会更新两个因子。缺失项没有数据损失。",
    ),
  ],
  mds: [
    bi("Two islands have no graph path. Can Isomap estimate their gap?", "两岛的图不连通，Isomap 能估计间隔吗？"),
    bi(
      "The graph distance is infinite. A larger k can connect components but may introduce shortcuts.",
      "图距离无穷。增大 k 可能连接分量，也可能产生捷径。",
    ),
  ],
  "computational-graph": [
    bi("Delete the direct u branch. What changes at x=2, y=3?", "删除直接的 u 支路，x=2、y=3 时怎样变化？"),
    bi("The adjoint of u falls from 13 to 12. The x derivative becomes 36.", "u 的伴随量由 13 降到 12，对 x 的导数变成 36。"),
  ],
  svm: [
    bi("In a three-way OvR model all probabilities exceed one half. Is this an error?", "三类 OvR 中所有概率都超过一半，一定有错吗？"),
    bi(
      "The binary probabilities are independent estimates. Unlike a Softmax row, they have no shared denominator.",
      "各二分类概率独立估计，没有 Softmax 的共同分母。",
    ),
  ],
  sparsity: [
    bi("Which of L0, L1 and squared L2 keep a convex loss convex?", "L0、L1 和平方 L2 中，哪些保留损失的凸性？"),
    bi(
      "Nonnegative multiples of L1 and squared L2 are convex. L0 jumps at zero and fails the midpoint test.",
      "非负倍数的 L1 和平方 L2 凸。L0 在零点跳跃，不满足中点不等式。",
    ),
  ],
  "expectation-variance": [
    bi("If all training measurements match, what does standardization return?", "训练测量值全相等，标准化会怎样？"),
    bi(
      "The standard deviation vanishes. Remove the constant column or define a separate handling rule.",
      "标准差为零。删除常数列或明确单独的处理规则。",
    ),
  ],
  generalization: [
    bi("Can validation data define the imputation mean?", "可以用验证集确定填补均值吗？"),
    bi(
      "For an inductive evaluation, fit the mean on training rows only and apply that fixed value to validation.",
      "归纳评估时仅在训练行上求均值，验证时使用固定值。",
    ),
  ],
};
export function lessonFor(key: string) {
  return Object.hasOwn(practice, key)
    ? practice[key]
    : key === "classification:logistic"
      ? practice["classification:trace"]
      : undefined;
}
export function topic(key: string) {
  const lesson = lessonFor(key);
  const related = lectures.find((l) => l.no === lesson?.lecture);
  const foundation = lesson?.prerequisite;
  return related && foundation
    ? { ...related, concept: foundation.concept, title: foundation.title, skill: foundation.hint }
    : related;
}
export function check(input: string, expected: number[][]) {
  const rows = input
    .trim()
    .split(/[;；\n]/)
    .map((s) => s.trim().split(/\s*[,，]\s*|\s+/));
  if (rows.some((r) => r.some((x) => !x || !Number.isFinite(Number(x))))) return "invalid";
  if (rows.length !== expected.length || rows.some((r, i) => r.length !== expected[i].length)) return "shape";
  return rows.every((r, i) => r.every((x, j) => Math.abs(+x - expected[i][j]) <= 1e-5 + 1e-4 * Math.abs(expected[i][j])))
    ? "pass"
    : "retry";
}
