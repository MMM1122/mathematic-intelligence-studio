import type { Metadata } from "next";
import { ArtIndex } from "./index-client";

export const metadata: Metadata = { title: "Mathematical Art Gallery" };

export default function Page() {
  return <ArtIndex />;
}
