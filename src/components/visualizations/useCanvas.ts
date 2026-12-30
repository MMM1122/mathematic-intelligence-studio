"use client";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { useSettings } from "@/stores/settings";

export interface CanvasSize {
  w: number;
  h: number;
  dpr: number;
}

/**
 * High-DPI canvas that tracks its container size. The draw callback runs after every
 * React render (state changes) and on resize; animation loops can call `redraw`.
 */
export function useCanvas(draw: (ctx: CanvasRenderingContext2D, size: CanvasSize) => void) {
  const ref = useRef<HTMLCanvasElement | null>(null);
  const drawRef = useRef(draw);
  const [size, setSize] = useState<CanvasSize>({ w: 0, h: 0, dpr: 1 });
  const theme = useSettings((s) => s.theme);

  useLayoutEffect(() => {
    drawRef.current = draw;
  });

  const redraw = useCallback(() => {
    const c = ref.current;
    if (!c) return;
    const ctx = c.getContext("2d");
    if (!ctx) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
    const w = c.clientWidth;
    const h = c.clientHeight;
    if (w === 0 || h === 0) return;
    if (c.width !== Math.round(w * dpr) || c.height !== Math.round(h * dpr)) {
      c.width = Math.round(w * dpr);
      c.height = Math.round(h * dpr);
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    drawRef.current(ctx, { w, h, dpr });
  }, []);

  useEffect(() => {
    const c = ref.current;
    if (!c) return;
    const ro = new ResizeObserver(() => {
      setSize({ w: c.clientWidth, h: c.clientHeight, dpr: Math.min(window.devicePixelRatio || 1, 2.5) });
    });
    ro.observe(c);
    return () => ro.disconnect();
  }, []);

  // redraw after every render, including theme changes and resizes
  useEffect(() => {
    redraw();
  });

  return { ref, size, redraw, theme };
}

/** True when animations should be minimised (OS preference or user override). */
export function useReducedMotion(): boolean {
  const override = useSettings((s) => s.reducedMotion);
  const [os, setOs] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setOs(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);
  return override ?? os;
}

/**
 * Fixed-rate simulation clock. Simulation steps advance at `stepsPerSecond × speed`
 * regardless of the display frame rate; rendering happens once per frame.
 * The loop pauses while the page is hidden.
 */
export function usePlayback(onSteps: (n: number) => boolean | void, stepsPerSecond: number, maxStepsPerFrame = 20) {
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(1);
  const cb = useRef(onSteps);
  useLayoutEffect(() => {
    cb.current = onSteps;
  });
  useEffect(() => {
    if (!playing) return;
    let raf = 0;
    let last = performance.now();
    let acc = 0;
    const loop = (t: number) => {
      const dt = Math.min(0.1, (t - last) / 1000);
      last = t;
      if (!document.hidden && !document.querySelector("[data-practice-focus]")) {
        acc += dt * stepsPerSecond * speed;
        const n = Math.min(Math.floor(acc), maxStepsPerFrame);
        acc -= Math.floor(acc);
        if (n > 0 && cb.current(n) === false) {
          setPlaying(false);
          return;
        }
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [playing, speed, stepsPerSecond, maxStepsPerFrame]);
  return { playing, setPlaying, toggle: () => setPlaying((p) => !p), speed, setSpeed };
}

/** Continuous animation loop (rendering time), paused when hidden or when disabled. */
export function useAnimationFrame(cb: (dt: number, t: number) => void, enabled: boolean) {
  const ref = useRef(cb);
  useLayoutEffect(() => {
    ref.current = cb;
  });
  useEffect(() => {
    if (!enabled) return;
    let raf = 0;
    let last = performance.now();
    const loop = (t: number) => {
      const dt = Math.min(0.05, (t - last) / 1000);
      last = t;
      if (!document.hidden) ref.current(dt, t / 1000);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [enabled]);
}
