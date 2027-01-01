import type { PlaceDetailDto } from "@poklady/api-client";
import {
  AppAnchor,
  AppBadge,
  AppButton,
  AppCard,
  AppContainer,
  AppDivider,
  AppGroup,
  AppSimpleGrid,
  AppStack,
  AppText,
  AppTitle,
} from "@poklady/ui";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PlaceActions } from "@/features/places/place-actions";
import { PlaceCard } from "@/features/places/place-card";
import { getServerApiClient } from "@/lib/api";
import { getMessages, isValidLocale, pickLocalized } from "@/lib/i18n";
import { buildLocalizedMetadata, buildPlaceJsonLd } from "@/lib/seo";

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
  const { locale, slug } = await params;
  if (!isValidLocale(locale)) return {};
  const place = await fetchPlace(slug);
  if (!place) return {};

  return buildLocalizedMetadata({
    locale,
    title: pickLocalized(locale, place.nameCs, place.nameEn),
    description: pickLocalized(locale, place.summaryCs, place.summaryEn),
    csPath: `/cs/places/${place.slugCs}`,
    enPath: `/en/places/${place.slugEn}`,
    imageUrl: place.media.imageUrl,
  });
}

export default async function PlaceDetailPage({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}) {
  const { locale, slug } = await params;
  if (!isValidLocale(locale)) notFound();

  const place = await fetchPlace(slug);
  if (!place) notFound();

  const t = getMessages(locale);
  const name = pickLocalized(locale, place.nameCs, place.nameEn);
  const summary = pickLocalized(locale, place.summaryCs, place.summaryEn);
  const history = pickLocalized(locale, place.historyCs, place.historyEn);
  const products = locale === "en" ? place.productsEn : place.productsCs;
  const jsonLd = buildPlaceJsonLd(place, locale);

  return (
    <AppContainer size="lg" py="xl">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <AppStack gap="xl">
        <AppStack gap="sm">
          <AppGroup gap="xs">
            <AppBadge color={place.kind === "attraction" ? "spruce" : "amber"} variant="light">
              {place.kind}
            </AppBadge>
            <AppBadge color="gray" variant="outline">
              {place.regionArea}
            </AppBadge>
            {place.elevationM ? (
              <AppBadge color="gray" variant="light">
                {place.elevationM} m
              </AppBadge>
            ) : null}
          </AppGroup>

          <AppTitle order={1}>{name}</AppTitle>
          <AppText size="lg" c="dimmed">
            {summary}
          </AppText>

          <AppGroup mt="xs" wrap="wrap">
            <PlaceActions placeId={place.id} locale={locale} />
            <AppButton
              component="a"
              href={place.mapyCzUrl}
              target="_blank"
              rel="noopener noreferrer"
              variant="outline"
              size="sm"
            >
              {t.detail.openMapyCz}
            </AppButton>
            {place.websiteUrl ? (
              <AppButton
                component="a"
                href={place.websiteUrl}
                target="_blank"
                rel="noopener noreferrer"
                variant="subtle"
                size="sm"
              >
                {t.detail.visitWebsite}
              </AppButton>
            ) : null}
            {place.wikidataUrl ? (
              <AppButton
                component="a"
                href={place.wikidataUrl}
                target="_blank"
                rel="noopener noreferrer"
                variant="subtle"
                size="sm"
              >
                {t.detail.wikidataLink}
              </AppButton>
            ) : null}
          </AppGroup>
        </AppStack>

        <figure style={{ margin: 0 }}>
          <img
            src={place.media.imageUrl}
            alt={name}
            style={{ width: "100%", maxHeight: 460, objectFit: "cover", borderRadius: 12 }}
          />
          <figcaption style={{ fontSize: 12, color: "#64748b", marginTop: 6 }}>
            {t.detail.photoAttribution}: {place.media.author} —{" "}
            <AppAnchor
              href={place.media.sourceUrl}
              target="_blank"
              rel="noopener noreferrer"
              size="xs"
            >
              {place.media.license}
            </AppAnchor>
          </figcaption>
        </figure>

        <AppSimpleGrid cols={{ base: 1, md: 3 }} spacing="md">
          <AppCard padding="lg" style={{ gridColumn: "span 2" }}>
            <AppStack gap="sm">
              <AppTitle order={3}>{t.detail.historyTitle}</AppTitle>
              <AppText>{history}</AppText>

              {products.length > 0 ? (
                <>
                  <AppDivider my="xs" />
                  <AppTitle order={4}>{t.detail.productsTitle}</AppTitle>
                  <AppGroup gap="xs">
                    {products.map((item) => (
                      <AppBadge key={item} color="amber" variant="light" size="md">
                        {item}
                      </AppBadge>
                    ))}
                  </AppGroup>
                </>
              ) : null}

              {place.openingHours ? (
                <AppText size="sm" c="dimmed">
                  {t.detail.openingHours}: {place.openingHours}
                </AppText>
              ) : null}
            </AppStack>
          </AppCard>

          <AppCard padding="lg">
            <AppStack gap="xs">
              <AppTitle order={4}>{t.detail.weatherTitle}</AppTitle>
              {place.weather ? (
                <>
                  <AppTitle order={2} c="spruce">
                    {place.weather.temperatureC} °C
                  </AppTitle>
                  <AppText size="sm">
                    {t.detail.wind}: {place.weather.windSpeedKmh} km/h
                  </AppText>
                  <AppText size="xs" c="dimmed" mt="sm">
                    {place.weather.attribution}
                  </AppText>
                </>
              ) : (
                <AppText size="sm" c="dimmed">
                  —
                </AppText>
              )}
            </AppStack>
          </AppCard>
        </AppSimpleGrid>

        <section>
          <AppTitle order={2} mb="md">
            {t.detail.nearbyFarmsTitle}
          </AppTitle>
          {place.nearbyProducers.length === 0 ? (
            <AppText c="dimmed">{t.detail.noNearbyFarms}</AppText>
          ) : (
            <AppSimpleGrid cols={{ base: 1, sm: 2, lg: 3 }} spacing="md">
              {place.nearbyProducers.map((producer) => (
                <PlaceCard key={producer.id} place={producer} locale={locale} />
              ))}
            </AppSimpleGrid>
          )}
        </section>
      </AppStack>
    </AppContainer>
  );
}
