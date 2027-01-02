import type { MetadataRoute } from "next";
import { getServerApiClient } from "@/lib/api";
import { getSiteUrl } from "@/lib/seo";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = getSiteUrl();
  const staticRoutes = ["", "/local", "/semantic", "/about", "/architecture", "/legal"];
  const entries: MetadataRoute.Sitemap = [];

  for (const route of staticRoutes) {
    for (const loc of ["cs", "en", "de"] as const) {
      entries.push({
        url: `${base}/${loc}${route}`,
        changeFrequency: route === "" ? "daily" : "weekly",
        priority: route === "" ? 1.0 : route === "/local" || route === "/semantic" ? 0.9 : 0.75,
        alternates: {
          languages: {
            cs: `${base}/cs${route}`,
            en: `${base}/en${route}`,
            de: `${base}/de${route}`,
          },
        },
      });
    }
  }

  try {
    const api = getServerApiClient();
    const [atlas, categories] = await Promise.all([api.getAtlasGeoJson(), api.listCategories()]);

    for (const cat of categories) {
      entries.push(
        {
          url: `${base}/cs/categories/${cat.slugCs}`,
          changeFrequency: "weekly",
          priority: 0.85,
          alternates: {
            languages: {
              cs: `${base}/cs/categories/${cat.slugCs}`,
              en: `${base}/en/categories/${cat.slugEn}`,
              de: `${base}/de/categories/${cat.slugEn}`,
            },
          },
        },
        {
          url: `${base}/en/categories/${cat.slugEn}`,
          changeFrequency: "weekly",
          priority: 0.85,
        },
        {
          url: `${base}/de/categories/${cat.slugEn}`,
          changeFrequency: "weekly",
          priority: 0.85,
        },
      );
    }

    // Cap sitemap to top 10,000 localized URLs per single sitemap file (SEO standard <= 50k)
    const limitedFeatures = atlas.features.slice(0, 3000);
    for (const feature of limitedFeatures) {
      const csUrl = `${base}/cs/places/${feature.properties.slugCs}`;
      const enUrl = `${base}/en/places/${feature.properties.slugEn}`;
      const deUrl = `${base}/de/places/${feature.properties.slugEn}`;
      entries.push(
        {
          url: csUrl,
          changeFrequency: "weekly",
          priority: 0.85,
          alternates: { languages: { cs: csUrl, en: enUrl, de: deUrl } },
        },
        { url: enUrl, changeFrequency: "weekly", priority: 0.8 },
        { url: deUrl, changeFrequency: "weekly", priority: 0.8 },
      );
    }
  } catch {
    // Allow static sitemap generation when API is offline during build
  }

  return entries;
}
