"""Math in Motion · Entropy and a stump · 熵与树桩
python3 A1-reference.py   (NumPy)
"""
import numpy as np


def entropy(counts):
    """Counts [C] → bits. Empty totals give 0. / 类别计数，空总数返回零。"""
    p = counts[counts > 0] / max(1, counts.sum())
    return -np.sum(p * np.log2(p))


def stump(x, y):
    """Binary labels y and feature x, both [n]. Return threshold and gain. No split → (None,0). / 返回阈值和增益，无切分则返回 (None,0)。"""
    idx = x.argsort(kind='stable')
    x, y = x[idx], y[idx]
    total = np.bincount(y, minlength=2)
    left = np.zeros(2, dtype=int)
    best = None, 0.
    for i in range(1, len(y)):
        left[y[i-1]] += 1
        if x[i] == x[i-1]:
            continue
        gain = entropy(total) - (i*entropy(left)+(len(y)-i)*entropy(total-left))/len(y)
        if gain > best[1]:
            best = (x[i]+x[i-1])/2, gain
    return best


def check():
    x = np.arange(1, 5)
    y = np.array([0, 0, 1, 1])
    assert entropy(np.array([0, 0])) == 0
    np.testing.assert_allclose(stump(x, y), [2.5, 1])
    assert stump(x*0, y) == (None, 0)
    # Compare rescanning every candidate with sorted prefix counts.
    # 比较逐候选重数与排序后累计计数的成本。


if __name__ == "__main__":
    try:
        check()
    except NotImplementedError as e:
        print("Complete the function / 请实现函数", e)
    except AssertionError:
        print("Check shapes, reductions and boundary cases / 请检查形状、求和轴与边界情况")
        raise
    else:
        print("Public checks passed / 公开样例通过")
