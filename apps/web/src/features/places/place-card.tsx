import type { PlaceSummaryDto } from "@poklady/api-client";
import { AppBadge, AppCard, AppGroup, AppStack, AppText, AppTitle, UiIcon } from "@poklady/ui";
import Link from "next/link";
import { SmartImage } from "@/components/smart-image";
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
  const categoryLabel = locale === "cs" ? catMeta.singularCs : catMeta.singularEn;

  return (
    <Link href={`/${locale}/places/${slug}`} style={{ textDecoration: "none", color: "inherit" }}>
      <AppCard padding="md" h="100%" withBorder className="poklady-hover-card">
        <AppStack gap="xs" h="100%" justify="space-between">
          <div>
            {place.media.imageUrl ? (
              <SmartImage
                src={place.media.imageUrl}
                alt={name}
                height={168}
                borderRadius={10}
                containerStyle={{ marginBottom: 8 }}
              />
            ) : (
              <div
                aria-hidden="true"
                style={{
                  width: "100%",
                  height: 148,
                  borderRadius: 10,
                  marginBottom: 8,
                  background: "linear-gradient(135deg, #eef5f0 0%, #e1ece5 60%, #edf2ea 100%)",
                  border: "1px solid #d6e4db",
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: 8,
                  color: "#2b6143",
                }}
              >
                <div
                  style={{
                    width: 48,
                    height: 48,
                    borderRadius: 14,
                    background: "rgba(255,255,255,0.85)",
                    border: "1px solid #cfe0d5",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <UiIcon name={catMeta.icon} size={24} />
                </div>
                <span
                  style={{ fontSize: 11, fontWeight: 700, letterSpacing: "0.04em", opacity: 0.8 }}
                >
                  {categoryLabel}
                </span>
              </div>
            )}
            {place.media.imageUrl && place.media.author ? (
              <AppText size="xs" c="dimmed" mb={6} lineClamp={1}>
                {place.media.author}
                {place.media.license ? ` (${place.media.license})` : ""}
              </AppText>
            ) : null}

            <AppGroup justify="space-between" mb={6}>
              <AppBadge color={catMeta.color} variant="light" size="sm">
                <AppGroup gap={4} wrap="nowrap">
                  <UiIcon name={catMeta.icon} size={12} />
                  <span>{categoryLabel}</span>
                </AppGroup>
              </AppBadge>
              {place.elevationM ? (
                <AppGroup gap={3} wrap="nowrap">
                  <UiIcon name="mountain" size={12} style={{ color: "#55685d" }} />
                  <AppText size="xs" c="dimmed">
                    {place.elevationM} {locale === "cs" ? "m n. m." : "m"}
                  </AppText>
                </AppGroup>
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
            <AppGroup gap={4} wrap="nowrap">
              <UiIcon name="pin" size={12} style={{ color: "#55685d" }} />
              <AppText size="xs" c="dimmed">
                {place.municipality ?? place.regionArea}
              </AppText>
            </AppGroup>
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
