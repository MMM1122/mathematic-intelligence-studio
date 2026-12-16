"use client";
import { useMemo, useRef, useState } from "react";
import { useT } from "@/i18n";
import { getExperiment } from "@/data/experiment-registry";
import { cryptoContent } from "@/data/learning/foundations2";
import { Workspace } from "@/components/studio/Workspace";
import { ExperimentControls, loadSavedParams } from "@/components/studio/ExperimentControls";
import { Note, Readout, Section, Segmented, Slider } from "@/components/controls";
import { Tex } from "@/components/learning/Tex";
import { useCanvas } from "@/components/visualizations/useCanvas";
import { label, readPalette, withAlpha } from "@/lib/renderers/canvas";
import { ENGLISH_FREQ, caesar, crackCaesar, crackVigenere, factor, keyLengthScores, letterFreq, modPow, rsaKey, vigenere } from "@/lib/info/crypto";

const meta = getExperiment("cryptography")!;
type Tab = "caesar" | "vigenere" | "rsa";
interface Params { tab: Tab; text: string; shift: number; key: string; keyLen: number; p: number; q: number; e: number; msg: string }
const SAMPLE = "It was the best of times, it was the worst of times, it was the age of wisdom, it was the age of foolishness, it was the epoch of belief, it was the epoch of incredulity, it was the season of Light, it was the season of Darkness, it was the spring of hope, it was the winter of despair, we had everything before us, we had nothing before us.";
const DEFAULT: Params = { tab: "caesar", text: SAMPLE, shift: 7, key: "LEMON", keyLen: 5, p: 61, q: 53, e: 17, msg: "HI" };
const LETTERS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";

