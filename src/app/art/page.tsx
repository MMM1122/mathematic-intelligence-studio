import type { Metadata } from "next";
import { ArtIndex } from "./index-client";

export const metadata: Metadata = {
  title: "Mathematical Art Gallery",
  description: "Generative art computed from mathematics: Fourier epicycles, Lorenz attractors, Lissajous curves, fractals and more.",
  alternates: { canonical: "/art" },
};

export default function Page() {
  return <ArtIndex />;
}
