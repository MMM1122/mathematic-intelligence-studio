import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { availableIds, getExperiment } from "@/data/experiment-registry";
import { ExperimentLoader } from "@/components/experiments/registry";

export function generateStaticParams() {
  return availableIds("art").map((experiment) => ({ experiment }));
}

export const dynamicParams = false;

export async function generateMetadata({ params }: PageProps<"/art/[experiment]">): Promise<Metadata> {
  const { experiment } = await params;
  return { title: getExperiment(experiment)?.title.en ?? "Experiment" };
}

export default async function Page({ params }: PageProps<"/art/[experiment]">) {
  const { experiment } = await params;
  const meta = getExperiment(experiment);
  if (!meta || meta.studio !== "art" || meta.status !== "available") notFound();
  return <ExperimentLoader id={experiment} />;
}
