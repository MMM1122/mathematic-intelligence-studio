import type { Metadata } from "next";
import { EquationStudioLoader } from "./loader";

export const metadata: Metadata = {
  title: "Equation Studio",
  description: "Type an equation and watch it move: validated expressions plotted live as explicit, parametric and polar curves.",
  alternates: { canonical: "/equations" },
};

export default function Page() {
  return <EquationStudioLoader />;
}
