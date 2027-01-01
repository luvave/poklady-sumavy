import {
  AppBadge,
  AppCard,
  AppContainer,
  AppGroup,
  AppStack,
  AppText,
  AppTitle,
} from "@poklady/ui";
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
    title: locale === "cs" ? "O mně" : "About",
    description:
      locale === "cs"
        ? "Portfolio Lukáše — senior full-stack vývojáře (.NET & React) a autora projektu Poklady Šumavy."
        : "Portfolio of Lukas — senior full-stack engineer (.NET & React) and creator of Poklady Šumavy.",
    csPath: "/cs/about",
    enPath: "/en/about",
  });
}

export default async function AboutPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isValidLocale(locale)) notFound();

  return (
    <AppContainer size="md" py="xl">
      <AppStack gap="lg">
        <AppTitle order={1}>{locale === "cs" ? "O mně & projektu" : "About & Portfolio"}</AppTitle>
        <AppCard padding="xl">
          <AppStack gap="md">
            <AppText size="lg" fw={600}>
              {locale === "cs"
                ? "Jsem full-stack vývojář zaměřený na .NET a React/TypeScript."
                : "I am a full-stack engineer specializing in .NET and React/TypeScript."}
            </AppText>
            <AppText>
              {locale === "cs"
                ? "Místo statického portfolia jsem postavil skutečnou produkční aplikaci Poklady Šumavy — bilingvního průvodce šumavskou přírodou, zaniklými obcemi a poctivými lokálními farmami."
                : "Instead of a static resume site, I built Poklady Šumavy as a real production application — a bilingual guide to Šumava nature, vanished villages, and authentic local farms."}
            </AppText>
            <AppGroup gap="xs">
              {[
                ".NET 11",
                "Next.js 16",
                "React 19",
                "Mantine 9",
                "TanStack",
                "PostgreSQL + PostGIS",
                "MapLibre GL",
                "Turborepo",
              ].map((tech) => (
                <AppBadge key={tech} color="spruce" variant="light">
                  {tech}
                </AppBadge>
              ))}
            </AppGroup>
          </AppStack>
        </AppCard>
      </AppStack>
    </AppContainer>
  );
}
