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
  classification: dynamic(() => import("./Classification"), { ssr: false, loading: Loading }),
  clustering: dynamic(() => import("./Clustering"), { ssr: false, loading: Loading }),
  "neural-networks": dynamic(() => import("./NeuralNetwork"), { ssr: false, loading: Loading }),
  generalization: dynamic(() => import("./Generalization"), { ssr: false, loading: Loading }),
  "high-dimensional": dynamic(() => import("./HighDimensional"), { ssr: false, loading: Loading }),
  "dot-product": dynamic(() => import("./foundations/DotProduct"), { ssr: false, loading: Loading }),
  "vectors-projection": dynamic(() => import("./foundations/VectorsProjection"), { ssr: false, loading: Loading }),
  taylor: dynamic(() => import("./foundations/Taylor"), { ssr: false, loading: Loading }),
  clt: dynamic(() => import("./foundations/CentralLimit"), { ssr: false, loading: Loading }),
  "basis-change": dynamic(() => import("./foundations/BasisChange"), { ssr: false, loading: Loading }),
  "eigen-determinant": dynamic(() => import("./foundations/EigenDeterminant"), { ssr: false, loading: Loading }),
  "multivariable-calculus": dynamic(() => import("./foundations/MultivariableCalculus"), { ssr: false, loading: Loading }),
  distributions: dynamic(() => import("./foundations/Distributions"), { ssr: false, loading: Loading }),
  "bayes-mle": dynamic(() => import("./foundations/BayesMLE"), { ssr: false, loading: Loading }),
  optimizers: dynamic(() => import("./foundations/Optimizers"), { ssr: false, loading: Loading }),
  "information-theory": dynamic(() => import("./foundations/InformationTheory"), { ssr: false, loading: Loading }),
  cryptography: dynamic(() => import("./foundations/Cryptography"), { ssr: false, loading: Loading }),
  "quantum-canvas": dynamic(() => import("./foundations/QuantumCanvas"), { ssr: false, loading: Loading }),
  "probability-universe": dynamic(() => import("./art/ProbabilityUniverse"), { ssr: false, loading: Loading }),
  "chaos-garden": dynamic(() => import("./art/ChaosGarden"), { ssr: false, loading: Loading }),
  "infinite-worlds": dynamic(() => import("./art/InfiniteWorlds"), { ssr: false, loading: Loading }),
  emergence: dynamic(() => import("./art/Emergence"), { ssr: false, loading: Loading }),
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
