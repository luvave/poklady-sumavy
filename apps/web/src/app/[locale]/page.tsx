import type { Metadata } from "next";
import { AtlasExplorer } from "@/features/atlas/atlas-explorer";
import { getServerApiClient } from "@/lib/api";
import { isValidLocale, type Locale } from "@/lib/i18n";
import { buildLocalizedMetadata } from "@/lib/seo";

export const revalidate = 300;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale: raw } = await params;
  const locale: Locale = isValidLocale(raw) ? raw : "cs";
  return buildLocalizedMetadata({
    locale,
    csPath: "/cs",
    enPath: "/en",
    title:
      locale === "cs"
        ? "Poklady Šumavy — Živý sémantický atlas & Stroj času (1836–2026)"
        : "Poklady Šumavy — Live Semantic Atlas & Time Machine (1836–2026)",
    description:
      locale === "cs"
        ? "Interaktivní sémantický atlas 2 800+ šumavských míst z Wikidat, NPÚ a OpenStreetMap se strojem času 1836–2026, zaniklými obcemi a lokálními výrobci."
        : "Interactive semantic atlas of 2,800+ Šumava entities from Wikidata, NPÚ, and OpenStreetMap with an 1836–2026 Time Machine, vanished villages, and local producers.",
  });
}

export default async function HomePage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale: raw } = await params;
  const locale: Locale = isValidLocale(raw) ? raw : "cs";
  const api = getServerApiClient();

  const [geoJson, stats] = await Promise.all([
    api.getAtlasGeoJson().catch(() => null),
    api.getStats().catch(() => null),
  ]);

  return <AtlasExplorer locale={locale} initialGeoJson={geoJson} stats={stats} />;
}
