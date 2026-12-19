import type { Metadata } from "next";
import { FoundationsIndex } from "./index-client";

export const metadata: Metadata = {
  title: "Mathematical Foundations",
  description: "Interactive linear algebra, calculus, probability and optimization experiments you can play, pause and step through.",
  alternates: { canonical: "/foundations" },
};

export default function Page() {
  return <FoundationsIndex />;
}
