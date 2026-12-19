import type { Metadata } from "next";
import { LearningPath } from "./path-client";

export const metadata: Metadata = {
  title: "CPSC 340 Learning Path",
  description: "A guided path through the machine learning ideas behind UBC CPSC 340, from data geometry to neural networks.",
  alternates: { canonical: "/machine-learning/path" },
};

export default function Page() {
  return <LearningPath />;
}
