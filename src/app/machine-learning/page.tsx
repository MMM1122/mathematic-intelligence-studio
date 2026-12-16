import type { Metadata } from "next";
import { MLIndex } from "./ml-index";

export const metadata: Metadata = { title: "Machine Learning Lab" };

export default function Page() {
  return <MLIndex />;
}
