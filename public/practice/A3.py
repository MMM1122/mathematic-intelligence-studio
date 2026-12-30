"""Math in Motion · Smooth residuals · 平滑残差
python3 A3.py   (NumPy)
"""
import numpy as np


def basis(x, degree):
    """x[n] → unscaled powers [n,degree+1] starting at 0. / 幂次从 0 起。"""
    raise NotImplementedError("TODO · basis(x, degree)")


def smooth(F, y, w):
    """F[n,d], y[n], w[d]. Return sum log(2 cosh r) and gradient [d]. / 返回平滑损失和梯度。"""
    raise NotImplementedError("TODO · smooth(F, y, w)")


def check():
    x = np.array([0., 2.])
    F = basis(x, 1)
    np.testing.assert_allclose(F, [[1, 0], [1, 2]])
    w, y = np.zeros(2), np.array([0., 1.])
    loss, grad = smooth(F, y, w)
    np.testing.assert_allclose(grad, [-np.tanh(1), -2*np.tanh(1)])
    for e in np.eye(2)*1e-5:
        diff = (smooth(F, y, w+e)[0]-smooth(F, y, w-e)[0])/2e-5
        np.testing.assert_allclose(diff, grad@(e/1e-5), atol=1e-7)
    assert np.isfinite(smooth(F, y*1000, w)[0])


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
