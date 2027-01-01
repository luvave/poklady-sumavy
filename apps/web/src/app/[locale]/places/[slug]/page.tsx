import type { PlaceDetailDto } from "@poklady/api-client";
import {
  AppAnchor,
  AppBadge,
  AppButton,
  AppCard,
  AppContainer,
  AppDivider,
  AppGroup,
  AppImage,
  AppSimpleGrid,
  AppStack,
  AppText,
  AppTitle,
} from "@poklady/ui";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getServerApiClient } from "@/lib/api";
import { isValidLocale, type Locale, pickLocalized } from "@/lib/i18n";
import { buildLocalizedMetadata, buildPlaceJsonLd } from "@/lib/seo";
import { TimeMachineMap } from "@/lib/time-machine-map";

export const revalidate = 300;

async function fetchPlace(slug: string): Promise<PlaceDetailDto | null> {
  try {
    const place = await getServerApiClient().getPlaceBySlug(slug);
    if (!place.weather) {
      try {
        const lat = place.latitude.toFixed(2);
        const lon = place.longitude.toFixed(2);
        const res = await fetch(
          `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,wind_speed_10m,weather_code&timezone=Europe%2FPrague`,
          { next: { revalidate: 1800 }, signal: AbortSignal.timeout(3000) },
        );
        if (res.ok) {
          const json = (await res.json()) as {
            current?: { temperature_2m: number; wind_speed_10m: number; weather_code: number };
          };
          if (json.current) {
            place.weather = {
              temperatureC: json.current.temperature_2m,
              windSpeedKmh: json.current.wind_speed_10m,
              weatherCode: json.current.weather_code,
              attribution: "Weather data by Open-Meteo.com (CC BY 4.0)",
              attributionUrl: "https://open-meteo.com/",
            };
          }
        }
      } catch {
        // Keep null weather fallback if Open-Meteo is unreachable
      }
    }
    return place;
  } catch {
    return null;
  }
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}): Promise<Metadata> {
  const { locale: raw, slug } = await params;
  const locale: Locale = isValidLocale(raw) ? raw : "cs";
  const place = await fetchPlace(slug);
  if (!place) return { title: "Not found — Poklady Šumavy" };

  const name = pickLocalized(locale, place.nameCs, place.nameEn);
  const summary = pickLocalized(locale, place.summaryCs, place.summaryEn);
  return buildLocalizedMetadata({
    locale,
    csPath: `/cs/places/${place.slugCs}`,
    enPath: `/en/places/${place.slugEn}`,
    title: `${name} — ${locale === "cs" ? "Stroj času & Sémantický atlas" : "Time Machine & Semantic Atlas"} | Poklady Šumavy`,
    description: summary,
    imageUrl: place.media.imageUrl || undefined,
  });
}

function relationLabel(type: string, locale: Locale): string {
  switch (type) {
    case "same-municipality":
      return locale === "cs" ? "Stejná obec (P131)" : "Same municipality (P131)";
    case "nearby-vanished":
      return locale === "cs" ? "Zaniklá osada v okolí" : "Nearby vanished village";
    default:
      return locale === "cs" ? "Související památka" : "Related heritage";
  }
}

