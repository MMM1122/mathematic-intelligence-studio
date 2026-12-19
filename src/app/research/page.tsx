import type { Metadata } from "next";
import { ResearchIndex } from "./index-client";

export const metadata: Metadata = {
  title: "Research Playground",
  description: "Controlled experiments that race optimizers and pit regularizers against each other, with seeds you can reproduce.",
  alternates: { canonical: "/research" },
};

export default function Page() {
  return <ResearchIndex />;
}
