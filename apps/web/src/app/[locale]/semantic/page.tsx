import {
  AppBadge,
  AppContainer,
  AppGroup,
  AppLoader,
  AppStack,
  AppText,
  AppTitle,
} from "@poklady/ui";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { SemanticHubClient } from "@/features/semantic/semantic-hub-client";
import { isValidLocale, tLocale } from "@/lib/i18n";
import { buildLocalizedMetadata } from "@/lib/seo";

export const revalidate = 600;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  if (!isValidLocale(locale)) return {};

  return buildLocalizedMetadata({
    locale,
    title: tLocale(locale, {
      cs: "Souvislosti Šumavy — Osobnosti, filmy, události & místa",
      en: "Šumava Connections — People, Films, Events & Places",
      de: "Böhmerwald-Verbindungen — Personen, Filme, Ereignisse & Orte",
    }),
    description: tLocale(locale, {
      cs: "Interaktivní graf souvislostí mezi šumavskými místy, historickými osobnostmi, filmy, knihami, šlechtickými rody a událostmi.",
      en: "Interactive visual graph connecting Šumava places with historical figures, films, books, noble dynasties, and major events.",
      de: "Interaktiver Graph der Verbindungen zwischen Orten, Persönlichkeiten, Filmen, Büchern und historischen Ereignissen im Böhmerwald.",
    }),
    csPath: "/cs/semantic",
    enPath: "/en/semantic",
    dePath: "/de/semantic",
  });
}

export default async function SemanticPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isValidLocale(locale)) notFound();

  return (
    <AppContainer size="xl" py="xl">
      <AppStack gap="lg">
        <div>
          <AppGroup gap="xs" mb="xs">
            <AppBadge color="spruce" variant="light" size="md">
              {tLocale(locale, {
                cs: "Interaktivní graf souvislostí",
                en: "Interactive Connections Graph",
                de: "Interaktiver Verbindungsgraph",
              })}
            </AppBadge>
          </AppGroup>
          <AppTitle order={1}>
            {tLocale(locale, {
              cs: "Souvislosti Šumavy",
              en: "Šumava Connections",
              de: "Böhmerwald-Verbindungen",
            })}
          </AppTitle>
          <AppText c="dimmed" mt={6} maw={820}>
            {tLocale(locale, {
              cs: "Objevuj, jak se na Šumavě prolínají osobnosti, filmy, knihy, šlechtické rody a klíčové historické události. Klikni na libovolný uzel v grafu a přeskakuj mezi propojenými příběhy.",
              en: "Explore how historical figures, films, books, noble dynasties, and pivotal events connect across Šumava. Click any node in the graph to jump between linked stories.",
              de: "Entdecke, wie Persönlichkeiten, Filme, Bücher, Adelsgeschlechter und historische Ereignisse im Böhmerwald zusammenhängen.",
            })}
          </AppText>
        </div>

        <Suspense
          fallback={
            <AppStack align="center" justify="center" py="xl">
              <AppLoader size="md" color="spruce" />
            </AppStack>
          }
        >
          <SemanticHubClient locale={locale} />
        </Suspense>
      </AppStack>
    </AppContainer>
  );
}
