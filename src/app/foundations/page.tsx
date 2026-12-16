import type { Metadata } from "next";
import { FoundationsIndex } from "./index-client";

export const metadata: Metadata = { title: "Mathematical Foundations" };

export default function Page() {
  return <FoundationsIndex />;
}
