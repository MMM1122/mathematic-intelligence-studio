import type { LearningContent } from "@/components/learning/types";

export const generalizationContent: LearningContent = {
  intuition: {
    en: "Training error answers 'how well did I memorise?'. What we want is 'how well will I do on data I have not seen?'. Cross-validation estimates that by repeatedly hiding part of the data, but only if nothing about the hidden part leaks into training, and only if future data looks like past data.",
    zh: "训练误差回答“我记得多好”，我们真正关心的是“在没见过的数据上表现如何”。交叉验证通过反复隐藏一部分数据来估计这一点，前提是隐藏部分的信息没有泄漏进训练，而且未来数据与过去数据相似。",
  },
  mechanism: [
    { en: "k-fold CV: split the data into k folds; for each fold, train on the other k−1 and measure error on it; average the k errors.", zh: "k 折交叉验证：把数据分成 k 折；每次用其余 k−1 折训练、在该折上测误差；对 k 个误差取平均。" },
    { en: "Every decision that looks at labels (feature selection, scaling fitted on labels, hyperparameter search) is part of training and must be repeated inside each fold.", zh: "任何查看标签的决策（特征选择、超参数搜索等）都是训练的一部分，必须在每一折内部重复进行。" },
    { en: "CV estimates error on the same distribution the data came from. If test inputs move to a region the model never saw (covariate shift), the estimate can be badly optimistic.", zh: "交叉验证估计的是数据来源分布上的误差。若测试输入移到模型从未见过的区域（协变量偏移），估计可能严重偏乐观。" },
  ],
  math: [
    { title: { en: "CV estimate", zh: "交叉验证估计" }, tex: "\\widehat{\\text{Err}}_{\\text{CV}} = \\frac1k\\sum_{f=1}^{k} \\frac{1}{|V_f|}\\sum_{i\\in V_f}\\big(y_i - \\hat f^{(-f)}(x_i)\\big)^2" },
    { title: { en: "Why selection before CV leaks", zh: "为何在 CV 之前选择特征会泄漏" }, tex: "\\text{choose } S = \\arg\\max_{|S|=m}\\ \\sum_{j\\in S}|\\text{corr}(x_j, y)| \\text{ using all } i \;\\Rightarrow\; V_f \\text{ influenced } S", text: { en: "With p = 300 pure-noise features and n = 50, some features correlate with y by chance. Choosing them on all rows lets every validation fold help pick the features that fit it.", zh: "当 p = 300 个纯噪声特征、n = 50 时，总有特征偶然与 y 相关。用全部数据挑选它们，等于让每个验证折参与挑选适合自己的特征。" } },
    { title: { en: "Covariate shift", zh: "协变量偏移" }, tex: "p_{\\text{test}}(x) \\ne p_{\\text{train}}(x),\\qquad p_{\\text{test}}(y\\mid x) = p_{\\text{train}}(y\\mid x)" },
  ],
  code: [
    {
      title: { en: "Selection inside the CV loop (illustrative)", zh: "在 CV 循环内部做选择（示意）" },
      python: `for f in range(k):
    tr, va = fold != f, fold == f
    cols = top_correlated(X[tr], y[tr], m)   # uses training folds only
    model = LinearRegression().fit(X[tr][:, cols], y[tr])
    errs.append(mse(y[va], model.predict(X[va][:, cols])))
cv_error = np.mean(errs)
# scikit-learn: put the selector in a Pipeline and pass the pipeline to cross_val_score`,
    },
  ],
  experiment: [
    { kind: "predict", prompt: { en: "In the leakage tab, what should an honest estimate be, given that y is pure noise?", zh: "在泄漏选项卡中，既然 y 是纯噪声，诚实的估计应该是多少？" }, answer: { en: "At least the variance of y (≈ 1): no model can beat predicting the mean. The leaky estimate comes out far lower, which is impossible on new data.", zh: "至少是 y 的方差（≈ 1）：没有模型能胜过预测均值。泄漏的估计远低于此，这在新数据上是不可能的。" } },
    { kind: "conditions", prompt: { en: "When can CV error be trusted as an estimate of future error?", zh: "何时可以把 CV 误差当作未来误差的估计？" }, answer: { en: "When rows are independent draws from the same distribution as future data, and every label-dependent step happens inside the folds.", zh: "当样本是来自与未来数据相同分布的独立抽样，且所有依赖标签的步骤都在折内完成时。" } },
    { kind: "falsify", prompt: { en: "Claim: 'the degree with lowest CV error has the lowest fresh-data error.' Can you find a seed where it fails?", zh: "命题：“CV 误差最低的阶数在新数据上误差也最低。”能找到反例种子吗？" }, answer: { en: "Often yes with small n: CV is a noisy estimate (see its ± standard error), so neighbouring degrees can swap order.", zh: "n 较小时常常可以：CV 是有噪声的估计（见其 ± 标准误），相邻阶数可能互换顺序。" } },
  ],
};
