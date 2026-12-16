"use client";
import dynamic from "next/dynamic";
import type { ComponentType } from "react";

function Loading() {
  return <div className="flex h-[60vh] items-center justify-center font-mono text-[12px] text-muted">computing…</div>;
}


/** Experiment id → client component. Canvas/WebGL code never runs on the server. */
const COMPONENTS: Record<string, ComponentType> = {
  "gradient-descent": dynamic(() => import("./GradientDescent"), { ssr: false, loading: Loading }),
  "matrix-svd": dynamic(() => import("./MatrixSVD"), { ssr: false, loading: Loading }),
  pca: dynamic(() => import("./PCAStudio"), { ssr: false, loading: Loading }),
  regression: dynamic(() => import("./RegressionStudio"), { ssr: false, loading: Loading }),
  regularization: dynamic(() => import("./RegularizationLab"), { ssr: false, loading: Loading }),
  "vectors-projection": dynamic(() => import("./foundations/VectorsProjection"), { ssr: false, loading: Loading }),
  taylor: dynamic(() => import("./foundations/Taylor"), { ssr: false, loading: Loading }),
  clt: dynamic(() => import("./foundations/CentralLimit"), { ssr: false, loading: Loading }),
  fourier: dynamic(() => import("./art/FourierStudio"), { ssr: false, loading: Loading }),
  lissajous: dynamic(() => import("./art/Lissajous"), { ssr: false, loading: Loading }),
  lorenz: dynamic(() => import("./art/Lorenz"), { ssr: false, loading: Loading }),
  "flow-field": dynamic(() => import("./art/FlowField"), { ssr: false, loading: Loading }),
  "optimization-race": dynamic(() => import("./research/OptimizationRace"), { ssr: false, loading: Loading }),
  "regularization-battle": dynamic(() => import("./research/RegularizationBattle"), { ssr: false, loading: Loading }),
};

export function ExperimentLoader({ id }: { id: string }) {
  const C = COMPONENTS[id];
  if (!C) return <p className="p-8 text-ink-dim">Unknown experiment.</p>;
  return <C />;
}
