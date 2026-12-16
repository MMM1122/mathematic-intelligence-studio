import type { Metadata } from "next";
import { ComposerLoader } from "./loader";

export const metadata: Metadata = { title: "Math Composer" };

export default function Page() {
  return <ComposerLoader />;
}