export default async function PlaceDetailPage({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}) {
  const { locale: raw, slug } = await params;
  const locale: Locale = isValidLocale(raw) ? raw : "cs";
  const place = await fetchPlace(slug);
  if (!place) notFound();

  const name = pickLocalized(locale, place.nameCs, place.nameEn);
  const summary = pickLocalized(locale, place.summaryCs, place.summaryEn);
  const history = pickLocalized(locale, place.historyCs, place.historyEn);
  const products = locale === "cs" ? place.productsCs : place.productsEn;
  const jsonLd = buildPlaceJsonLd(place, locale);
  const isVanished = place.category === "vanished-villages";

  return (
    <AppContainer size="xl" py="xl">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <AppStack gap="xl">
        {/* Breadcrumb + Editorial Header */}
        <div>
          <AppGroup gap={8} mb="sm">
            <Link
              href={`/${locale}`}
              style={{ fontSize: 13, color: "#1e5233", fontWeight: 600, textDecoration: "none" }}
            >
              ← {locale === "cs" ? "Zpět na Sémantický atlas" : "Back to Semantic Atlas"}
            </Link>
          </AppGroup>

          <AppGroup gap="xs" mb="xs" wrap="wrap">
            <AppBadge color={isVanished ? "red" : place.kind === "attraction" ? "spruce" : "amber"}>
              {place.category}
            </AppBadge>
            {place.municipality && (
              <AppBadge variant="light" color="gray">
                {place.municipality}
              </AppBadge>
            )}
            {place.elevationM && (
              <AppBadge variant="light" color="teal">
                {place.elevationM} m n. m.
              </AppBadge>
            )}
            {place.yearFounded && (
              <AppBadge variant="outline" color="spruce">
                {locale === "cs" ? `Vznik: ${place.yearFounded}` : `Founded: ${place.yearFounded}`}
              </AppBadge>
            )}
            {place.yearDissolved && (
              <AppBadge variant="filled" color="red">
                {locale === "cs"
                  ? `Zánik: ${place.yearDissolved}`
                  : `Dissolved: ${place.yearDissolved}`}
              </AppBadge>
            )}
            {place.wikidataQid && (
              <AppBadge variant="dot" color="teal">
                Wikidata {place.wikidataQid}
              </AppBadge>
            )}
            {place.npuId && (
              <AppBadge variant="dot" color="orange">
                NPÚ {place.npuId}
              </AppBadge>
            )}
          </AppGroup>

          <AppTitle order={1} fz={{ base: 30, sm: 42 }} lh={1.15}>
            {name}
          </AppTitle>

          {place.nameDe && place.nameDe !== name && (
            <AppText size="md" c="dimmed" fs="italic" mt={4}>
              {locale === "cs" ? "Historický německý název:" : "Historical German name:"}{" "}
              <strong>{place.nameDe}</strong>
            </AppText>
          )}

          <AppText size="lg" c="dimmed" mt="xs" maw={820}>
            {summary}
          </AppText>
        </div>

        {/* HERO FEATURE: Embedded 8-Era Interactive Time Machine */}
        <section>
          <AppGroup justify="space-between" align="flex-end" mb="sm" wrap="wrap">
            <div>
              <AppTitle order={2} fz={24}>
                {locale === "cs"
                  ? "Stroj času: Historické mapy (1836–2026)"
                  : "Time Machine: Historical Maps (1836–2026)"}
              </AppTitle>
              <AppText size="sm" c="dimmed">
                {locale === "cs"
                  ? "Táhni posuvníkem uprostřed a porovnej II. a III. vojenské mapování, letecké snímky z 50. let, Lidar reliéf a dnešní Šumavu."
                  : "Drag the slider to compare 19th-century imperial surveys, 1950s aerials, Lidar terrain relief, and today's Šumava."}
              </AppText>
            </div>
            <AppGroup gap="xs">
              <AppAnchor href={place.mapyCzUrl} target="_blank" rel="noopener noreferrer">
                <AppButton size="xs" variant="light" color="spruce">
                  {locale === "cs" ? "Otevřít v Mapy.cz" : "Open in Mapy.cz"} ↗
                </AppButton>
              </AppAnchor>
              {place.websiteUrl && (
                <AppAnchor href={place.websiteUrl} target="_blank" rel="noopener noreferrer">
                  <AppButton size="xs" color="amber">
                    {locale === "cs" ? "Web výrobce" : "Visit website"} ↗
                  </AppButton>
                </AppAnchor>
              )}
            </AppGroup>
          </AppGroup>

          <TimeMachineMap
            latitude={place.latitude}
            longitude={place.longitude}
            placeName={name}
            locale={locale}
            defaultLeftEra={isVanished ? "ortofoto-1950" : "military-2"}
            defaultRightEra="ortofoto-now"
            zoom={14.5}
            height={480}
          />
        </section>

        {/* Story + Photo + Weather + Semantic Sources */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))",
            gap: 24,
            alignItems: "start",
          }}
        >
          <div>
            <AppStack gap="lg">
              {place.media.imageUrl && (
                <div>
                  <AppImage src={place.media.imageUrl} alt={name} h={380} radius="lg" fit="cover" />
                  <AppText size="xs" c="dimmed" mt={6}>
                    {locale === "cs" ? "Foto:" : "Photo:"} {place.media.author} —{" "}
                    <AppAnchor
                      href={place.media.sourceUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      size="xs"
                    >
                      {place.media.license} (Wikimedia Commons ↗)
                    </AppAnchor>
                  </AppText>
                </div>
              )}

              {history && (
                <AppCard p="lg">
                  <AppTitle order={2} fz={22} mb="sm">
                    {locale === "cs" ? "Historie & kontext" : "History & Context"}
                  </AppTitle>
                  <AppText size="md" lh={1.75}>
                    {history}
                  </AppText>
                </AppCard>
              )}

              {/* Semantic Web Knowledge Graph Neighbors */}
              {place.semanticRelations.length > 0 && (
                <AppCard p="lg">
                  <AppTitle order={2} fz={22} mb={4}>
                    {locale === "cs"
                      ? "Sémantický graf souvislostí (Wikidata)"
                      : "Semantic Knowledge Graph Connections"}
                  </AppTitle>
                  <AppText size="sm" c="dimmed" mb="md">
                    {locale === "cs"
                      ? "Propojené entity ze stejné obce a blízkého okolí v RDF grafu:"
                      : "Connected entities in the same municipality and surrounding RDF graph:"}
                  </AppText>

                  <AppSimpleGrid cols={{ base: 1, sm: 2 }} spacing="sm">
                    {place.semanticRelations.map((rel) => {
                      const relSlug = locale === "cs" ? rel.slugCs : rel.slugEn;
                      const relName = locale === "cs" ? rel.nameCs : rel.nameEn;
                      return (
                        <Link
                          key={`${rel.relationType}-${rel.slugCs}`}
                          href={`/${locale}/places/${relSlug}`}
                          style={{ textDecoration: "none", color: "inherit" }}
                        >
                          <AppCard
                            p="sm"
                            withBorder
                            style={{
                              background: "#f9fbfa",
                              height: "100%",
                            }}
                          >
                            <AppGroup justify="space-between" mb={4}>
                              <AppBadge
                                size="xs"
                                variant="light"
                                color={rel.category === "vanished-villages" ? "red" : "spruce"}
                              >
                                {relationLabel(rel.relationType, locale)}
                              </AppBadge>
                              {rel.distanceKm != null && (
                                <AppText size="xs" c="dimmed">
                                  {rel.distanceKm.toFixed(1)} km
                                </AppText>
                              )}
                            </AppGroup>
                            <AppText fw={600} size="sm">
                              {relName}
                            </AppText>
                            {rel.nameDe && rel.nameDe !== relName && (
                              <AppText size="xs" c="dimmed" fs="italic">
                                {rel.nameDe}
                              </AppText>
                            )}
                          </AppCard>
                        </Link>
                      );
                    })}
                  </AppSimpleGrid>
                </AppCard>
              )}
            </AppStack>
          </div>

          {/* Right Sidebar: Live Weather + Linked Open Data Passport + Producer Info */}
          <div>
            <AppStack gap="md">
              {/* Live Mountain Weather */}
              <AppCard p="lg" style={{ background: "#f4f9f5" }}>
                <AppTitle order={3} fz={17} mb="xs">
                  {locale === "cs" ? "Aktuální počasí" : "Live weather"}
                </AppTitle>
                {place.weather ? (
                  <>
                    <AppGroup gap="lg" mb="xs">
                      <div>
                        <AppText size="xs" c="dimmed">
                          {locale === "cs" ? "Teplota" : "Temperature"}
                        </AppText>
                        <AppText fz={28} fw={800} c="spruce">
                          {Math.round(place.weather.temperatureC)} °C
                        </AppText>
                      </div>
                      <div>
                        <AppText size="xs" c="dimmed">
                          {locale === "cs" ? "Vítr" : "Wind"}
                        </AppText>
                        <AppText fz={20} fw={700}>
                          {place.weather.windSpeedKmh} km/h
                        </AppText>
                      </div>
                    </AppGroup>
                    <AppAnchor
                      href={place.weather.attributionUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      size="xs"
                    >
                      {place.weather.attribution}
                    </AppAnchor>
                  </>
                ) : (
                  <AppText size="sm" c="dimmed">
                    —
                  </AppText>
                )}
              </AppCard>

              {/* Producer Metadata (if Farm/Craft) */}
              {(place.openingHours || place.phone || products.length > 0) && (
                <AppCard p="lg">
                  <AppTitle order={3} fz={17} mb="xs">
                    {locale === "cs" ? "Informace o výrobci" : "Producer details"}
                  </AppTitle>
                  <AppStack gap="xs">
                    {products.length > 0 && (
                      <AppGroup gap={6}>
                        {products.map((prod) => (
                          <AppBadge key={prod} color="amber" variant="light">
                            {prod}
                          </AppBadge>
                        ))}
                      </AppGroup>
                    )}
                    {place.openingHours && (
                      <AppText size="sm">
                        <strong>{locale === "cs" ? "Otevírací doba:" : "Hours:"}</strong>{" "}
                        {place.openingHours}
                      </AppText>
                    )}
                    {place.phone && (
                      <AppText size="sm">
                        <strong>{locale === "cs" ? "Telefon:" : "Phone:"}</strong> {place.phone}
                      </AppText>
                    )}
                  </AppStack>
                </AppCard>
              )}

              {/* Linked Open Data / Semantic Web Sources Card */}
              <AppCard p="lg">
                <AppTitle order={3} fz={17} mb="xs">
                  {locale === "cs" ? "Sémantický web & zdroje" : "Semantic Web & Sources"}
                </AppTitle>
                <AppStack gap="xs">
                  <AppText size="xs" c="dimmed">
                    GPS: {place.latitude.toFixed(5)}° N, {place.longitude.toFixed(5)}° E
                  </AppText>
                  <AppDivider />
                  {place.wikidataUrl && (
                    <AppAnchor
                      href={place.wikidataUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      size="sm"
                    >
                      Wikidata RDF ({place.wikidataQid}) ↗
                    </AppAnchor>
                  )}
                  {place.npuUrl && (
                    <AppAnchor
                      href={place.npuUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      size="sm"
                    >
                      NPÚ Památkový katalog ({place.npuId}) ↗
                    </AppAnchor>
                  )}
                  {place.wikipediaCsUrl && (
                    <AppAnchor
                      href={place.wikipediaCsUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      size="sm"
                    >
                      Wikipedie (CS) ↗
                    </AppAnchor>
                  )}
                  {place.wikipediaEnUrl && (
                    <AppAnchor
                      href={place.wikipediaEnUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      size="sm"
                    >
                      Wikipedia (EN) ↗
                    </AppAnchor>
                  )}
                  {place.osmId && (
                    <AppAnchor
                      href={`https://www.openstreetmap.org/${place.osmId}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      size="sm"
                    >
                      OpenStreetMap ({place.osmId}) ↗
                    </AppAnchor>
                  )}
                </AppStack>
              </AppCard>
            </AppStack>
          </div>
        </div>

        {/* SECTION #3: Nearby Local Šumava Producers (from 460+ OSM points) */}
        {place.nearbyProducers.length > 0 && (
          <section>
            <AppDivider mb="lg" />
            <AppTitle order={2} fz={24} mb={4}>
              {locale === "cs"
                ? "Co dnes koupit v okolí (lokální farmy, pekárny & řemesla)"
                : "Buy local nearby (farms, bakeries & crafts)"}
            </AppTitle>
            <AppText size="sm" c="dimmed" mb="md">
              {locale === "cs"
                ? "Automaticky napárovaní nejbližší šumavští výrobci a lokální podniky z OpenStreetMap v okruhu 15 km:"
                : "Automatically matched Šumava producers and local businesses from OpenStreetMap within 15 km:"}
            </AppText>

            <AppSimpleGrid cols={{ base: 1, sm: 2, lg: 3 }} spacing="md">
              {place.nearbyProducers.map((prod) => {
                const prodSlug = locale === "cs" ? prod.slugCs : prod.slugEn;
                const prodName = locale === "cs" ? prod.nameCs : prod.nameEn;
                return (
                  <AppCard key={prod.id} p="md" withBorder>
                    <AppStack gap="xs" justify="space-between" h="100%">
                      <div>
                        <AppGroup justify="space-between" mb={6}>
                          <AppBadge color="amber" variant="light" size="sm">
                            {prod.category}
                          </AppBadge>
                          {prod.distanceKm != null && (
                            <AppBadge color="spruce" variant="outline" size="sm">
                              {prod.distanceKm.toFixed(1)} km
                            </AppBadge>
                          )}
                        </AppGroup>

                        <Link
                          href={`/${locale}/places/${prodSlug}`}
                          style={{ textDecoration: "none", color: "inherit" }}
                        >
                          <AppText fw={700} size="md">
                            {prodName}
                          </AppText>
                        </Link>

                        <AppText size="xs" c="dimmed" mt={4} lineClamp={2}>
                          {pickLocalized(locale, prod.summaryCs, prod.summaryEn)}
                        </AppText>

                        {prod.openingHours && (
                          <AppText size="xs" c="dimmed" mt={6}>
                            {prod.openingHours}
                          </AppText>
                        )}
                      </div>

                      <AppGroup gap="xs" mt="xs">
                        {prod.websiteUrl && (
                          <AppAnchor
                            href={prod.websiteUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            size="xs"
                          >
                            {locale === "cs" ? "Web výrobce ↗" : "Website ↗"}
                          </AppAnchor>
                        )}
                        <AppAnchor
                          href={prod.mapyCzUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          size="xs"
                        >
                          Mapy.cz ↗
                        </AppAnchor>
                      </AppGroup>
                    </AppStack>
                  </AppCard>
                );
              })}
            </AppSimpleGrid>
          </section>
        )}
      </AppStack>
    </AppContainer>
  );
}
