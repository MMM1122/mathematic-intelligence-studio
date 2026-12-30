import { useMemo } from "react";
import { Lab, bi, useLab, Plot, Table, f } from "./Lab";
import { robust } from "@/lib/ml/robust";
const clean = [-3, -2, -1, 0, 1, 2, 3].map((x) => [x, 1 + x + 0.2 * Math.sin(x * 4)]);
export default function Robust() {
  const lab = useLab(
    "regression:robust",
    {
      loss: [0, ["OLS", "WLS", "log(2 cosh r)", "Huber"].map((x) => bi(x, x)), bi("Loss", "损失")],
      x: [1, -9, 9, 0.1, bi("Outlier x", "异常点 x")],
      y: [8, -9, 9, 0.1, bi("Outlier y", "异常点 y")],
      w: [0.1, 0, 1, 0.05, bi("Outlier weight", "异常点权重")],
      base: [1, 0, 1, 0.1, bi("Clean weight", "干净点权重")],
    },
    false,
  );
  const { p, set, t } = lab;
  const X = [...clean, [p.x, p.y]];
  const fit = useMemo(() => robust([...clean, [p.x, p.y]], p.loss, [...clean.map(() => p.base), p.w]), [p]);
  return (
    <Lab
      lab={lab}
      formula={"r_i=b+mx_i-y_i,\\quad \\partial_m L_i=x_i\\rho'(r_i)"}
      rule={bi(
        "Drag the square. WLS scales ½r² by weight. Smooth log(2 cosh r) has derivative tanh r, unlike |r| at zero. Huber (extension) clips the derivative at ±1. Large x can still dominate. Lasso penalizes coefficients instead.",
        "拖动方块。WLS 加权 ½r²。平滑损失的导数为 tanh r，在零点也可导。Huber（拓展）截断导数至 ±1。高杠杆 x 仍可主导。Lasso 惩罚的是系数。",
      )}
      code={"r = b + m*x - y\nloss = np.logaddexp(r,-r).sum()\ndm = x @ np.tanh(r)"}
    >
      <Plot
        X={X}
        Y={[0, 0, 0, 0, 0, 0, 0, 1]}
        label={t(bi("Fit and outlier", "拟合与异常点"))}
        range={[-10, 10, -10, 10]}
        drag={(x, y) => set({ x, y })}
      >
        {fit && (
          <line
            x1={0}
            x2={500}
            y1={170 - 17 * (fit.b - 10 * fit.m)}
            y2={170 - 17 * (fit.b + 10 * fit.m)}
            stroke="var(--gold)"
            strokeWidth={2}
          />
        )}
      </Plot>
      {fit ? (
        <>
          <p>
            ŷ ≈ {f(fit.b)} + {f(fit.m)} x · {t(bi("Clean holdout MSE", "干净留出集 MSE"))} ≈{" "}
            {f([-2.5, -0.5, 0.5, 2.5].reduce((s, x) => s + (fit.b + fit.m * x - 1 - x) ** 2, 0) / 4)}
          </p>
          <Table head={["x", "y", "r", "ρ", "∂m"]} rows={fit.rows} />
        </>
      ) : (
        <p role="alert">
          {t(
            bi(
              "Need positive weights at two distinct inputs. Increase clean weight.",
              "至少两个不同输入需要正权重。请增加干净点权重。",
            ),
          )}
        </p>
      )}
    </Lab>
  );
}
