import type { CategoryDto } from "@poklady/api-client";
import { AppBadge, AppContainer, AppGroup, AppStack, AppText, AppTitle } from "@poklady/ui";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ExploreClient } from "@/features/explore/explore-client";
import { getServerApiClient } from "@/lib/api";
import { isValidLocale, pickLocalized, tLocale } from "@/lib/i18n";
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
    dePath: `/de/categories/${category.slugEn}`,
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

  return (
    <AppContainer size="xl" py="xl">
      <AppStack gap="lg">
        <div>
          <AppGroup gap="xs" mb="xs">
            <AppBadge color="red" variant="light" size="md">
              {tLocale(locale, {
                cs: "Tematický katalog",
                en: "Thematic Catalog",
                de: "Thematischer Katalog",
              })}
            </AppBadge>
          </AppGroup>
          <AppTitle order={1}>{pickLocalized(locale, category.nameCs, category.nameEn)}</AppTitle>
          <AppText c="dimmed" mt={6} maw={780}>
            {pickLocalized(locale, category.descriptionCs, category.descriptionEn)}
          </AppText>
        </div>

        <ExploreClient locale={locale} defaultKind="all" lockedCategory={category.key} />
      </AppStack>
    </AppContainer>
  );
}
