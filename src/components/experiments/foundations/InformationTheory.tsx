"use client";
import { useMemo, useRef, useState } from "react";
import { useT } from "@/i18n";
import { getExperiment } from "@/data/experiment-registry";
import { infoContent } from "@/data/learning/foundations2";
import { Workspace } from "@/components/studio/Workspace";
import { ExperimentControls, loadSavedParams } from "@/components/studio/ExperimentControls";
import { Note, Readout, Section, Segmented, Slider } from "@/components/controls";
import { Tex } from "@/components/learning/Tex";
import { useCanvas } from "@/components/visualizations/useCanvas";
import { label, polyline, readPalette, withAlpha } from "@/lib/renderers/canvas";
import { crossEntropy, entropy, expectedLength, h2, huffman, kl, mutualInformation, normalize, symbolCounts, type HuffNode } from "@/lib/info/information";
import { fmt } from "@/lib/math/numeric";

const meta = getExperiment("information-theory")!;
type Tab = "coding" | "divergence" | "mutual";
interface Params { tab: Tab; text: string; p: number[]; q: number[]; joint: number[] }
const DEFAULT: Params = {
  tab: "coding",
  text: "she sells sea shells by the sea shore",
  p: [0.5, 0.25, 0.15, 0.1],
  q: [0.25, 0.25, 0.25, 0.25],
  joint: [0.4, 0.1, 0.1, 0.4],
};
const show = (s: string) => (s === " " ? "␣" : s === "\n" ? "↵" : s);

