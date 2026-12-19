"use client";
import katex from "katex";
import { useMemo } from "react";

export function Tex({ math, display = false, className }: { math: string; display?: boolean; className?: string }) {
  const html = useMemo(() => {
    try {
      return katex.renderToString(math, { displayMode: display, throwOnError: false, strict: "ignore", trust: false, output: "htmlAndMathml" });
    } catch {
      return math;
    }
  }, [math, display]);
  return <span className={className} dangerouslySetInnerHTML={{ __html: html }} />;
}
