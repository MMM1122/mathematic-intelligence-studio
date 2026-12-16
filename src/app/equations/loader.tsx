"use client";
import dynamic from "next/dynamic";

export const EquationStudioLoader = dynamic(() => import("@/components/experiments/EquationStudio"), {
  ssr: false,
  loading: () => <div className="flex h-[60vh] items-center justify-center font-mono text-[12px] text-muted">loading…</div>,
});
