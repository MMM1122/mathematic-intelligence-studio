"use client";
import { useEffect, useRef, useState } from "react";
import { dft, evaluateSeries, presetShape, sortByAmplitude, type Epicycle } from "@/lib/simulations/fourier";
import { LORENZ_CLASSIC, rk4Step, type V3 } from "@/lib/simulations/lorenz";
import { mulberry32 } from "@/lib/math/random";
import { readPalette, withAlpha, type Palette } from "@/lib/renderers/canvas";
import { useReducedMotion } from "./useCanvas";
import { useSettings } from "@/stores/settings";

interface Scene {
  name: string;
  formula: string;
  reset: (w: number, h: number) => void;
  /** Advance by fixed simulation time and draw. */
  frame: (ctx: CanvasRenderingContext2D, w: number, h: number, t: number, pal: Palette) => void;
  /** Whether to fade previous frames (trails) instead of clearing. */
  trails: number;
}

function makeScenes(): Scene[] {
  // --- Fourier epicycles
  let epi: Epicycle[] = [];
  let fourierTrail: [number, number][] = [];
  const fourier: Scene = {
    name: "Fourier epicycles",
    formula: "z(t) = Σ cₖ e^{2πikt}",
    trails: 0,
    reset: () => {
      epi = sortByAmplitude(dft(presetShape("trefoil", 200))).slice(0, 40);
      fourierTrail = [];
    },
    frame: (ctx, w, h, t, pal) => {
      const s = Math.min(w, h) * 0.3;
      const cx = w * 0.62;
      const cy = h * 0.5;
      const u = (t * 0.12) % 1;
      let x = 0;
      let y = 0;
      ctx.lineWidth = 1;
      for (const e of epi) {
        const ang = 2 * Math.PI * e.freq * u + e.phase;
        const nx = x + e.amp * Math.cos(ang);
        const ny = y + e.amp * Math.sin(ang);
        ctx.strokeStyle = withAlpha(pal.sage, 0.18);
        ctx.beginPath();
        ctx.arc(cx + x * s, cy - y * s, e.amp * s, 0, Math.PI * 2);
        ctx.stroke();
        ctx.strokeStyle = withAlpha(pal.sage, 0.55);
        ctx.beginPath();
        ctx.moveTo(cx + x * s, cy - y * s);
        ctx.lineTo(cx + nx * s, cy - ny * s);
        ctx.stroke();
        x = nx;
        y = ny;
      }
      const z = evaluateSeries(epi, u);
      fourierTrail.push([cx + z.re * s, cy - z.im * s]);
      if (fourierTrail.length > 420) fourierTrail.shift();
      ctx.strokeStyle = pal.gold;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      fourierTrail.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])));
      ctx.stroke();
    },
  };
  // --- Flow field
  let parts: [number, number][] = [];
  const flow: Scene = {
    name: "Flow field",
    formula: "ẋ = v(x, t),  v = (sin(y + t), cos(x − t))",
    trails: 0.06,
    reset: (w, h) => {
      const r = mulberry32(5);
      parts = Array.from({ length: 900 }, () => [r() * w, r() * h]);
    },
    frame: (ctx, w, h, t, pal) => {
      const sc = 140;
      ctx.fillStyle = withAlpha(pal.sage, 0.55);
      for (const p of parts) {
        const x = p[0] / sc;
        const y = p[1] / sc;
        const vx = Math.sin(y * 1.3 + t * 0.2) + 0.5 * Math.cos(x * 0.7);
        const vy = Math.cos(x * 1.1 - t * 0.15) - 0.5 * Math.sin(y * 0.9);
        p[0] += vx * 1.2;
        p[1] += vy * 1.2;
        if (p[0] < 0) p[0] += w;
        if (p[0] > w) p[0] -= w;
        if (p[1] < 0) p[1] += h;
        if (p[1] > h) p[1] -= h;
        ctx.fillRect(p[0], p[1], 1.3, 1.3);
      }
    },
  };
  // --- Lorenz
  let L: V3[] = [];
  const lorenz: Scene = {
    name: "Lorenz attractor",
    formula: "ẋ = σ(y − x), ẏ = x(ρ − z) − y, ż = xy − βz",
    trails: 0,
    reset: () => {
      L = [[0.1, 0, 0]];
      for (let i = 0; i < 400; i++) L.push(rk4Step(L[L.length - 1], 0.01, LORENZ_CLASSIC));
      L = L.slice(-2);
    },
    frame: (ctx, w, h, t, pal) => {
      for (let k = 0; k < 4; k++) L.push(rk4Step(L[L.length - 1], 0.008, LORENZ_CLASSIC));
      if (L.length > 2400) L.splice(0, L.length - 2400);
      const a = t * 0.15;
      const s = Math.min(w, h) / 62;
      const P = (q: V3): [number, number] => [w * 0.62 + (q[0] * Math.cos(a) - q[1] * Math.sin(a)) * s, h * 0.9 - q[2] * s];
      ctx.lineWidth = 1.1;
      for (let i = 1; i < L.length; i++) {
        const A = P(L[i - 1]);
        const B = P(L[i]);
        ctx.strokeStyle = withAlpha(i > L.length - 300 ? pal.gold : pal.sage, 0.25 + (0.6 * i) / L.length);
        ctx.beginPath();
        ctx.moveTo(A[0], A[1]);
        ctx.lineTo(B[0], B[1]);
        ctx.stroke();
      }
    },
  };
  // --- Lissajous
  const lissajous: Scene = {
    name: "Lissajous curve",
    formula: "x = sin(3t + δ), y = sin(4t)",
    trails: 0,
    reset: () => {},
    frame: (ctx, w, h, t, pal) => {
      const s = Math.min(w, h) * 0.32;
      const d = t * 0.25;
      ctx.strokeStyle = pal.gold;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      for (let i = 0; i <= 900; i++) {
        const u = (2 * Math.PI * i) / 900;
        const x = w * 0.62 + s * Math.sin(3 * u + d);
        const y = h * 0.5 - s * Math.sin(4 * u);
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
      const u = t * 0.8;
      ctx.fillStyle = pal.ink;
      ctx.beginPath();
      ctx.arc(w * 0.62 + s * Math.sin(3 * u + d), h * 0.5 - s * Math.sin(4 * u), 4, 0, 7);
      ctx.fill();
    },
  };
  // --- Matrix transformation
  const matrix: Scene = {
    name: "Matrix transformation",
    formula: "x ↦ A(t)x,  A(t) = R(θt)·[[1, k(t)], [0, 1]]",
    trails: 0,
    reset: () => {},
    frame: (ctx, w, h, t, pal) => {
      const th = 0.35 * Math.sin(t * 0.4);
      const k = 0.8 * Math.sin(t * 0.3);
      const c = Math.cos(th);
      const sn = Math.sin(th);
      const A = [
        [c, c * k - sn],
        [sn, sn * k + c],
      ];
      const s = Math.min(w, h) / 9;
      const cx = w * 0.62;
      const cy = h * 0.5;
      const P = (x: number, y: number): [number, number] => [cx + (A[0][0] * x + A[0][1] * y) * s, cy - (A[1][0] * x + A[1][1] * y) * s];
      ctx.lineWidth = 1;
      for (let i = -6; i <= 6; i++) {
        ctx.strokeStyle = withAlpha(pal.sage, i === 0 ? 0.6 : 0.2);
        ctx.beginPath();
        let p = P(i, -6);
        ctx.moveTo(p[0], p[1]);
        p = P(i, 6);
        ctx.lineTo(p[0], p[1]);
        p = P(-6, i);
        ctx.moveTo(p[0], p[1]);
        p = P(6, i);
        ctx.lineTo(p[0], p[1]);
        ctx.stroke();
      }
      ctx.strokeStyle = pal.gold;
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (let i = 0; i <= 100; i++) {
        const a = (2 * Math.PI * i) / 100;
        const p = P(2 * Math.cos(a), 2 * Math.sin(a));
        if (i === 0) ctx.moveTo(p[0], p[1]);
        else ctx.lineTo(p[0], p[1]);
      }
      ctx.stroke();
    },
  };
  return [fourier, flow, lorenz, lissajous, matrix];
}

