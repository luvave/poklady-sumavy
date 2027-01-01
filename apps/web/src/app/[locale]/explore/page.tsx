import type { PlaceSummaryDto } from "@poklady/api-client";
import { AppContainer, AppStack, AppText, AppTitle } from "@poklady/ui";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ExploreClient } from "@/features/explore/explore-client";
import { getServerApiClient } from "@/lib/api";
import { getMessages, isValidLocale } from "@/lib/i18n";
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
    title: t.explore.title,
    description: t.explore.subtitle,
    csPath: "/cs/explore",
    enPath: "/en/explore",
  });
}

export default async function ExplorePage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isValidLocale(locale)) notFound();

  const t = getMessages(locale);
  let places: PlaceSummaryDto[] = [];
  try {
    const res = await getServerApiClient().listPlaces({ limit: 500 });
    places = res.items;
  } catch {
    // Graceful empty fallback if API is offline during build
  }

  return (
    <AppContainer size="lg" py="xl">
      <AppStack gap="md">
        <div>
          <AppTitle order={1}>{t.explore.title}</AppTitle>
          <AppText c="dimmed" mt={4}>
            {t.explore.subtitle}
          </AppText>
        </div>
        <ExploreClient locale={locale} initialPlaces={places} />
      </AppStack>
    </AppContainer>
  );
}
