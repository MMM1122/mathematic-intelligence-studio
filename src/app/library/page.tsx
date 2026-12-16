import type { Metadata } from "next";
import { LibraryClient } from "./library-client";

export const metadata: Metadata = { title: "Personal Library" };

export default function Page() {
  return <LibraryClient />;
}
