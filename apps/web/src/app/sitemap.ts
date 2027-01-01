import type { MetadataRoute } from "next";
import { getServerApiClient } from "@/lib/api";
import { getSiteUrl } from "@/lib/seo";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = getSiteUrl();
  const staticPaths = [
    "/cs",
    "/en",
    "/cs/explore",
    "/en/explore",
    "/cs/play",
    "/en/play",
    "/cs/about",
    "/en/about",
    "/cs/architecture",
    "/en/architecture",
    "/cs/legal",
    "/en/legal",
  ];

  const entries: MetadataRoute.Sitemap = staticPaths.map((path) => ({
    url: `${base}${path}`,
    changeFrequency: "weekly",
    priority: path === "/cs" || path === "/en" ? 1.0 : 0.8,
  }));

  try {
    const api = getServerApiClient();
    const [atlas, categories] = await Promise.all([api.getAtlasGeoJson(), api.listCategories()]);

    for (const cat of categories) {
      entries.push(
        { url: `${base}/cs/categories/${cat.slugCs}`, changeFrequency: "weekly", priority: 0.85 },
        { url: `${base}/en/categories/${cat.slugEn}`, changeFrequency: "weekly", priority: 0.85 },
      );
    }

    for (const feature of atlas.features) {
      entries.push(
        {
          url: `${base}/cs/places/${feature.properties.slugCs}`,
          changeFrequency: "weekly",
          priority: 0.9,
        },
        {
          url: `${base}/en/places/${feature.properties.slugEn}`,
          changeFrequency: "weekly",
          priority: 0.9,
        },
      );
    }
  } catch {
    // Allow static sitemap generation when API is offline during build
  }

  return entries;
}
