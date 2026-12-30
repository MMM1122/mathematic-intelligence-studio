"use client";
import { useEffect, useRef, useState, type ReactNode, type RefObject } from "react";
import { useT } from "@/i18n";
import { Btn } from "@/components/controls";
import { useLibrary } from "@/stores/library";
import { downloadJSON, exportCanvasPNG, recordingSupported, startCanvasRecording } from "@/lib/storage/export";
import type { LibraryKind } from "@/lib/storage/library";

export interface PlaybackApi {
  playing: boolean;
  toggle: () => void;
  restart: () => void;
  stepForward: () => void;
  /** Omit when stepping backward is not meaningful. */
  stepBack?: () => void;
  canBack?: boolean;
  speed: number;
  setSpeed: (s: number) => void;
  /** Simulation-time readout, e.g. "iteration 12". */
  clock?: ReactNode;
}

export interface ViewToggles {
  grid?: [boolean, (v: boolean) => void];
  equations?: [boolean, (v: boolean) => void];
  trails?: [boolean, (v: boolean) => void];
}

export interface ExperimentControlsProps {
  experimentId: string;
  title: string;
  playback?: PlaybackApi;
  onReset?: () => void;
  onRandomize?: () => void;
  seed?: [number, (s: number) => void];
  toggles?: ViewToggles;
  fullscreenRef?: RefObject<HTMLElement | null>;
  canvasRef?: RefObject<HTMLCanvasElement | null>;
  /** Exact, reproducible parameters + any results worth exporting. */
  getState: () => Record<string, unknown>;
  saveKind?: LibraryKind;
}

const SPEEDS = [0.25, 0.5, 1, 2, 4];

