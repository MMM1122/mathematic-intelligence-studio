"use client";
import { useQuery } from "@/components/studio/query";
import { loadSavedParams } from "@/components/studio/ExperimentControls";
import dynamic from "next/dynamic";
import { useT } from "@/i18n";
import type { ComponentType } from "react";

function Loading() {
  const t = useT();
  return <div className="flex h-[60vh] items-center justify-center font-mono text-[12px] text-muted">{t({ en: "Computing…", zh: "正在计算…" })}</div>;
}

/** Experiment id → client component. Canvas/WebGL code never runs on the server. */
const COMPONENTS: Record<string, ComponentType> = {
  convolutions: dynamic(() => import("./course/Windows"), { ssr: false, loading: Loading }),
  autodiff: dynamic(() => import("./course/Autodiff"), { ssr: false, loading: Loading }),

  "outlier-detection": dynamic(() => import("./course/Density").then((m) => m.Outliers), { ssr: false, loading: Loading }),
  factorization: dynamic(() => import("./course/Factors").then((m) => m.Factors), { ssr: false, loading: Loading }),
  "manifold-learning": dynamic(() => import("./course/Manifold"), { ssr: false, loading: Loading }),

  ensembles: dynamic(() => import("./course/Ensembles"), { ssr: false, loading: Loading }),
  multiclass: dynamic(() => import("./course/Multi"), { ssr: false, loading: Loading }),
  kernels: dynamic(() => import("./course/Kernels"), { ssr: false, loading: Loading }),
  "feature-selection": dynamic(() => import("./course/Features").then((m) => m.Selection), { ssr: false, loading: Loading }),
  "data-exploration": dynamic(() => import("./course/Features").then((m) => m.Data), { ssr: false, loading: Loading }),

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

const variants: Record<string, ComponentType> = {
  "basis-change:gram-schmidt": dynamic(() => import("./foundations/FactorSteps").then(m=>m.GramSchmidt),{ssr:false,loading:Loading}),
  "basis-change:qr": dynamic(() => import("./foundations/FactorSteps").then(m=>m.QR),{ssr:false,loading:Loading}),
  "eigen-determinant:diagonalization": dynamic(() => import("./foundations/FactorSteps").then(m=>m.Diagonalization),{ssr:false,loading:Loading}),
  "eigen-determinant:spectral-decomposition": dynamic(() => import("./foundations/FactorSteps").then(m=>m.Spectral),{ssr:false,loading:Loading}),
  "neural-networks:training": dynamic(() => import("./course/Training"), { ssr: false, loading: Loading }),
  "convolutions:cnn": dynamic(() => import("./course/Windows").then((m) => m.CNN), { ssr: false, loading: Loading }),

  "clustering:dbscan": dynamic(() => import("./course/Density").then((m) => m.Density), { ssr: false, loading: Loading }),
  "pca:svd": dynamic(() => import("./course/Factors").then((m) => m.SVD), { ssr: false, loading: Loading }),
  "factorization:recommendations": dynamic(() => import("./course/Factors").then((m) => m.Recommendations), { ssr: false, loading: Loading }),

  "regression:robust": dynamic(() => import("./course/Robust"), { ssr: false, loading: Loading }),
  "ensembles:boosting": dynamic(() => import("./course/Ensembles"), { ssr: false, loading: Loading }),
  "classification:perceptron": dynamic(() => import("./course/Multi").then((m) => m.Perceptron), { ssr: false, loading: Loading }),
  "classification:bernoulli": dynamic(() => import("./course/Probability").then((m) => m.Bernoulli), { ssr: false, loading: Loading }),
  "bayes-mle:map": dynamic(() => import("./course/Probability").then((m) => m.MapEstimate), { ssr: false, loading: Loading }),
  "data-exploration:features": dynamic(() => import("./course/Features").then((m) => m.Data), { ssr: false, loading: Loading }),

  "pca:quiet": dynamic(() => import("./Quiet"), { ssr: false, loading: Loading }),
};
export function ExperimentLoader({ id }: { id: string }) {
  const query = useQuery();
  const saved = loadSavedParams<{ mode: string }>(id);
  const mode = saved ? (typeof saved.mode === "string" ? saved.mode : "") : query.get("mode") || "";
  const C = variants[id + ":" + mode] ?? COMPONENTS[id];
  if (!C) return <p className="p-8 text-ink-dim">Unknown experiment.</p>;
  return <C key={id + ":" + query.get("load")} />;
}
