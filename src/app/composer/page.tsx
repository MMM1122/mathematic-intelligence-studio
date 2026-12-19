import type { Metadata } from "next";
import { ComposerLoader } from "./loader";

export const metadata: Metadata = {
  title: "Math Composer",
  description: "Layer mathematical motion on a timeline, then hear it through sonification.",
  alternates: { canonical: "/composer" },
};

export default function Page() {
  return <ComposerLoader />;
}
