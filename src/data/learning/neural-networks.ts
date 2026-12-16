import type { LearningContent } from "@/components/learning/types";

export const neuralContent: LearningContent = {
  intuition: {
    en: "A neural network bends the input space one layer at a time: multiply by a matrix, add a bias, squash each coordinate. After a few bends a curved boundary in the original plane becomes a straight line in the last hidden layer, where a logistic unit can cut it.",
    zh: "神经网络一层一层地弯折输入空间：乘矩阵、加偏置、逐坐标压缩。弯折几次之后，原平面中的弯曲边界在最后一个隐藏层中变成直线，逻辑单元就可以把它切开。",
  },
  mechanism: [
    { en: "Forward pass: $z^{(l)} = W^{(l)} a^{(l-1)} + b^{(l)}$, $a^{(l)} = h(z^{(l)})$. The output unit uses a sigmoid, so the network outputs $P(y=1\\mid x)$.", zh: "前向传播：$z^{(l)} = W^{(l)} a^{(l-1)} + b^{(l)}$，$a^{(l)} = h(z^{(l)})$。输出单元使用 sigmoid，所以网络输出 $P(y=1\\mid x)$。" },
    { en: "The loss is cross-entropy. Backpropagation applies the chain rule from the output back to the input, reusing every intermediate value from the forward pass.", zh: "损失为交叉熵。反向传播从输出到输入应用链式法则，复用前向传播中的每个中间值。" },
    { en: "Each layer's error signal $\\delta^{(l)}$ is the next layer's signal, pulled back through $W^{(l+1)\\top}$ and multiplied by $h'(z^{(l)})$. If $h'$ is small (saturated sigmoid), the product shrinks layer after layer: vanishing gradients.", zh: "每层的误差信号 $\\delta^{(l)}$ 是下一层信号经 $W^{(l+1)\\top}$ 拉回并乘以 $h'(z^{(l)})$。若 $h'$ 很小（sigmoid 饱和），乘积会一层层变小：梯度消失。" },
    { en: "Hidden units become features. The tiles below show what each first-layer unit computes over the plane; the output layer only combines them.", zh: "隐藏单元成为特征。下方小图显示第一层每个单元在平面上的计算结果；输出层只是把它们组合起来。" },
  ],
  math: [
    { title: { en: "Output error (sigmoid + cross-entropy)", zh: "输出误差（sigmoid + 交叉熵）" }, tex: "L = \\log(1+e^{z}) - yz \;\\Rightarrow\; \\delta^{(L)} = \\frac{\\partial L}{\\partial z^{(L)}} = \\sigma(z^{(L)}) - y" },
    { title: { en: "Backpropagation recursion", zh: "反向传播递推" }, tex: "\\delta^{(l)} = h'(z^{(l)}) \\odot \\big(W^{(l+1)\\top}\\delta^{(l+1)}\\big),\\qquad \\frac{\\partial L}{\\partial W^{(l)}} = \\delta^{(l)}\\,a^{(l-1)\\top},\\qquad \\frac{\\partial L}{\\partial b^{(l)}} = \\delta^{(l)}" },
    { title: { en: "Why sigmoids vanish", zh: "为什么 sigmoid 会消失" }, tex: "\\sigma'(z) = \\sigma(z)(1-\\sigma(z)) \\le \\tfrac14", text: { en: "Each sigmoid layer multiplies the signal by at most 1/4 (times the weights). This is an upper bound on one factor, not a proof that training fails; initialisation and weight sizes matter.", zh: "每个 sigmoid 层最多把信号乘以 1/4（再乘权重）。这是单个因子的上界，并不证明训练必然失败；初始化和权重大小同样重要。" } },
    { title: { en: "Non-convexity", zh: "非凸性" }, tex: "L(W) \\text{ is non-convex in } W", text: { en: "Different seeds can reach different solutions with different losses. Gradient descent has no global-optimum guarantee here.", zh: "不同种子可能得到损失不同的解。这里梯度下降没有全局最优保证。" } },
  ],
  code: [
    {
      title: { en: "One training step, written out (illustrative NumPy)", zh: "一步训练的展开写法（示意 NumPy）" },
      python: `# forward
a = [X]
for l, (W, b) in enumerate(layers):
    z = a[-1] @ W.T + b
    a.append(sigmoid(z) if l == L - 1 else np.tanh(z))
# backward
delta = a[-1] - y[:, None]                 # sigmoid + cross-entropy
for l in reversed(range(L)):
    W, b = layers[l]
    dW = delta.T @ a[l] / n
    db = delta.mean(0)
    if l > 0:
        delta = (delta @ W) * (1 - a[l] ** 2)  # tanh'(z) = 1 − tanh²(z)
    layers[l] = (W - eta * dW, b - eta * db)`,
      mapping: [
        { math: "\\delta^{(L)} = \\sigma(z) - y", code: "delta = a[-1] - y[:, None]" },
        { math: "\\partial L/\\partial W^{(l)} = \\delta^{(l)} a^{(l-1)\\top}", code: "dW = delta.T @ a[l] / n" },
        { math: "\\delta^{(l)} = h'(z^{(l)})\\odot W^{(l+1)\\top}\\delta^{(l+1)}", code: "delta = (delta @ W) * (1 - a[l] ** 2)" },
      ],
    },
  ],
  experiment: [
    { kind: "predict", prompt: { en: "With 1 hidden layer of 2 units on 'circles', can the network separate the classes?", zh: "只有 1 个隐藏层、2 个单元时，网络能分开 circles 吗？" }, answer: { en: "Usually not: two tanh units give at most two soft half-planes, and a ring needs at least three to enclose the centre.", zh: "通常不能：两个 tanh 单元最多给出两个软半平面，而包围圆心至少需要三个。" } },
    { kind: "failure", prompt: { en: "Use 4 hidden layers with the sigmoid activation. Watch the per-layer gradient chart. What happens to the first layer?", zh: "使用 4 个隐藏层与 sigmoid 激活，观察逐层梯度图。第一层会怎样？" }, answer: { en: "Its gradient norm is typically orders of magnitude smaller than the last layer's, so it barely learns. Switching to tanh or ReLU narrows the gap.", zh: "它的梯度范数通常比最后一层小几个数量级，几乎学不动。换成 tanh 或 ReLU 会缩小差距。" } },
    { kind: "what-if", prompt: { en: "Train twice with different seeds and the same settings. Do you get the same boundary?", zh: "用不同种子、相同设置训练两次，边界相同吗？" }, answer: { en: "Generally not. The loss is non-convex, and different initial weights lead to different local solutions.", zh: "一般不同。损失非凸，不同初始权重会到达不同的局部解。" } },
  ],
};
