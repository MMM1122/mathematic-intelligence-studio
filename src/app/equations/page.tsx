import type { Metadata } from "next";
import { EquationStudioLoader } from "./loader";

export const metadata: Metadata = { title: "Equation Studio" };

export default function Page() {
  return <EquationStudioLoader />;
}
