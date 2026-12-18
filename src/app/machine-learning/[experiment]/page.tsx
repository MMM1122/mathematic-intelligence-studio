import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { availableIds, getExperiment } from "@/data/experiment-registry";
import { ExperimentLoader } from "@/components/experiments/registry";

export function generateStaticParams() {
  return availableIds("machine-learning").map((experiment) => ({ experiment }));
}

export const dynamicParams = false;

export async function generateMetadata({ params }: PageProps<"/machine-learning/[experiment]">): Promise<Metadata> {
  const { experiment } = await params;
  const meta = getExperiment(experiment);
  if (!meta) return { title: "Experiment" };
  return {
    title: meta.title.en,
    description: meta.tagline.en,
    alternates: { canonical: `/${meta.studio}/${meta.id}` },
    openGraph: { title: `${meta.title.en} · Math in Motion`, description: meta.tagline.en, url: `/${meta.studio}/${meta.id}`, images: "/opengraph-image" },
    twitter: { card: "summary_large_image", title: `${meta.title.en} · Math in Motion`, description: meta.tagline.en, images: "/opengraph-image" },
  };
}

export default async function Page({ params }: PageProps<"/machine-learning/[experiment]">) {
  const { experiment } = await params;
  const meta = getExperiment(experiment);
  if (!meta || meta.studio !== "machine-learning" || meta.status !== "available") notFound();
  return <ExperimentLoader id={experiment} />;
}
