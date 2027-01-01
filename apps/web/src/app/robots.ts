import type { MetadataRoute } from "next";
import { getSiteUrl } from "@/lib/seo";

export default function robots(): MetadataRoute.Robots {
  const base = getSiteUrl();
  return {
    rules: [
      {
        userAgent: "*",
        allow: ["/", "/cs/", "/en/"],
        disallow: ["/cs/passport", "/en/passport", "/api/"],
      },
    ],
    sitemap: `${base}/sitemap.xml`,
  };
}
