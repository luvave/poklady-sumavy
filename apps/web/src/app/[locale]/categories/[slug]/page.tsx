import type { CategoryDto, PlaceSummaryDto } from "@poklady/api-client";
import { AppContainer, AppSimpleGrid, AppStack, AppText, AppTitle } from "@poklady/ui";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PlaceCard } from "@/features/places/place-card";
import { getServerApiClient } from "@/lib/api";
import { isValidLocale, pickLocalized } from "@/lib/i18n";
import { buildLocalizedMetadata } from "@/lib/seo";

export const revalidate = 300;

async function findCategory(slug: string): Promise<CategoryDto | null> {
  try {
    const categories = await getServerApiClient().listCategories();
    return categories.find((c) => c.slugCs === slug || c.slugEn === slug || c.key === slug) ?? null;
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
  const category = await findCategory(slug);
  if (!category) return {};

  return buildLocalizedMetadata({
    locale,
    title: pickLocalized(locale, category.nameCs, category.nameEn),
    description: pickLocalized(locale, category.descriptionCs, category.descriptionEn),
    csPath: `/cs/categories/${category.slugCs}`,
    enPath: `/en/categories/${category.slugEn}`,
  });
}

export default async function CategoryPage({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}) {
  const { locale, slug } = await params;
  if (!isValidLocale(locale)) notFound();

  const category = await findCategory(slug);
  if (!category) notFound();

  let places: PlaceSummaryDto[] = [];
  try {
    const res = await getServerApiClient().listPlaces({ category: category.key });
    places = res.items;
  } catch {
    // Graceful fallback
  }

  return (
    <AppContainer size="lg" py="xl">
      <AppStack gap="lg">
        <div>
          <AppTitle order={1}>{pickLocalized(locale, category.nameCs, category.nameEn)}</AppTitle>
          <AppText c="dimmed" mt={4}>
            {pickLocalized(locale, category.descriptionCs, category.descriptionEn)}
          </AppText>
        </div>

        <AppSimpleGrid cols={{ base: 1, sm: 2, lg: 3 }} spacing="md">
          {places.map((place) => (
            <PlaceCard key={place.id} place={place} locale={locale} />
          ))}
        </AppSimpleGrid>
      </AppStack>
    </AppContainer>
  );
}
