"use client";
import dynamic from "next/dynamic";

const Composer = dynamic(() => import("./composer-client"), {
  ssr: false,
  loading: () => <div className="flex h-[60vh] items-center justify-center font-mono text-[12px] text-muted">loading composer…</div>,
});

export function ComposerLoader() {
  return <Composer />;
}
