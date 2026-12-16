"use client";
import type { ReactNode, RefObject } from "react";
import { useT } from "@/i18n";
import type { ExperimentMeta } from "@/data/experiment-registry";
import type { LearningContent } from "@/components/learning/types";
import { Segmented } from "@/components/controls";
import { Workspace } from "./Workspace";

export type ViewMode = "art" | "science";

/** Art Mode: immersive canvas with minimal interface. Science Mode: the full workspace. */
export function ArtShell({
  meta,
  mode,
  setMode,
  canvas,
  panel,
  controls,
  learning,
  below,
  centerRef,
}: {
  meta: ExperimentMeta;
  mode: ViewMode;
  setMode: (m: ViewMode) => void;
  canvas: ReactNode;
  panel: ReactNode;
  controls: ReactNode;
  learning?: LearningContent;
  below?: ReactNode;
  centerRef: RefObject<HTMLDivElement | null>;
}) {
  const t = useT();
  const switcher = (
    <div className="absolute right-3 top-3 z-10">
      <Segmented
        ariaLabel="View mode"
        value={mode}
        onChange={setMode}
        options={[
          { value: "art", label: t({ en: "Art", zh: "艺术" }) },
          { value: "science", label: t({ en: "Science", zh: "科学" }) },
        ]}
      />
    </div>
  );
  if (mode === "art")
    return (
      <div className="flex flex-1 flex-col">
        <div ref={centerRef} className="relative h-[calc(100vh-56px-46px)] min-h-[420px] w-full bg-bg">
          {canvas}
          {switcher}
          <div className="pointer-events-none absolute bottom-4 left-5 font-serif text-[22px] italic text-ink/80">{t(meta.title)}</div>
        </div>
        {controls}
      </div>
    );
  return (
    <Workspace
      meta={meta}
      centerRef={centerRef}
      center={
        <>
          {canvas}
          {switcher}
        </>
      }
      right={panel}
      controls={controls}
      learning={learning}
      below={below}
    />
  );
}
