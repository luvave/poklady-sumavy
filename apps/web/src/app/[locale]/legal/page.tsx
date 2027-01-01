import { AppCard, AppContainer, AppStack, AppText, AppTitle } from "@poklady/ui";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { isValidLocale } from "@/lib/i18n";
import { buildLocalizedMetadata } from "@/lib/seo";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  if (!isValidLocale(locale)) return {};
  return buildLocalizedMetadata({
    locale,
    title: locale === "cs" ? "Licence, soukromí a GDPR" : "Licenses, Privacy & GDPR",
    description: "Data attributions, open-source licenses, privacy policy, and GDPR rights.",
    csPath: "/cs/legal",
    enPath: "/en/legal",
  });
}

export default async function LegalPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isValidLocale(locale)) notFound();

  return (
    <AppContainer size="md" py="xl">
      <AppStack gap="lg">
        <AppTitle order={1}>
          {locale === "cs" ? "Licence, atribuce dat & GDPR" : "Licenses, Data Attribution & GDPR"}
        </AppTitle>

        <AppCard padding="lg">
          <AppStack gap="xs">
            <AppTitle order={3}>Open Data & API Attributions</AppTitle>
            <AppText size="sm">
              • Map tiles & POI: © OpenStreetMap contributors (ODbL) via OpenFreeMap.
            </AppText>
            <AppText size="sm">• Structured historical entities: Wikidata (CC0 1.0).</AppText>
            <AppText size="sm">
              • Photographs: Wikimedia Commons (CC BY-SA / CC0 — author & license displayed under
              every image).
            </AppText>
            <AppText size="sm">• Weather forecasts: Open-Meteo.com (CC BY 4.0).</AppText>
            <AppText size="sm">
              • Outbound directions: free public deep-links to Mapy.cz (no paid map API).
            </AppText>
          </AppStack>
        </AppCard>

        <AppCard padding="lg">
          <AppStack gap="xs">
            <AppTitle order={3}>GDPR & User Privacy</AppTitle>
            <AppText size="sm">
              Authenticated users can review and record their Terms & Privacy consent, export all
              stored personal data as JSON, or erase all application records at any time from the
              Šumava Passport page.
            </AppText>
          </AppStack>
        </AppCard>
      </AppStack>
    </AppContainer>
  );
}
