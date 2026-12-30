"""Math in Motion · Cross-kernels and validation · 交叉核与验证
python3 A5-reference.py   (NumPy)
"""
import numpy as np


def rbf(A, B, s):
    """A[m,d], B[n,d], s>0 → K[m,n]. Reject invalid widths. / 非正带宽抛出 ValueError。"""
    if s <= 0:
        raise ValueError("σ > 0")
    return np.exp(-((A[:, None]-B[None, :])**2).sum(2)/(2*s*s))


def search(X, y, V, t):
    """Kernel ridge extension. X[n,d], V[m,d], labels y[n], t[m]. Return best (MSE,σ,λ) on σ∈{0.5,1}, λ∈{0.01,0.1}. / 核岭回归拓展，仅按验证 MSE 选参。"""
    results = []
    for s in (.5, 1.):
        K, cross = rbf(X,X,s), rbf(V,X,s)
        for lam in (.01, .1):
            alpha = np.linalg.solve(K+lam*np.eye(len(X)), y)
            results.append((np.mean((cross@alpha-t)**2), s, lam))
    return min(results)


def check():
    X = np.array([[0.], [1.], [1.]])
    V = np.array([[0.], [1.]])
    np.testing.assert_allclose(rbf(V, X, 1), [[1, np.exp(-.5), np.exp(-.5)], [np.exp(-.5), 1, 1]])
    err, s, lam = search(X, np.array([0., 1., 1.]), V, np.array([0., 1.]))
    assert err < .0001 and s == .5 and lam == .01
    with np.testing.assert_raises(ValueError):
        rbf(V, X, 0)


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
