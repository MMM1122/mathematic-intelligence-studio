import type { Metadata } from "next";
import { MLIndex } from "./ml-index";

export const metadata: Metadata = {
  title: "Machine Learning Lab",
  description: "Hands-on machine learning experiments for UBC CPSC 340 prep: gradient descent, SVD, PCA, regression, regularization and beyond.",
  alternates: { canonical: "/machine-learning" },
};

export default function Page() {
  return <MLIndex />;
}
