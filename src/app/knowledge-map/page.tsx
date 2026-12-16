import type { Metadata } from "next";
import { Suspense } from "react";
import { KnowledgeMap } from "./map-client";

export const metadata: Metadata = { title: "Knowledge Map" };

export default function Page() {
  return (
    <Suspense fallback={<div className="p-8 font-mono text-[12px] text-muted">laying out graph…</div>}>
      <KnowledgeMap />
    </Suspense>
  );
}
