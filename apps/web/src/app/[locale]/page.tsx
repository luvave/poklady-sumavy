import type { CategoryDto, PlaceSummaryDto } from "@poklady/api-client";
import {
  AppBadge,
  AppButton,
  AppCard,
  AppContainer,
  AppGroup,
  AppSimpleGrid,
  AppStack,
  AppText,
  AppTitle,
} from "@poklady/ui";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PlaceCard } from "@/features/places/place-card";
import { getServerApiClient } from "@/lib/api";
import { getMessages, isValidLocale, pickLocalized } from "@/lib/i18n";
import { buildLocalizedMetadata } from "@/lib/seo";

export const revalidate = 300;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  if (!isValidLocale(locale)) return {};
  const t = getMessages(locale);
  return buildLocalizedMetadata({
    locale,
    title: t.brand,
    description: t.tagline,
    csPath: "/cs",
    enPath: "/en",
  });
}

export default async function HomePage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isValidLocale(locale)) notFound();

  const t = getMessages(locale);
  const api = getServerApiClient();

  let places: PlaceSummaryDto[] = [];
  let categories: CategoryDto[] = [];

  try {
    const [placesRes, categoriesRes] = await Promise.all([api.listPlaces(), api.listCategories()]);
    places = placesRes.items;
    categories = categoriesRes;
  } catch {
    // Graceful empty state if API is unavailable during build
  }

  const attractions = places.filter((p) => p.kind === "attraction").slice(0, 6);
  const farms = places.filter((p) => p.kind === "farm" || p.kind === "craft").slice(0, 6);

  return (
    <AppContainer size="lg" py="xl">
      <AppStack gap={48}>
        <AppCard
          padding="xl"
          style={{
            background: "linear-gradient(135deg, #163c25 0%, #266740 100%)",
            color: "#ffffff",
            border: "none",
          }}
        >
          <AppStack gap="md" maw={700}>
            <AppBadge color="amber" variant="filled" w="fit-content">
              {t.hero.badge}
            </AppBadge>
            <AppTitle order={1} c="white">
              {t.hero.title}
            </AppTitle>
            <AppText size="lg" c="gray.2">
              {t.hero.subtitle}
            </AppText>
            <AppGroup mt="xs">
              <Link href={`/${locale}/explore`} style={{ textDecoration: "none" }}>
                <AppButton size="md" color="amber">
                  {t.hero.ctaExplore}
                </AppButton>
              </Link>
              <Link href={`/${locale}/play`} style={{ textDecoration: "none" }}>
                <AppButton size="md" variant="white" color="spruce">
                  {t.hero.ctaPlay}
                </AppButton>
              </Link>
            </AppGroup>
          </AppStack>
        </AppCard>

        {categories.length > 0 ? (
          <section>
            <AppTitle order={2} mb="md">
              {t.home.categoriesTitle}
            </AppTitle>
            <AppSimpleGrid cols={{ base: 1, sm: 2, md: 3 }} spacing="md">
              {categories.map((cat) => (
                <Link
                  key={cat.key}
                  href={`/${locale}/categories/${pickLocalized(locale, cat.slugCs, cat.slugEn)}`}
                  style={{ textDecoration: "none", color: "inherit" }}
                >
                  <AppCard padding="md" h="100%">
                    <AppGroup justify="space-between" mb={4}>
                      <AppTitle order={4}>{pickLocalized(locale, cat.nameCs, cat.nameEn)}</AppTitle>
                      <AppBadge color="spruce" variant="light">
                        {cat.placeCount} {t.home.placesCount}
                      </AppBadge>
                    </AppGroup>
                    <AppText size="sm" c="dimmed">
                      {pickLocalized(locale, cat.descriptionCs, cat.descriptionEn)}
                    </AppText>
                  </AppCard>
                </Link>
              ))}
            </AppSimpleGrid>
          </section>
        ) : null}

        {attractions.length > 0 ? (
          <section>
            <AppGroup justify="space-between" mb="md">
              <AppTitle order={2}>{t.home.featuredAttractions}</AppTitle>
              <Link href={`/${locale}/explore`} style={{ textDecoration: "none" }}>
                <AppButton variant="subtle">{t.home.viewAll} →</AppButton>
              </Link>
            </AppGroup>
            <AppSimpleGrid cols={{ base: 1, sm: 2, lg: 3 }} spacing="md">
              {attractions.map((place) => (
                <PlaceCard key={place.id} place={place} locale={locale} />
              ))}
            </AppSimpleGrid>
          </section>
        ) : null}

        {farms.length > 0 ? (
          <section>
            <AppGroup justify="space-between" mb="md">
              <AppTitle order={2}>{t.home.featuredFarms}</AppTitle>
              <Link href={`/${locale}/explore`} style={{ textDecoration: "none" }}>
                <AppButton variant="subtle">{t.home.viewAll} →</AppButton>
              </Link>
            </AppGroup>
            <AppSimpleGrid cols={{ base: 1, sm: 2, lg: 3 }} spacing="md">
              {farms.map((place) => (
                <PlaceCard key={place.id} place={place} locale={locale} />
              ))}
            </AppSimpleGrid>
          </section>
        ) : null}
      </AppStack>
    </AppContainer>
  );
}
