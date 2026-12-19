/** Canonical origin used for metadata, the sitemap and social previews. */
export const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL ??
  (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "https://math-in-motion-xi.vercel.app")
).replace(/\/$/, "");

export const SITE_NAME = "Math in Motion";
export const SITE_TAGLINE = "See the invisible. Understand the abstract.";
export const SITE_DESCRIPTION =
  "See the invisible. Understand the abstract. A living laboratory for mathematics, machine intelligence, and creative discovery.";
