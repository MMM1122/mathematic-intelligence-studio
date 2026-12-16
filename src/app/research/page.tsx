import type { Metadata } from "next";
import { ResearchIndex } from "./index-client";

export const metadata: Metadata = { title: "Research Playground" };

export default function Page() {
  return <ResearchIndex />;
}
