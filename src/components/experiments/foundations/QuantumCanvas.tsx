"use client";
import { useMemo, useRef, useState } from "react";
import { useT } from "@/i18n";
import { getExperiment } from "@/data/experiment-registry";
import { quantumContent } from "@/data/learning/foundations2";
import { Workspace } from "@/components/studio/Workspace";
import { ExperimentControls, loadSavedParams, useSpaceToPlay } from "@/components/studio/ExperimentControls";
import { Btn, Note, Readout, Section, Segmented, Select, Slider } from "@/components/controls";
import { Tex } from "@/components/learning/Tex";
import { useCanvas, usePlayback } from "@/components/visualizations/useCanvas";
import { label, polyline, readPalette, withAlpha, type Palette } from "@/lib/renderers/canvas";
import { GATES, applyGate, blochFromRho, cnot, concurrence, measureAll, probabilities, reduced, rho1, rot, zeroState, type State } from "@/lib/quantum/qubit";
import { createRng } from "@/lib/math/random";
import { fmt } from "@/lib/math/numeric";

const meta = getExperiment("quantum-canvas")!;
type GateName = "H" | "X" | "Y" | "Z" | "S" | "T" | "Rx" | "Ry" | "Rz" | "CNOT";
interface Op { g: GateName; q: number; theta?: number }
interface Params { n: 1 | 2; ops: Op[]; seed: number; shots: number; theta: number; view: number }
const PRESETS: Record<string, { n: 1 | 2; ops: Op[] }> = {
  superposition: { n: 1, ops: [{ g: "H", q: 0 }] },
  interference: { n: 1, ops: [{ g: "H", q: 0 }, { g: "H", q: 0 }] },
  phase: { n: 1, ops: [{ g: "H", q: 0 }, { g: "S", q: 0 }, { g: "T", q: 0 }] },
  rotation: { n: 1, ops: [{ g: "Ry", q: 0, theta: 1.0 }, { g: "Rz", q: 0, theta: 1.2 }] },
  bell: { n: 2, ops: [{ g: "H", q: 0 }, { g: "CNOT", q: 0 }] },
  product: { n: 2, ops: [{ g: "H", q: 0 }, { g: "H", q: 1 }] },
  partial: { n: 2, ops: [{ g: "Ry", q: 0, theta: 0.8 }, { g: "CNOT", q: 0 }] },
};
const DEFAULT: Params = { n: 2, ops: PRESETS.bell.ops, seed: 1, shots: 500, theta: Math.PI / 2, view: 0.6 };

function run(n: 1 | 2, ops: Op[], k: number): State {
  let s = zeroState(n);
  for (const op of ops.slice(0, k)) {
    if (op.g === "CNOT") s = n === 2 ? cnot(s, op.q, 1 - op.q) : s;
    else if (op.g === "Rx" || op.g === "Ry" || op.g === "Rz") s = applyGate(s, rot(op.g[1] as "x" | "y" | "z", op.theta ?? 0), op.q);
    else s = applyGate(s, GATES[op.g], op.q);
  }
  return s;
}

function drawBloch(ctx: CanvasRenderingContext2D, pal: Palette, cx: number, cy: number, R: number, r: [number, number, number], view: number, title: string) {
  // orthographic projection: rotate about z by `view`, tilt 20° toward the viewer
  const tilt = 0.35;
  const proj = (x: number, y: number, z: number): [number, number] => {
    const xr = x * Math.cos(view) - y * Math.sin(view);
    const yr = x * Math.sin(view) + y * Math.cos(view);
    return [cx + R * xr, cy - R * (z * Math.cos(tilt) - yr * Math.sin(tilt))];
  };
  ctx.strokeStyle = withAlpha(pal.sage.startsWith("#") ? pal.sage : "#A8C3AE", 0.35);
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.arc(cx, cy, R, 0, Math.PI * 2);
  ctx.stroke();
  const ring = (f: (a: number) => [number, number, number]) => polyline(ctx, Array.from({ length: 121 }, (_, i) => proj(...f((i / 120) * 2 * Math.PI))), withAlpha(pal.sage.startsWith("#") ? pal.sage : "#A8C3AE", 0.4), 1);
  ring((a) => [Math.cos(a), Math.sin(a), 0]);
  ring((a) => [Math.cos(a), 0, Math.sin(a)]);
  const axes: [string, [number, number, number]][] = [["|0⟩", [0, 0, 1]], ["|1⟩", [0, 0, -1]], ["|+⟩", [1, 0, 0]], ["|+i⟩", [0, 1, 0]]];
  for (const [nm, v] of axes) {
    polyline(ctx, [proj(0, 0, 0), proj(...v)], withAlpha(pal.inkDim.startsWith("#") ? pal.inkDim : "#999", 0.5), 1, [3, 3]);
    label(ctx, nm, proj(v[0] * 1.15, v[1] * 1.15, v[2] * 1.15), pal.inkDim, 11, "center");
  }
  const tip = proj(...r);
  polyline(ctx, [proj(0, 0, 0), tip], pal.gold, 3);
  ctx.fillStyle = pal.gold;
  ctx.beginPath();
  ctx.arc(tip[0], tip[1], 5, 0, Math.PI * 2);
  ctx.fill();
  label(ctx, `${title}  |r| = ${fmt(Math.hypot(...r), 3)}`, [cx, cy + R + 28], pal.ink, 12.5, "center");
}

