import type { PlaceSummaryDto } from "@poklady/api-client";
import { AppBadge, AppCard, AppGroup, AppStack, AppText, AppTitle } from "@poklady/ui";
import Link from "next/link";
import { getCategoryMeta, localizeProducerText } from "@/lib/categories";
import { type Locale, pickLocalized } from "@/lib/i18n";

export function PlaceCard({ place, locale }: { place: PlaceSummaryDto; locale: Locale }) {
  const name = pickLocalized(locale, place.nameCs, place.nameEn);
  const summary = localizeProducerText(
    pickLocalized(locale, place.summaryCs, place.summaryEn),
    locale,
  );
  const slug = pickLocalized(locale, place.slugCs, place.slugEn);
  const catMeta = getCategoryMeta(place.category, place.kind);

  return (
    <Link href={`/${locale}/places/${slug}`} style={{ textDecoration: "none", color: "inherit" }}>
      <AppCard padding="md" h="100%" withBorder>
        <AppStack gap="xs" h="100%" justify="space-between">
          <div>
            {place.media.imageUrl ? (
              <div
                style={{
                  width: "100%",
                  height: 168,
                  borderRadius: 8,
                  overflow: "hidden",
                  marginBottom: 8,
                  background: "#e7eee9",
                }}
              >
                <img
                  src={place.media.imageUrl}
                  alt={name}
                  loading="lazy"
                  style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }}
                />
              </div>
            ) : null}
            {place.media.imageUrl && place.media.author ? (
              <AppText size="xs" c="dimmed" mb={6} lineClamp={1}>
                {place.media.author}
                {place.media.license ? ` (${place.media.license})` : ""}
              </AppText>
            ) : null}

            <AppGroup justify="space-between" mb={6}>
              <AppBadge color={catMeta.color} variant="light" size="sm">
                {locale === "cs" ? catMeta.singularCs : catMeta.singularEn}
              </AppBadge>
              {place.elevationM ? (
                <AppText size="xs" c="dimmed">
                  {place.elevationM} {locale === "cs" ? "m n. m." : "m"}
                </AppText>
              ) : place.yearDissolved ? (
                <AppText size="xs" c="red" fw={600}>
                  {locale === "cs"
                    ? `Zánik ${place.yearDissolved}`
                    : `Dissolved ${place.yearDissolved}`}
                </AppText>
              ) : null}
            </AppGroup>

            <AppTitle order={4} mb={4}>
              {name}
            </AppTitle>
            {place.nameDe && place.nameDe !== name ? (
              <AppText size="xs" c="dimmed" fs="italic" mb={4}>
                {place.nameDe}
              </AppText>
            ) : null}
            <AppText size="sm" c="dimmed" lineClamp={2}>
              {summary}
            </AppText>
          </div>

          <AppGroup justify="space-between" mt="xs">
            <AppText size="xs" c="dimmed">
              {place.municipality ?? place.regionArea}
            </AppText>
            {typeof place.distanceKm === "number" ? (
              <AppBadge size="xs" variant="outline" color="spruce">
                {place.distanceKm.toFixed(1)} km
              </AppBadge>
            ) : null}
          </AppGroup>
        </AppStack>
      </AppCard>
    </Link>
  );
}
