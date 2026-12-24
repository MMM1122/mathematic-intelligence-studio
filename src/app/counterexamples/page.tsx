import type { Metadata } from "next";
import { CounterexampleLab } from "@/components/reasoning/CounterexampleLab";

export const metadata: Metadata = {
  title: "Counterexample Laboratory",
  description: "Interactive experiments that show when mathematical statements fail, which assumption they were missing, and how to correct them.",
  alternates: { canonical: "/counterexamples" },
};

export default function Page() {
  return <CounterexampleLab />;
}