export default function QuantumCanvas() {
  const t = useT();
  const [p, setP] = useState<Params>(() => ({ ...DEFAULT, ...loadSavedParams<Params>("quantum-canvas") }));
  const [k, setK] = useState(p.ops.length);
  const [addGate, setAddGate] = useState<GateName>("H");
  const [target, setTarget] = useState(0);
  const [showEq, setShowEq] = useState(true);
  const centerRef = useRef<HTMLDivElement>(null);
  const set = (q: Partial<Params>, keepK = false) => { setP((o) => ({ ...o, ...q })); if (!keepK) setK((q.ops ?? p.ops).length); };
  const state = useMemo(() => run(p.n, p.ops, k), [p.n, p.ops, k]);
  const probs = probabilities(state);
  const shots = useMemo(() => {
    const rng = createRng(p.seed);
    const c = new Array(state.length).fill(0);
    for (let i = 0; i < p.shots; i++) c[measureAll(state, rng)]++;
    return c;
  }, [state, p.shots, p.seed]);
  const blochs: [number, number, number][] = p.n === 1 ? [blochFromRho(rho1(state))] : [blochFromRho(reduced(state, 0)), blochFromRho(reduced(state, 1))];
  const C = p.n === 2 ? concurrence(state) : 0;
  const pb = usePlayback(() => {
    let end = false;
    setK((x) => {
      if (x >= p.ops.length) { end = true; return x; }
      return x + 1;
    });
    return !end;
  }, 1.2);
  useSpaceToPlay(pb.toggle);
  const basis = (i: number) => (p.n === 1 ? `|${i}⟩` : `|${(i >> 1) & 1}${i & 1}⟩`);

  const { ref } = useCanvas((ctx, { w, h }) => {
    const pal = readPalette();
    const circuitH = 70 + 34 * p.n;
    const R = Math.min(p.n === 1 ? w * 0.22 : w * 0.13, (h - circuitH - 70) / 2.6);
    const cy = 50 + R * 1.2;
    blochs.forEach((b, i) => drawBloch(ctx, pal, p.n === 1 ? w * 0.3 : w * (0.17 + 0.32 * i), cy, R, b, p.view, p.n === 1 ? "qubit" : `q${i}`));
    // amplitudes and measurement histogram
    const bx = p.n === 1 ? w * 0.62 : w * 0.72, bw = w - bx - 20;
    const rowH = Math.min(36, (2 * R) / state.length);
    state.forEach((a, i) => {
      const y = cy - R + i * (rowH + 8);
      label(ctx, basis(i), [bx, y + rowH / 2 + 4], pal.ink, 13);
      const L = bw - 60;
      ctx.fillStyle = withAlpha(pal.gold.startsWith("#") ? pal.gold : "#D6B77A", 0.85);
      ctx.fillRect(bx + 44, y, probs[i] * L, rowH / 2 - 1);
      ctx.fillStyle = withAlpha(pal.c2.startsWith("#") ? pal.c2 : "#8fb8c9", 0.85);
      ctx.fillRect(bx + 44, y + rowH / 2, (shots[i] / Math.max(1, p.shots)) * L, rowH / 2 - 1);
      label(ctx, `${fmt(a[0], 3)}${a[1] >= 0 ? "+" : "−"}${fmt(Math.abs(a[1]), 3)}i`, [bx + 44, y + rowH + 6], pal.inkDim, 10);
    });
    label(ctx, t({ en: "gold: |amplitude|² (exact)   blue: measured frequency", zh: "金色：|振幅|²（精确）   蓝色：测量频率" }), [bx, cy - R - 12], pal.inkDim, 11);
    // circuit diagram
    const top = h - circuitH + 20;
    for (let q = 0; q < p.n; q++) {
      const y = top + q * 34 + 10;
      label(ctx, `q${q} |0⟩`, [14, y + 4], pal.inkDim, 12);
      polyline(ctx, [[70, y], [w - 20, y]], pal.lineStrong, 1);
    }
    const dx = Math.min(56, (w - 110) / Math.max(1, p.ops.length));
    p.ops.forEach((op, i) => {
      const x = 90 + i * dx;
      const done = i < k;
      const col = done ? pal.gold : pal.inkDim;
      if (op.g === "CNOT") {
        const yc = top + op.q * 34 + 10, yt = top + (1 - op.q) * 34 + 10;
        polyline(ctx, [[x, yc], [x, yt]], col, 1.5);
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.arc(x, yc, 4, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = col;
        ctx.beginPath();
        ctx.arc(x, yt, 9, 0, Math.PI * 2);
        ctx.stroke();
        polyline(ctx, [[x - 9, yt], [x + 9, yt]], col, 1.5);
      } else {
        const y = top + op.q * 34 + 10;
        ctx.fillStyle = done ? withAlpha(pal.gold.startsWith("#") ? pal.gold : "#D6B77A", 0.2) : pal.bg;
        ctx.strokeStyle = col;
        ctx.fillRect(x - 15, y - 12, 30, 24);
        ctx.strokeRect(x - 15, y - 12, 30, 24);
        label(ctx, op.g, [x, y + 4], col, 12, "center");
      }
    });
    if (k < p.ops.length) polyline(ctx, [[90 + k * dx - dx / 2, top - 6], [90 + k * dx - dx / 2, top + 34 * p.n]], pal.c3, 1.5, [3, 3]);
    if (showEq) label(ctx, p.n === 2 ? `concurrence C = ${fmt(C, 4)}  (${C > 1e-9 ? "entangled" : "product state"})   ‖ψ‖ = ${fmt(Math.sqrt(probs.reduce((a, b) => a + b, 0)), 6)}` : `‖ψ‖ = ${fmt(Math.sqrt(probs.reduce((a, b) => a + b, 0)), 6)}   applied ${k}/${p.ops.length} gates`, [14, 22], pal.ink, 13);
  });

  const gates: GateName[] = p.n === 2 ? ["H", "X", "Y", "Z", "S", "T", "Rx", "Ry", "Rz", "CNOT"] : ["H", "X", "Y", "Z", "S", "T", "Rx", "Ry", "Rz"];
  return (
    <Workspace
      meta={meta}
      centerRef={centerRef}
      center={<canvas ref={ref} className="h-full w-full" role="img" aria-label="Bloch spheres, amplitudes, measurement histogram and the quantum circuit" />}
      right={
        <>
          <Section title={t({ en: "Register", zh: "寄存器" })}>
            <Segmented ariaLabel="Qubits" value={String(p.n)} options={[{ value: "1", label: t({ en: "1 qubit", zh: "1 个量子比特" }) }, { value: "2", label: t({ en: "2 qubits", zh: "2 个量子比特" }) }]} onChange={(v) => set({ n: Number(v) as 1 | 2, ops: [] })} />
            <Select label={t({ en: "Preset circuit", zh: "预设电路" })} value="" options={[{ value: "", label: "—" }, ...Object.keys(PRESETS).map((k2) => ({ value: k2, label: k2 }))]} onChange={(k2) => { if (k2) set({ n: PRESETS[k2].n, ops: PRESETS[k2].ops }); }} />
          </Section>
          <Section title={t({ en: "Add a gate", zh: "添加量子门" })}>
            <div className="flex flex-wrap gap-1">
              {gates.map((g) => (
                <Btn key={g} variant={g === addGate ? "solid" : "outline"} onClick={() => setAddGate(g)}>{g}</Btn>
              ))}
            </div>
            {p.n === 2 && <Segmented ariaLabel="Target" value={String(target)} options={[{ value: "0", label: addGate === "CNOT" ? "control q0" : "q0" }, { value: "1", label: addGate === "CNOT" ? "control q1" : "q1" }]} onChange={(v) => setTarget(Number(v))} />}
            {(addGate === "Rx" || addGate === "Ry" || addGate === "Rz") && <Slider label="\theta" tex value={p.theta} min={-Math.PI} max={Math.PI} step={0.01} onChange={(theta) => set({ theta }, true)} />}
            <div className="flex gap-2">
              <Btn variant="solid" disabled={p.ops.length >= 16} onClick={() => set({ ops: [...p.ops, { g: addGate, q: p.n === 1 ? 0 : target, ...(addGate.startsWith("R") ? { theta: p.theta } : {}) }] })}>+ {t({ en: "Append", zh: "追加" })}</Btn>
              <Btn variant="outline" disabled={!p.ops.length} onClick={() => set({ ops: p.ops.slice(0, -1) })}>{t({ en: "Undo", zh: "撤销" })}</Btn>
              <Btn variant="outline" onClick={() => set({ ops: [] })}>{t({ en: "Clear", zh: "清空" })}</Btn>
            </div>
          </Section>
          <Section title={t({ en: "State", zh: "状态" })}>
            <div className="overflow-x-auto text-[12px]"><Tex math={`|\\psi\\rangle = ${state.map((a, i) => `(${fmt(a[0], 3)}${a[1] >= 0 ? "+" : "-"}${fmt(Math.abs(a[1]), 3)}i)${p.n === 1 ? `|${i}\\rangle` : `|${(i >> 1) & 1}${i & 1}\\rangle`}`).join(" + ")}`} /></div>
            <Slider label={t({ en: "Shots", zh: "测量次数" })} value={p.shots} min={10} max={5000} step={10} onChange={(shots) => set({ shots }, true)} />
            <Readout rows={state.map((_, i) => [basis(i), `${fmt(probs[i], 4)} exact · ${fmt(shots[i] / p.shots, 4)} measured`])} />
            {p.n === 2 && <Readout rows={[[t({ en: "concurrence", zh: "共生纠缠度" }), fmt(C, 4)], ["|r₀|, |r₁|", `${fmt(Math.hypot(...blochs[0]), 3)}, ${fmt(Math.hypot(...blochs[1]), 3)}`]]} />}
            <Slider label={t({ en: "Sphere view angle", zh: "球面视角" })} value={p.view} min={-Math.PI} max={Math.PI} step={0.01} onChange={(view) => set({ view }, true)} />
            <Note>{t({ en: "Qubit order: |q1 q0⟩. A Bloch arrow shorter than 1 means that qubit alone is mixed: for a pure two-qubit state this happens exactly when the pair is entangled.", zh: "量子比特顺序：|q1 q0⟩。布洛赫箭头短于 1 表示该量子比特单独处于混合态：对两量子比特纯态，这恰好在纠缠时发生。" })}</Note>
          </Section>
        </>
      }
      controls={
        <ExperimentControls
          experimentId="quantum-canvas"
          title={t(meta.title)}
          playback={{ ...pb, restart: () => { setK(0); pb.setPlaying(true); }, stepForward: () => setK((x) => Math.min(p.ops.length, x + 1)), stepBack: () => setK((x) => Math.max(0, x - 1)), canBack: k > 0, clock: `${k}/${p.ops.length}` }}
          onReset={() => { setP(DEFAULT); setK(DEFAULT.ops.length); }}
          onRandomize={() => set({ seed: Math.floor(Math.random() * 1e6) }, true)}
          seed={[p.seed, (seed) => set({ seed }, true)]}
          toggles={{ equations: [showEq, setShowEq] }}
          fullscreenRef={centerRef}
          canvasRef={ref}
          getState={() => ({ ...p, appliedGates: k, state, probabilities: probs, counts: shots, concurrence: C, bloch: blochs })}
        />
      }
      learning={quantumContent}
    />
  );
}
