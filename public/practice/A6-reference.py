"""Math in Motion · Distances and a batch · 距离与批量更新
python3 A6-reference.py   (NumPy)
"""
import numpy as np


def stress(D, Z):
    """Target distances D[n,n], embedding Z[n,d]. Sum raw stress on unordered pairs. / 无序点对应力求和。"""
    E = np.linalg.norm(Z[:, None]-Z[None, :], axis=2)
    return (np.triu(E-D,1)**2).sum()


def step(X, y, w, eta):
    """Batch X[b,d], y[b], w[d]. Return one mean half-squared loss update [d]. / 半平方损失均值的一步更新。"""
    if len(X)==0:
        raise ValueError("Empty batch / 空批量")
    return w-eta*(X.T@(X@w-y))/len(y)


def check():
    Z = np.array([[0., 0.], [3., 4.]])
    np.testing.assert_allclose(stress(np.array([[0., 2.], [2., 0.]]), Z), 9)
    assert stress(np.zeros((1, 1)), Z[:1]) == 0
    np.testing.assert_allclose(step(Z, np.array([0., 1.]), np.zeros(2), .2), [.3, .4])
    with np.testing.assert_raises(ValueError):
        step(Z[:0], np.array([]), np.zeros(2), .2)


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
