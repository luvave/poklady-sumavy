import type { PlaceSummaryDto } from "@poklady/api-client";
import { AppBadge, AppCard, AppGroup, AppStack, AppText, AppTitle } from "@poklady/ui";
import Link from "next/link";
import { pickLocalized, type Locale } from "@/lib/i18n";

export function PlaceCard({ place, locale }: { place: PlaceSummaryDto; locale: Locale }) {
  const name = pickLocalized(locale, place.nameCs, place.nameEn);
  const summary = pickLocalized(locale, place.summaryCs, place.summaryEn);
  const slug = pickLocalized(locale, place.slugCs, place.slugEn);
  const badgeColor =
    place.kind === "attraction" ? "spruce" : place.kind === "farm" ? "amber" : "violet";

  return (
    <Link href={`/${locale}/places/${slug}`} style={{ textDecoration: "none", color: "inherit" }}>
      <AppCard padding="md" h="100%">
        <AppStack gap="xs" h="100%" justify="space-between">
          <div>
            <div
              style={{
                width: "100%",
                height: 168,
                borderRadius: 8,
                overflow: "hidden",
                marginBottom: 6,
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
            <AppText size="xs" c="dimmed" mb={6} lineClamp={1}>
              {place.media.author} ({place.media.license})
            </AppText>

            <AppGroup justify="space-between" mb={6}>
              <AppBadge color={badgeColor} variant="light" size="sm">
                {place.kind}
              </AppBadge>
              {place.elevationM ? (
                <AppText size="xs" c="dimmed">
                  {place.elevationM} m
                </AppText>
              ) : null}
            </AppGroup>

            <AppTitle order={4} mb={4}>
              {name}
            </AppTitle>
            <AppText size="sm" c="dimmed" lineClamp={2}>
              {summary}
            </AppText>
          </div>

          <AppGroup justify="space-between" mt="xs">
            <AppText size="xs" c="dimmed">
              {place.regionArea}
            </AppText>
            {typeof place.distanceKm === "number" ? (
              <AppBadge size="xs" variant="outline" color="spruce">
                {place.distanceKm} km
              </AppBadge>
            ) : null}
          </AppGroup>
        </AppStack>
      </AppCard>
    </Link>
  );
}