const SCENE_SECONDS = 9;

export function HeroCanvas({ onScene }: { onScene?: (name: string, formula: string) => void }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const reduced = useReducedMotion();
  const theme = useSettings((s) => s.theme);
  const [, setTick] = useState(0);
  useEffect(() => {
    const c = ref.current;
    if (!c) return;
    const ctx = c.getContext("2d")!;
    const scenes = makeScenes();
    let idx = 0;
    let sceneT = 0;
    let raf = 0;
    let last = performance.now();
    let pal = readPalette();
    let w = 0;
    let h = 0;
    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = c.clientWidth;
      h = c.clientHeight;
      c.width = w * dpr;
      c.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.fillStyle = pal.bg;
      ctx.fillRect(0, 0, w, h);
      scenes[idx].reset(w, h);
    };
    resize();
    onScene?.(scenes[0].name, scenes[0].formula);
    const ro = new ResizeObserver(resize);
    ro.observe(c);
    const step = (dt: number) => {
      sceneT += dt;
      if (sceneT > SCENE_SECONDS) {
        sceneT = 0;
        idx = (idx + 1) % scenes.length;
        pal = readPalette();
        scenes[idx].reset(w, h);
        onScene?.(scenes[idx].name, scenes[idx].formula);
        setTick((x) => x + 1);
      }
      const sc = scenes[idx];
      if (sc.trails > 0) {
        ctx.fillStyle = withAlpha(pal.bg, sc.trails);
        ctx.fillRect(0, 0, w, h);
      } else {
        ctx.fillStyle = pal.bg;
        ctx.fillRect(0, 0, w, h);
      }
      sc.frame(ctx, w, h, sceneT + idx * 10, pal);
      // fade in / out between systems
      const fade = Math.max(0, 1 - Math.min(sceneT, SCENE_SECONDS - sceneT) / 0.8);
      if (fade > 0) {
        ctx.fillStyle = withAlpha(pal.bg, fade);
        ctx.fillRect(0, 0, w, h);
      }
    };
    if (reduced) {
      // a single still frame of the Lissajous system
      idx = 3;
      sceneT = SCENE_SECONDS / 2;
      scenes[idx].frame(ctx, w, h, 3, pal);
      onScene?.(scenes[idx].name, scenes[idx].formula);
      return () => ro.disconnect();
    }
    const loop = (tm: number) => {
      const dt = Math.min(0.05, (tm - last) / 1000);
      last = tm;
      if (!document.hidden) step(dt);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reduced, theme]);
  return <canvas ref={ref} className="absolute inset-0 h-full w-full" aria-hidden />;
}
