"""Math in Motion · Stable Softmax · 稳定的多类损失
python3 A4.py   (NumPy)
"""
import numpy as np


def multi(X, y, W, b):
    """X[n,d], y[n] indices, W[d,C], b[C]. Return mean loss, dW, db. / 返回平均损失与两个梯度。"""
    raise NotImplementedError("TODO · multi(X, y, W, b)")


def check():
    X = np.array([[1.], [2.]])
    y = np.array([0, 2])
    W = np.zeros((1, 3))
    loss, dW, db = multi(X, y, W, np.zeros(3))
    np.testing.assert_allclose(loss, np.log(3))
    np.testing.assert_allclose(dW, [[0, .5, -.5]], atol=1e-9)
    np.testing.assert_allclose(db, [-1/6, 1/3, -1/6])
    np.testing.assert_allclose(multi(X, y, W, np.full(3, 10000.))[0], loss)
    assert np.isfinite(multi(X, y, W, np.array([-10000., 0., 10000.]))[0])
    # Which of L0, L1 and squared L2 preserve convexity?
    # 哪些惩罚能保留凸性？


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
