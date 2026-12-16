import type { Metadata } from "next";
import { LearningPath } from "./path-client";

export const metadata: Metadata = { title: "CPSC 340 Learning Path" };

export default function Page() {
  return <LearningPath />;
}
