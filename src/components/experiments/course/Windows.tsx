import { useMemo, useState } from "react";
import { bi, Lab, savedIndex, useLab, Heat, Table, vec, f } from "./Lab";
import { Btn } from "@/components/controls";
import { image, initialKernel, window2d, cnnFit, cnnSample, type WindowOptions } from "@/lib/ml/windows";
function valid(x: unknown, n: number): x is number[][] {
  return (
    Array.isArray(x) &&
    x.length === n &&
    x.every((r) => Array.isArray(r) && r.length === n && r.every((v) => Number.isFinite(v) && Math.abs(v) <= 4))
  );
}
function Editor({ M, change, label }: { M: number[][]; change: (a: number[][]) => void; label: string }) {
  return (
    <div className="grid gap-1" style={{ gridTemplateColumns: `repeat(${M.length},minmax(0,1fr))` }}>
      {M.map((r, i) =>
        r.map((v, j) => (
          <input
            aria-label={`${label}[${i},${j}]`}
            key={i + "-" + j}
            type="number"
            className="w-full bg-bg2 p-1 text-center"
            value={v}
            min={-4}
            max={4}
            step={0.25}
            onChange={(e) => {
              const x = Math.max(-4, Math.min(4, +e.target.value));
              change(M.map((a, u) => a.map((b, w) => (i === u && j === w ? x : b))));
            }}
          />
        )),
      )}
    </div>
  );
}
export function CNN() {
  return <Windows cnn />;
}
export default function Windows({ cnn = false }: { cnn?: boolean }) {
  const lab = useLab(
    cnn ? "convolutions:cnn" : "convolutions",
    {
      pad: [0, 0, 1, 1, bi("Padding", "填充")],
      stride: [1, 1, 2, 1, bi("Stride", "步幅")],
      flip: [0, [bi("Cross-correlation", "互相关"), bi("Convolution", "数学卷积")], bi("Window", "窗口")],
      activation: [cnn ? 2 : 0, [bi("Identity", "恒等"), bi("ReLU", "ReLU"), bi("tanh", "tanh")], bi("Activation", "激活")],
      pool: [0, [bi("None", "无"), bi("Mean", "均值"), bi("Max", "最大值")], bi("2 × 2 pooling", "2 × 2 池化")],
      ...(cnn ? { steps: [0, 0, 180, 1, bi("SGD updates", "随机更新次数")] } : {}),
    },
    cnn,
  );
  const { t, p, saved, set } = lab;
  const [X, edit] = useState(valid(saved?.X, 5) ? saved.X : image),
    [K, kernel] = useState(valid(saved?.K, 3) ? saved.K : initialKernel);
  const [[u, v], choose] = useState([savedIndex(saved?.i, 5), savedIndex(saved?.j, 5)]);
  const opts: WindowOptions = [p.pad, p.stride, !!p.flip, p.activation, p.pool];
  const model = useMemo(
    () => (cnn ? cnnFit(K, [p.pad, p.stride, !!p.flip, p.activation, p.pool], p.seed, p.steps) : null),
    [K, p, cnn],
  );
  const r = model?.conv ?? window2d(X, K, ...opts),
    i = Math.min(r.Z.length - 1, u),
    j = Math.min(r.Z.length - 1, v);
  const highlight = (a: number, b: number) => [a - i * p.stride + p.pad, b - j * p.stride + p.pad].every((x) => x >= 0 && x < 3);
  return (
    <Lab
      lab={lab}
      bar={lab.bar({ X, K, i, j }, () => {
        edit(image);
        kernel(initialKernel);
        choose([0, 0]);
      })}
      formula={"n=1+\\lfloor(5+2p-3)/s\\rfloor"}
      rule={bi(
        "Select an output cell. Correlation slides the kernel as written. Convolution rotates it 180°. Pooling drops incomplete edges. For the network, flatten the pooled map, apply a linear head and Softmax. All windows contribute to the same kernel gradient.",
        "选择输出单元。互相关直接平移核，数学卷积先旋转 180°。池化舍弃不完整边缘。网络把池化图展平，接线性层与 Softmax。所有窗口共同贡献同一个核的梯度。",
      )}
      code={
        "kernel = K[::-1,::-1] if flip else K\nZ[i,j] = (window * kernel).sum()\ndK += dZ[i,j] * (window[::-1,::-1] if flip else window)"
      }
    >
      {model && (
        <div className="flex flex-wrap gap-3">
          <Btn variant="outline" disabled={p.steps >= 180} onClick={() => set({ steps: p.steps + 1 })}>
            {t(bi("One weight update", "更新一次权重"))}
          </Btn>
          <p>
            y = {model.y} · P ≈ [{vec(model.P)}] · L ≈ {f(model.loss)}
          </p>
        </div>
      )}
      <div className="grid grid-cols-2 gap-4">
        <Heat M={model?.X ?? X} highlight={highlight} label="X" />
        <Heat M={r.Z} label="Z" choose={(a, b) => choose([a, b])} i={i} j={j} />
        <Heat M={model?.K ?? K} label="K" />
        <Heat M={r.terms(i, j)} label={"Σ ≈ " + f(r.Z[i][j])} />
        <Heat M={r.A} label={t(bi("Activation", "激活"))} />
        <Heat M={r.P} label={t(bi("Pooled", "池化"))} />
      </div>
      {model && (
        <>
          <p>
            {t(
              bi(
                "0 horizontal, 1 vertical, 2 diagonal. Training cycles through 18 generated images. Edit X below for a separate prediction.",
                "0 水平、1 竖直、2 对角。循环训练 18 张生成图。编辑下方 X 单独预测。",
              ),
            )}
          </p>
          <Table head={["", "K", "∂K", "K′"]} rows={model.K.map((r, i) => [i, vec(r), vec(model.dK[i]), vec(model.next[i])])} />
          <p>P(X) ≈ [{vec(cnnSample(X, 0, model.K, model.W, opts).P)}]</p>
        </>
      )}
      <p>{t(bi("Edit input and initial kernel", "编辑输入与初始核"))}</p>
      <Editor M={X} change={edit} label="X" />
      <Editor
        M={K}
        change={(m) => {
          kernel(m);
          if (cnn) set({ steps: 0 });
        }}
        label="K"
      />
    </Lab>
  );
}
