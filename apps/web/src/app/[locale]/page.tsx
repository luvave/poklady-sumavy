import type { Metadata } from "next";
import { AtlasExplorer } from "@/features/atlas/atlas-explorer";
import { getServerApiClient } from "@/lib/api";
import { isValidLocale, type Locale } from "@/lib/i18n";
import { buildLocalizedMetadata, buildWebsiteJsonLd } from "@/lib/seo";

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
    dePath: "/de",
    title:
      locale === "cs"
        ? "Poklady Šumavy — Interaktivní mapa, zaniklé obce a lokální výrobci"
        : locale === "de"
          ? "Poklady Šumavy — Interaktive Karte, verschwundene Dörfer & regionale Betriebe"
          : "Poklady Šumavy — Interactive Map, Vanished Villages & Local Producers",
    description:
      locale === "cs"
        ? "Objevte tisíce míst na Šumavě na jedné mapě — zaniklé obce, historické mapy od roku 1836, přírodní památky, souvislosti i lokální farmy a pekárny."
        : locale === "de"
          ? "Entdecke tausende Orte im Böhmerwald auf einer Karte — verschwundene Dörfer, historische Karten seit 1836, Naturdenkmäler und regionale Höfe."
          : "Explore thousands of places across Šumava on one map — vanished villages, historical maps since 1836, nature landmarks, stories, and local farms.",
  });
}

export default async function HomePage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale: raw } = await params;
  const locale: Locale = isValidLocale(raw) ? raw : "cs";
  const api = getServerApiClient();
  const websiteJsonLd = buildWebsiteJsonLd(locale);

  // Keep RSC payload tiny (~15 KB instead of 13.7 MB) so mobile & desktop navigation back to /cs is instant;
  // AtlasExplorer streams and caches the full GeoJSON collection on the client.
  const stats = await api.getStats().catch(() => null);

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(websiteJsonLd) }}
      />
      <AtlasExplorer locale={locale} initialGeoJson={null} stats={stats} />
    </>
  );
}