export default function InformationTheory() {
  const t = useT();
  const [p, setP] = useState<Params>(() => ({ ...DEFAULT, ...loadSavedParams<Params>("information-theory") }));
  const [showEq, setShowEq] = useState(true);
  const centerRef = useRef<HTMLDivElement>(null);
  const set = (q: Partial<Params>) => setP((o) => ({ ...o, ...q }));
  const counts = useMemo(() => [...symbolCounts(p.text)].sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1)), [p.text]);
  const N = p.text.length;
  const probs = useMemo(() => new Map(counts.map(([s, c]) => [s, c / Math.max(1, N)])), [counts, N]);
  const { root, codes } = useMemo(() => huffman(counts.map(([s, c]) => [s, c / Math.max(1, N)])), [counts, N]);
  const H = entropy([...probs.values()]);
  const L = expectedLength(probs, codes);
  const fixed = Math.max(1, Math.ceil(Math.log2(Math.max(2, counts.length))));
  const pn = normalize(p.p), qn = normalize(p.q);
  const J = normalize(p.joint);
  const joint = [[J[0], J[1]], [J[2], J[3]]];
  const MI = mutualInformation(joint);
  const HX = entropy([J[0] + J[1], J[2] + J[3]]);
  const HY = entropy([J[0] + J[2], J[1] + J[3]]);

  const { ref } = useCanvas((ctx, { w, h }) => {
    const pal = readPalette();
    if (p.tab === "coding") {
      if (!root) {
        label(ctx, t({ en: "Type some text to build a code.", zh: "输入一些文本来构建编码。" }), [14, 30], pal.inkDim, 13);
        return;
      }
      // layout: leaves evenly spaced, depth by code length
      const leaves: HuffNode[] = [];
      const depthOf = (n: HuffNode): number => (n.symbol !== undefined ? 0 : 1 + Math.max(depthOf(n.left!), depthOf(n.right!)));
      const D = Math.max(1, depthOf(root));
      const collect = (n: HuffNode) => { if (n.symbol !== undefined) leaves.push(n); else { collect(n.left!); collect(n.right!); } };
      collect(root);
      const pos = new Map<HuffNode, [number, number]>();
      const top = 60, bottom = h - 50;
      const place = (n: HuffNode, d: number): number => {
        let x: number;
        if (n.symbol !== undefined) x = 30 + ((leaves.indexOf(n) + 0.5) / leaves.length) * (w - 60);
        else x = (place(n.left!, d + 1) + place(n.right!, d + 1)) / 2;
        pos.set(n, [x, top + (d / D) * (bottom - top)]);
        return x;
      };
      place(root, 0);
      const draw = (n: HuffNode) => {
        const a = pos.get(n)!;
        for (const [c, bit] of [[n.left, "0"], [n.right, "1"]] as const) {
          if (!c) continue;
          const b = pos.get(c)!;
          polyline(ctx, [a, b], withAlpha(pal.sage.startsWith("#") ? pal.sage : "#A8C3AE", 0.7), 1.4);
          label(ctx, bit, [(a[0] + b[0]) / 2 + (bit === "0" ? -10 : 4), (a[1] + b[1]) / 2], pal.inkDim, 11);
          draw(c);
        }
        ctx.fillStyle = n.symbol !== undefined ? pal.gold : pal.forest;
        ctx.beginPath();
        ctx.arc(a[0], a[1], n.symbol !== undefined ? 11 : 5, 0, Math.PI * 2);
        ctx.fill();
        if (n.symbol !== undefined) {
          label(ctx, show(n.symbol), [a[0], a[1] + 4], pal.bg, 12, "center");
          label(ctx, codes.get(n.symbol) ?? "", [a[0], a[1] + 26], pal.ink, 10, "center");
        }
      };
      draw(root);
      if (showEq) label(ctx, `H = ${fmt(H, 4)} bits/symbol ≤ Huffman L = ${fmt(L, 4)} < H + 1   (fixed-length: ${fixed} bits)`, [14, 22], pal.ink, 13);
      return;
    }
    if (p.tab === "divergence") {
      const k = pn.length, bw = (w - 80) / k;
      const base = h - 50, scale = (h - 120);
      for (let i = 0; i < k; i++) {
        const x = 40 + i * bw;
        ctx.fillStyle = withAlpha(pal.gold.startsWith("#") ? pal.gold : "#D6B77A", 0.85);
        ctx.fillRect(x + bw * 0.12, base - pn[i] * scale, bw * 0.34, pn[i] * scale);
        ctx.fillStyle = withAlpha(pal.c2.startsWith("#") ? pal.c2 : "#8fb8c9", 0.85);
        ctx.fillRect(x + bw * 0.52, base - qn[i] * scale, bw * 0.34, qn[i] * scale);
        label(ctx, `x${i + 1}`, [x + bw / 2, base + 18], pal.inkDim, 12, "center");
        label(ctx, `${fmt(-Math.log2(qn[i]), 3)} bits`, [x + bw * 0.69, base - qn[i] * scale - 6], pal.c2, 10.5, "center");
      }
      if (showEq) {
        label(ctx, `gold: true p   blue: model q (label: code length −log₂ q)`, [14, 22], pal.ink, 13);
        label(ctx, `H(p) = ${fmt(entropy(pn), 4)}   H(p, q) = ${fmt(crossEntropy(pn, qn), 4)}   KL(p‖q) = ${fmt(kl(pn, qn), 4)} bits`, [14, 42], pal.ink, 13);
      }
      return;
    }
    // mutual information: joint table + binary entropy curve
    const s = Math.min(w * 0.45, h - 100) / 2;
    const ox = 40, oy = 70;
    const mx = Math.max(...J);
    ["X=0", "X=1"].forEach((rx, i) => label(ctx, rx, [ox - 6, oy + s * i + s / 2 + 4], pal.inkDim, 12, "right"));
    ["Y=0", "Y=1"].forEach((cy, j) => label(ctx, cy, [ox + s * j + s / 2, oy - 8], pal.inkDim, 12, "center"));
    for (let i = 0; i < 2; i++)
      for (let j = 0; j < 2; j++) {
        ctx.fillStyle = withAlpha(pal.gold.startsWith("#") ? pal.gold : "#D6B77A", 0.15 + 0.8 * (joint[i][j] / (mx || 1)));
        ctx.fillRect(ox + j * s + 2, oy + i * s + 2, s - 4, s - 4);
        label(ctx, fmt(joint[i][j], 3), [ox + j * s + s / 2, oy + i * s + s / 2 + 5], pal.ink, 14, "center");
      }
    const cx0 = ox + 2 * s + 60, cw = w - cx0 - 30, cy0 = oy + 2 * s;
    const pts: [number, number][] = [];
    for (let i = 0; i <= 200; i++) pts.push([cx0 + (i / 200) * cw, cy0 - h2(i / 200) * (2 * s)]);
    polyline(ctx, pts, pal.sage, 2);
    const px = J[0] + J[1];
    ctx.fillStyle = pal.gold;
    ctx.beginPath();
    ctx.arc(cx0 + (1 - px) * cw, cy0 - HX * 2 * s, 5, 0, Math.PI * 2);
    ctx.fill();
    label(ctx, "H₂(p)", [cx0 + cw / 2, oy - 8], pal.inkDim, 12, "center");
    if (showEq) label(ctx, `I(X;Y) = ${fmt(MI, 4)} bits   H(X) = ${fmt(HX, 4)}   H(Y) = ${fmt(HY, 4)}   H(X|Y) = ${fmt(HX - MI, 4)}`, [14, 22], pal.ink, 13);
  });

  const sliders = (key: "p" | "q", name: string) =>
    p[key].map((v, i) => <Slider key={i} label={`${name}(x${i + 1}) weight`} value={v} min={0.001} max={1} step={0.001} onChange={(x) => set({ [key]: p[key].map((y, j) => (j === i ? x : y)) } as Partial<Params>)} />);

  return (
    <Workspace
      meta={meta}
      centerRef={centerRef}
      center={<canvas ref={ref} className="h-full w-full" role="img" aria-label="Huffman tree, distributions with cross-entropy, or a joint table with mutual information" />}
      right={
        <>
          <Section title={t({ en: "View", zh: "视图" })}>
            <Segmented ariaLabel="Tab" value={p.tab} options={[{ value: "coding", label: t({ en: "Entropy & Huffman", zh: "熵与霍夫曼" }) }, { value: "divergence", label: t({ en: "Cross-entropy & KL", zh: "交叉熵与 KL" }) }, { value: "mutual", label: t({ en: "Mutual information", zh: "互信息" }) }]} onChange={(tab) => set({ tab })} />
          </Section>
          {p.tab === "coding" && (
            <Section title={t({ en: "Message", zh: "消息" })}>
              <textarea aria-label="Message text" className="h-24 w-full resize-y border border-line bg-surface p-2 font-mono text-[12.5px] text-ink" value={p.text} maxLength={2000} onChange={(e) => set({ text: e.target.value })} />
              <Readout rows={[
                [t({ en: "symbols / distinct", zh: "符号数 / 不同符号" }), `${N} / ${counts.length}`],
                [t({ en: "entropy H", zh: "熵 H" }), `${fmt(H, 4)} bits/symbol`],
                [t({ en: "Huffman average length", zh: "霍夫曼平均码长" }), `${fmt(L, 4)} bits/symbol`],
                [t({ en: "fixed-length code", zh: "定长编码" }), `${fixed} bits/symbol`],
                [t({ en: "total: Huffman vs fixed", zh: "总长：霍夫曼与定长" }), `${Math.round(L * N)} vs ${fixed * N} bits`],
              ]} />
              <div className="max-h-56 overflow-y-auto">
                <table className="w-full font-mono text-[11.5px] text-ink-dim">
                  <thead><tr className="text-muted"><th className="text-left">sym</th><th>p</th><th>−log₂p</th><th className="text-left">code</th></tr></thead>
                  <tbody>
                    {counts.map(([s, c]) => (
                      <tr key={s}><td>{show(s)}</td><td className="text-center">{fmt(c / N, 3)}</td><td className="text-center">{fmt(-Math.log2(c / N), 3)}</td><td>{codes.get(s)}</td></tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Section>
          )}
          {p.tab === "divergence" && (
            <Section title={t({ en: "Distributions (normalised)", zh: "分布（已归一化）" })}>
              {sliders("p", "p")}
              {sliders("q", "q")}
              <div className="overflow-x-auto text-[12px]"><Tex math={`H(p,q) = H(p) + D_{\\mathrm{KL}}(p\\|q) = ${fmt(entropy(pn), 3)} + ${fmt(kl(pn, qn), 3)}`} /></div>
              <Readout rows={[["KL(p‖q)", fmt(kl(pn, qn), 4)], ["KL(q‖p)", fmt(kl(qn, pn), 4)]]} />
              <Note>{t({ en: "KL is not symmetric. Minimising cross-entropy over q (with p = the data) is the same as maximum likelihood.", zh: "KL 不对称。对 q 最小化交叉熵（p 为数据分布）等价于最大似然。" })}</Note>
            </Section>
          )}
          {p.tab === "mutual" && (
            <Section title={t({ en: "Joint distribution P(X, Y)", zh: "联合分布 P(X, Y)" })}>
              {["P(0,0)", "P(0,1)", "P(1,0)", "P(1,1)"].map((nm, i) => (
                <Slider key={nm} label={`${nm} weight`} value={p.joint[i]} min={0} max={1} step={0.01} onChange={(x) => set({ joint: p.joint.map((y, j) => (j === i ? x : y)) })} />
              ))}
              <Readout rows={[["I(X;Y)", `${fmt(MI, 4)} bits`], ["H(X)", fmt(HX, 4)], ["H(Y)", fmt(HY, 4)]]} />
              <Note>{t({ en: "Make the table a product of its margins (e.g. all 0.25) and I = 0. Put all mass on the diagonal and I = H(X).", zh: "把表设为边缘分布的乘积（如全为 0.25），则 I = 0；把全部质量放在对角线上，则 I = H(X)。" })}</Note>
            </Section>
          )}
        </>
      }
      controls={
        <ExperimentControls
          experimentId="information-theory"
          title={t(meta.title)}
          onReset={() => setP(DEFAULT)}
          toggles={{ equations: [showEq, setShowEq] }}
          fullscreenRef={centerRef}
          canvasRef={ref}
          getState={() => ({ ...p, entropy: H, huffmanLength: L, codes: Object.fromEntries(codes), kl: kl(pn, qn), mutualInformation: MI })}
        />
      }
      learning={infoContent}
    />
  );
}
