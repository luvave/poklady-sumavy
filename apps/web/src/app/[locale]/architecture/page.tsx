import type { StatsResponse } from "@poklady/api-client";
import {
  AppBadge,
  AppCard,
  AppContainer,
  AppSimpleGrid,
  AppStack,
  AppText,
  AppTitle,
} from "@poklady/ui";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getServerApiClient } from "@/lib/api";
import { isValidLocale } from "@/lib/i18n";
import { buildLocalizedMetadata } from "@/lib/seo";

export const revalidate = 120;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  if (!isValidLocale(locale)) return {};
  return buildLocalizedMetadata({
    locale,
    title: locale === "cs" ? "Architektura" : "Architecture",
    description:
      locale === "cs"
        ? "Technická architektura Turborepo monorepa: Next.js 16, .NET 11 Vertical Slices, PostGIS a přísné wrapper hranice."
        : "Technical architecture of the Turborepo monorepo: Next.js 16, .NET 11 Vertical Slices, PostGIS, and strict wrapper boundaries.",
    csPath: "/cs/architecture",
    enPath: "/en/architecture",
  });
}

export default async function ArchitecturePage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isValidLocale(locale)) notFound();

  let stats: StatsResponse | null = null;
  try {
    stats = await getServerApiClient().getStats();
  } catch {
    stats = null;
  }

  return (
    <AppContainer size="lg" py="xl">
      <AppStack gap="lg">
        <AppTitle order={1}>
          {locale === "cs" ? "Architektura & živé metriky" : "Architecture & Live Metrics"}
        </AppTitle>

        {stats ? (
          <AppSimpleGrid cols={{ base: 2, md: 4 }} spacing="md">
            <AppCard padding="md">
              <AppText size="xs" c="dimmed">
                Runtime
              </AppText>
              <AppTitle order={3}>{stats.runtime}</AppTitle>
            </AppCard>
            <AppCard padding="md">
              <AppText size="xs" c="dimmed">
                Places
              </AppText>
              <AppTitle order={3}>{stats.totalPlaces}</AppTitle>
            </AppCard>
            <AppCard padding="md">
              <AppText size="xs" c="dimmed">
                Attractions
              </AppText>
              <AppTitle order={3}>{stats.attractionsCount}</AppTitle>
            </AppCard>
            <AppCard padding="md">
              <AppText size="xs" c="dimmed">
                Farms & Crafts
              </AppText>
              <AppTitle order={3}>{stats.farmsAndCraftsCount}</AppTitle>
            </AppCard>
          </AppSimpleGrid>
        ) : null}

        <AppSimpleGrid cols={{ base: 1, md: 2 }} spacing="md">
          <AppCard padding="lg">
            <AppStack gap="xs">
              <AppBadge color="spruce" w="fit-content">
                Low Coupling & Wrappers
              </AppBadge>
              <AppTitle order={3}>Strict Library Boundaries</AppTitle>
              <AppText size="sm" c="dimmed">
                Every third-party library (Mantine 9, TanStack Query & Table v9, MapLibre GL, Clerk)
                is isolated behind internal wrappers enforced via ESLint no-restricted-imports.
              </AppText>
            </AppStack>
          </AppCard>
          <AppCard padding="lg">
            <AppStack gap="xs">
              <AppBadge color="amber" w="fit-content">
                SEO & Performance
              </AppBadge>
              <AppTitle order={3}>SSR/ISR + HybridCache</AppTitle>
              <AppText size="sm" c="dimmed">
                Bilingual SSR pages with JSON-LD (TouristAttraction & LocalBusiness), bidirectional
                hreflang, dynamic sitemap.xml, and .NET 11 HybridCache + rate limiting.
              </AppText>
            </AppStack>
          </AppCard>
        </AppSimpleGrid>
      </AppStack>
    </AppContainer>
  );
}