export function ExperimentControls(p: ExperimentControlsProps) {
  const t = useT();
  const add = useLibrary((s) => s.add);
  const [storageError,warn]=useState(false)
  const [saved, setSaved] = useState(false);
  const [recording, setRecording] = useState(false);
  const [canRecord, setCanRecord] = useState(false);
  const stopRef = useRef<null | (() => void)>(null);
  useEffect(() => {
    // capability check must run in the browser after mount
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setCanRecord(recordingSupported());
    return () => stopRef.current?.();
  }, []);

  const pb = p.playback;
  const fs = () => {
    const el = p.fullscreenRef?.current;
    if (!el) return;
    if (document.fullscreenElement) void document.exitFullscreen();
    else void el.requestFullscreen?.();
  };
  const save = () => {
    try {add({ kind: p.saveKind ?? "experiment", title: `${p.title} — ${new Date().toLocaleString()}`, experimentId: p.experimentId, params: p.getState() })
     warn(!localStorage.getItem("mim.library.v1"))
    } catch {warn(true)}
    setSaved(true);
    setTimeout(() => setSaved(false), 1600);
  };
  const record = () => {
    if (recording) {
      stopRef.current?.();
      stopRef.current = null;
      setRecording(false);
      return;
    }
    const c = p.canvasRef?.current;
    if (!c) return;
    try {
      stopRef.current = startCanvasRecording(c, `${p.experimentId}.webm`);
      setRecording(true);
    } catch {
      setCanRecord(false);
    }
  };

  return (
    <div className="flex flex-wrap items-center gap-x-1 gap-y-1 border-y border-line bg-bg2/60 px-2 py-1.5">
      {pb && (
        <>
          <Btn onClick={pb.toggle} title={pb.playing ? t({ en: "Pause (Space)", zh: "暂停" }) : t({ en: "Play (Space)", zh: "播放" })} active={pb.playing}>
            {pb.playing ? "❚❚" : "▶"}
            <span className="hidden sm:inline">{pb.playing ? t({ en: "Pause", zh: "暂停" }) : t({ en: "Play", zh: "播放" })}</span>
          </Btn>
          <Btn onClick={pb.restart} title={t({ en: "Restart", zh: "重新开始" })}>
            ↺
          </Btn>
          {pb.stepBack && (
            <Btn onClick={pb.stepBack} disabled={!pb.canBack} title={t({ en: "Step backward (restores saved snapshot)", zh: "后退一步（恢复快照）" })}>
              ⏮
            </Btn>
          )}
          <Btn onClick={pb.stepForward} title={t({ en: "Step forward", zh: "前进一步" })}>
            ⏭
          </Btn>
          <label className="ml-1 flex items-center gap-1 text-[12px] text-ink-dim">
            <span className="sr-only">{t({ en: "Playback speed", zh: "播放速度" })}</span>
            <select value={pb.speed} onChange={(e) => pb.setSpeed(parseFloat(e.target.value))} className="bg-transparent font-mono text-ink" aria-label="Playback speed">
              {SPEEDS.map((s) => (
                <option key={s} value={s} className="bg-bg2">
                  {s}×
                </option>
              ))}
            </select>
          </label>
          {pb.clock && <span className="ml-2 font-mono text-[11.5px] text-muted">{pb.clock}</span>}
          <span className="mx-1 h-4 w-px bg-line" />
        </>
      )}
      {p.onReset && (
        <Btn onClick={p.onReset} title={t({ en: "Reset parameters", zh: "重置参数" })}>
          {t({ en: "Reset", zh: "重置" })}
        </Btn>
      )}
      {p.onRandomize && (
        <Btn onClick={p.onRandomize} title={t({ en: "Randomize (new seed)", zh: "随机化（新种子）" })}>
          ⚄ {t({ en: "Randomize", zh: "随机" })}
        </Btn>
      )}
      {p.seed && (
        <label className="flex items-center gap-1 text-[12px] text-ink-dim" title={t({ en: "Fixed random seed: identical seeds reproduce identical results", zh: "固定随机种子：相同种子得到相同结果" })}>
          {t({ en: "seed", zh: "种子" })}
          <input
            type="number"
            value={p.seed[0]}
            onChange={(e) => {
              const v = parseInt(e.target.value, 10);
              if (Number.isFinite(v)) p.seed![1](v);
            }}
            className="w-20 border border-line bg-transparent px-1 font-mono text-ink"
          />
        </label>
      )}
      {p.toggles && <span className="mx-1 h-4 w-px bg-line" />}
      {p.toggles?.grid && (
        <Btn active={p.toggles.grid[0]} onClick={() => p.toggles!.grid![1](!p.toggles!.grid![0])} title={t({ en: "Show / hide grid", zh: "显示/隐藏网格" })}>
          #
        </Btn>
      )}
      {p.toggles?.equations && (
        <Btn active={p.toggles.equations[0]} onClick={() => p.toggles!.equations![1](!p.toggles!.equations![0])} title={t({ en: "Show / hide equations", zh: "显示/隐藏公式" })}>
          ƒ
        </Btn>
      )}
      {p.toggles?.trails && (
        <Btn active={p.toggles.trails[0]} onClick={() => p.toggles!.trails![1](!p.toggles!.trails![0])} title={t({ en: "Show / hide trails", zh: "显示/隐藏轨迹" })}>
          ∿
        </Btn>
      )}
      <span className="ml-auto" />
      {p.fullscreenRef && (
        <Btn onClick={fs} title={t({ en: "Fullscreen", zh: "全屏" })}>
          ⛶
        </Btn>
      )}
      <Btn onClick={save} title={t({ en: "Save experiment to your library", zh: "保存到个人库" })} active={saved}>
        {saved&&!storageError ? t({ en: "Saved ✓", zh: "已保存 ✓" }) : t({ en: "Save", zh: "保存" })}
      </Btn>
      {storageError&&<span role="alert" className="text-xs text-danger">{t({en:"Storage unavailable. Export JSON before leaving this session.",zh:"存储不可用，离开前请导出 JSON。"})}</span>}
      {p.canvasRef && (
        <Btn onClick={() => p.canvasRef?.current && exportCanvasPNG(p.canvasRef.current, `${p.experimentId}.png`)} title={t({ en: "Export PNG", zh: "导出 PNG" })}>
          PNG
        </Btn>
      )}
      <Btn
        onClick={() => downloadJSON({ schema: "math-in-motion/experiment", version: 1, experimentId: p.experimentId, exportedAt: new Date().toISOString(), state: p.getState() }, `${p.experimentId}.json`)}
        title={t({ en: "Export experiment JSON", zh: "导出实验 JSON" })}
      >
        JSON
      </Btn>
      {p.canvasRef && canRecord && (
        <Btn onClick={record} active={recording} title={t({ en: "Record WebM", zh: "录制 WebM" })}>
          {recording ? "■ " + t({ en: "Stop", zh: "停止" }) : "● WebM"}
        </Btn>
      )}
    </div>
  );
}

/** Restore parameters saved in the library when the URL contains ?load=<itemId>. */
export function loadSavedParams<T>(experimentId: string): Partial<T> | undefined {
  if (typeof window === "undefined") return undefined;
  const id = new URLSearchParams(window.location.search).get("load");
  if (!id) return undefined;
  const item = useLibrary.getState().items.find((i) => i.id === id && i.experimentId === experimentId);
  return item?.params&&typeof item.params==="object"&&!Array.isArray(item.params)?item.params as Partial<T>:undefined;
}

/** Space toggles playback when focus is not in a form field. */
export function useSpaceToPlay(toggle: (() => void) | undefined) {
  const ref = useRef(toggle);
  useEffect(() => {
    ref.current = toggle;
  });
  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      if (e.code !== "Space" || !ref.current || (e.target as HTMLElement)?.isContentEditable || document.querySelector("[data-practice-focus]")) return;
      const tag = (e.target as HTMLElement)?.tagName;
      if (["INPUT", "TEXTAREA", "SELECT", "BUTTON"].includes(tag)) return;
      e.preventDefault();
      ref.current?.();
    };
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, []);
}
