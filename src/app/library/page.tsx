import type { Metadata } from "next";
import { LibraryClient } from "./library-client";

export const metadata: Metadata = {
  title: "Personal Library",
  description: "Your saved experiments and creations, stored locally in your browser and exportable as JSON.",
  alternates: { canonical: "/library" },
};

export default function Page() {
  return <LibraryClient />;
}
