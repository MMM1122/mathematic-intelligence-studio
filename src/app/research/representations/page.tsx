import type { Metadata } from "next";
import { ResearchSettings } from "@/components/reasoning/ResearchSettings";

export const metadata: Metadata = {
  title: "Representations of Mathematics: Research Mode",
  description: "An optional, local-only mode that presents the same mathematics under four presentation conditions.",
  alternates: { canonical: "/research/representations" },
};

export default function Page() {
  return <ResearchSettings />;
}
