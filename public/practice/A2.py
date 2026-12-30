"""Math in Motion · Binary word presence · 词项出现
python3 A2.py   (NumPy)
"""
import numpy as np


def posterior(X, y, x, a):
    """Binary train X[n,d], classes y[n], query x[d], smoothing a. Return probabilities [2] or None if impossible. / 返回二类后验，无法归一化时返回 None。"""
    raise NotImplementedError("TODO · posterior(X, y, x, a)")


def check():
    X = np.array([[1, 0], [0, 1]])
    y = np.array([0, 1])
    np.testing.assert_allclose(posterior(X, y, X[0], 1), [.8, .2])
    assert posterior(X, y, np.ones(2), 0) is None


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