export default function Cryptography() {
  const t = useT();
  const [p, setP] = useState<Params>(() => ({ ...DEFAULT, ...loadSavedParams<Params>("cryptography") }));
  const [showEq, setShowEq] = useState(true);
  const [factored, setFactored] = useState<string | null>(null);
  const centerRef = useRef<HTMLDivElement>(null);
  const set = (q: Partial<Params>) => { setP((o) => ({ ...o, ...q })); setFactored(null); };
  const ct = p.tab === "caesar" ? caesar(p.text, p.shift) : vigenere(p.text, p.key);
  const freq = letterFreq(ct);
  const cc = useMemo(() => crackCaesar(ct), [ct]);
  const kls = useMemo(() => keyLengthScores(ct, 12), [ct]);
  const guessKey = useMemo(() => crackVigenere(ct, p.keyLen), [ct, p.keyLen]);
  const key = rsaKey(p.p, p.q, p.e);
  const rsa = useMemo(() => {
    if ("error" in key) return null;
    const ms = [...p.msg].map((ch) => BigInt(ch.charCodeAt(0)));
    const tooBig = ms.some((m) => m >= key.n);
    const cs = ms.map((m) => modPow(m, key.e, key.n));
    const ds = cs.map((c) => modPow(c, key.d, key.n));
    return { ms, cs, ds, tooBig };
  }, [key, p.msg]);

  const { ref } = useCanvas((ctx, { w, h }) => {
    const pal = readPalette();
    if (p.tab === "rsa") {
      if (!rsa || "error" in key) {
        label(ctx, "error" in key ? key.error : "", [14, 30], pal.danger, 14);
        return;
      }
      const lines = [
        `n = p·q = ${p.p}·${p.q} = ${key.n}`,
        `φ(n) = (p−1)(q−1) = ${key.phi}`,
        `public key (e, n) = (${key.e}, ${key.n})`,
        `private d = e⁻¹ mod φ(n) = ${key.d}    check: e·d mod φ = ${(key.e * key.d) % key.phi}`,
        "",
        `message (char codes)  m = [${rsa.ms.join(", ")}]`,
        `encrypt  c = mᵉ mod n = [${rsa.cs.join(", ")}]`,
        `decrypt  cᵈ mod n     = [${rsa.ds.join(", ")}]  → "${rsa.ds.map((d) => String.fromCharCode(Number(d))).join("")}"`,
      ];
      lines.forEach((s, i) => label(ctx, s, [24, 50 + i * 26], i >= 5 ? pal.gold : pal.ink, 14));
      if (factored) label(ctx, factored, [24, 50 + lines.length * 26 + 20], pal.danger, 14);
      return;
    }
    // frequency chart: ciphertext letters vs English (shifted by the cracked key for Caesar)
    const bw = (w - 60) / 26, base = h - 40, scale = (h - 110) / 0.14;
    const shift = p.tab === "caesar" ? cc.shift : 0;
    for (let i = 0; i < 26; i++) {
      const x = 30 + i * bw;
      ctx.fillStyle = withAlpha(pal.sage.startsWith("#") ? pal.sage : "#A8C3AE", 0.8);
      ctx.fillRect(x + 2, base - freq[i] * scale, bw * 0.45, freq[i] * scale);
      const eng = ENGLISH_FREQ[((i - shift) % 26 + 26) % 26];
      ctx.fillStyle = withAlpha(pal.gold.startsWith("#") ? pal.gold : "#D6B77A", 0.8);
      ctx.fillRect(x + 2 + bw * 0.45, base - eng * scale, bw * 0.4, eng * scale);
      label(ctx, LETTERS[i], [x + bw / 2, base + 16], pal.inkDim, 11, "center");
    }
    if (showEq) {
      label(ctx, p.tab === "caesar" ? `sage: ciphertext letter frequencies   gold: English shifted by the best guess k = ${cc.shift}` : `Vigenère flattens the ciphertext frequencies (sage). Gold: English, unshifted.`, [14, 22], pal.ink, 13);
    }
  });

  return (
    <Workspace
      meta={meta}
      centerRef={centerRef}
      center={<canvas ref={ref} className="h-full w-full" role="img" aria-label="Letter frequency analysis or the steps of textbook RSA" />}
      right={
        <>
          <Section title={t({ en: "View", zh: "视图" })}>
            <Segmented ariaLabel="Tab" value={p.tab} options={[{ value: "caesar", label: "Caesar" }, { value: "vigenere", label: "Vigenère" }, { value: "rsa", label: "RSA" }]} onChange={(tab) => set({ tab })} />
          </Section>
          {p.tab !== "rsa" ? (
            <>
              <Section title={t({ en: "Plaintext", zh: "明文" })}>
                <textarea aria-label="Plaintext" className="h-24 w-full resize-y border border-line bg-surface p-2 font-mono text-[12px] text-ink" value={p.text} maxLength={4000} onChange={(e) => set({ text: e.target.value })} />
                {p.tab === "caesar" ? (
                  <Slider label={t({ en: "Shift k", zh: "位移 k" })} value={p.shift} min={0} max={25} step={1} onChange={(shift) => set({ shift })} />
                ) : (
                  <label className="flex items-center justify-between gap-2 text-[12.5px] text-ink-dim">
                    {t({ en: "Key", zh: "密钥" })}
                    <input aria-label="Vigenère key" className="w-40 border border-line bg-surface px-2 py-1 font-mono text-ink" value={p.key} maxLength={20} onChange={(e) => set({ key: e.target.value.toUpperCase().replace(/[^A-Z]/g, "") })} />
                  </label>
                )}
                <p className="max-h-28 overflow-y-auto break-words font-mono text-[11.5px] text-gold">{ct}</p>
              </Section>
              <Section title={t({ en: "Attack (knows only the ciphertext)", zh: "攻击（只知道密文）" })}>
                {p.tab === "caesar" ? (
                  <>
                    <Readout rows={[[t({ en: "best shift by χ²", zh: "χ² 最佳位移" }), cc.shift], [t({ en: "correct?", zh: "正确？" }), cc.shift === p.shift ? "✓" : "✗"]]} />
                    <p className="max-h-24 overflow-y-auto break-words font-mono text-[11.5px] text-ink-dim">{caesar(ct, -cc.shift)}</p>
                  </>
                ) : (
                  <>
                    <p className="text-[12px] text-ink-dim">{t({ en: "Average index of coincidence by key length (English ≈ 0.066, random ≈ 0.038):", zh: "各密钥长度的平均重合指数（英语 ≈ 0.066，随机 ≈ 0.038）：" })}</p>
                    <div className="flex h-16 items-end gap-1">
                      {kls.map((s, i) => (
                        <button key={i} title={`L = ${i + 1}: ${s.toFixed(4)}`} onClick={() => set({ keyLen: i + 1 })} className={`flex-1 ${i + 1 === p.keyLen ? "bg-gold" : "bg-sage/60"}`} style={{ height: `${Math.max(4, ((s - 0.03) / 0.045) * 100)}%` }} />
                      ))}
                    </div>
                    <Slider label={t({ en: "Assumed key length L", zh: "假设密钥长度 L" })} value={p.keyLen} min={1} max={12} step={1} onChange={(keyLen) => set({ keyLen })} />
                    <Readout rows={[[t({ en: "recovered key", zh: "恢复的密钥" }), guessKey], [t({ en: "correct?", zh: "正确？" }), guessKey === p.key ? "✓" : "✗"]]} />
                    <p className="max-h-24 overflow-y-auto break-words font-mono text-[11.5px] text-ink-dim">{vigenere(ct, guessKey, true)}</p>
                  </>
                )}
                {p.text.replace(/[^a-z]/gi, "").length < 100 && <Note tone="warn">{t({ en: "Short texts give unreliable letter statistics, so the attack may fail.", zh: "文本太短时字母统计不可靠，攻击可能失败。" })}</Note>}
              </Section>
            </>
          ) : (
            <Section title={t({ en: "Textbook RSA (insecure toy)", zh: "教科书 RSA（不安全的玩具示例）" })}>
              <div className="grid grid-cols-3 gap-2">
                {(["p", "q", "e"] as const).map((k) => (
                  <label key={k} className="text-[12px] text-ink-dim">{k}
                    <input aria-label={k} type="number" className="mt-1 w-full border border-line bg-surface px-2 py-1 font-mono text-ink" value={p[k]} min={2} max={100000} onChange={(e) => { const v = parseInt(e.target.value, 10); if (Number.isFinite(v)) set({ [k]: Math.max(2, Math.min(100000, v)) } as Partial<Params>); }} />
                  </label>
                ))}
              </div>
              <label className="flex items-center justify-between gap-2 text-[12.5px] text-ink-dim">
                {t({ en: "Message", zh: "消息" })}
                <input aria-label="RSA message" className="w-40 border border-line bg-surface px-2 py-1 font-mono text-ink" value={p.msg} maxLength={12} onChange={(e) => set({ msg: e.target.value })} />
              </label>
              {"error" in key && <Note tone="warn">{key.error}</Note>}
              {rsa?.tooBig && <Note tone="warn">{t({ en: "Some character code m ≥ n, so it cannot be recovered. Use larger primes.", zh: "有字符编码 m ≥ n，无法恢复。请使用更大的素数。" })}</Note>}
              <div className="text-[12.5px]"><Tex math="c = m^e \bmod n,\quad m = c^d \bmod n,\quad ed \equiv 1 \pmod{\varphi(n)}" /></div>
              {!("error" in key) && (
                <button className="border border-line px-3 py-1 text-[12.5px] text-ink hover:border-gold" onClick={() => {
                  const t0 = performance.now();
                  const f = factor(key.n);
                  const ms = performance.now() - t0;
                  setFactored(f ? `attacker factors n = ${f[0]} × ${f[1]} in ${ms.toFixed(2)} ms → recomputes d. Real RSA uses n ≈ 2²⁰⁴⁸.` : "n is prime?");
                }}>{t({ en: "Attack: factor n", zh: "攻击：分解 n" })}</button>
              )}
              <Note>{t({ en: "Educational only: tiny primes, no padding, one character per block. Never use this to protect anything.", zh: "仅供学习：素数很小、无填充、每块一个字符。切勿用于保护任何东西。" })}</Note>
            </Section>
          )}
        </>
      }
      controls={
        <ExperimentControls
          experimentId="cryptography"
          title={t(meta.title)}
          onReset={() => { setP(DEFAULT); setFactored(null); }}
          toggles={{ equations: [showEq, setShowEq] }}
          fullscreenRef={centerRef}
          canvasRef={ref}
          getState={() => ({ ...p, ciphertext: ct, crackedShift: cc.shift, keyLengthScores: kls, recoveredKey: guessKey, rsa: "error" in key ? key : { n: String(key.n), e: String(key.e), d: String(key.d) } })}
        />
      }
      learning={cryptoContent}
    />
  );
}
