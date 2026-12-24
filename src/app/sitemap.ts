import type { MetadataRoute } from "next";
import { availableIds, STUDIO_ROUTES, type StudioId } from "@/data/experiment-registry";
import { SITE_URL } from "@/lib/site";

const STATIC_ROUTES = ["/", "/foundations", "/machine-learning", "/machine-learning/path", "/equations", "/art", "/research", "/research/representations", "/counterexamples", "/composer", "/knowledge-map", "/library"];

/** Studios whose experiments have their own `/[experiment]` pages. */
const EXPERIMENT_STUDIOS: StudioId[] = ["foundations", "machine-learning", "art", "research"];

export default function sitemap(): MetadataRoute.Sitemap {
  const experiments = EXPERIMENT_STUDIOS.flatMap((studio) => availableIds(studio).map((id) => `${STUDIO_ROUTES[studio]}/${id}`));
  return [...STATIC_ROUTES, ...experiments].map((path) => ({
    url: `${SITE_URL}${path === "/" ? "" : path}`,
    changeFrequency: "monthly",
    priority: path === "/" ? 1 : path.split("/").length === 2 ? 0.8 : 0.6,
  }));
}
