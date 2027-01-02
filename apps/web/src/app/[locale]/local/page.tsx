import { AppBadge, AppContainer, AppGroup, AppStack, AppText, AppTitle } from "@poklady/ui";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ExploreClient } from "@/features/explore/explore-client";
import { getMessages, isValidLocale, tLocale } from "@/lib/i18n";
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
    csPath: "/cs/local",
    enPath: "/en/local",
    dePath: "/de/local",
  });
}

export default async function LocalProductsPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isValidLocale(locale)) notFound();

  const t = getMessages(locale);

  return (
    <AppContainer size="xl" py="xl">
      <AppStack gap="lg">
        <div>
          <AppGroup gap="xs" mb="xs">
            <AppBadge color="amber" variant="light" size="md">
              {tLocale(locale, {
                cs: "Lokální produkty & řemesla",
                en: "Local Products & Crafts",
                de: "Regionale Produkte & Handwerk",
              })}
            </AppBadge>
          </AppGroup>
          <AppTitle order={1}>{t.explore.title}</AppTitle>
          <AppText c="dimmed" mt={6} maw={780}>
            {t.explore.subtitle}
          </AppText>
        </div>
        <ExploreClient locale={locale} defaultKind="farm" />
      </AppStack>
    </AppContainer>
  );
}
