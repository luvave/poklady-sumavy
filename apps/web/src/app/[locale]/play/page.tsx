import type { DailyGameResponse } from "@poklady/api-client";
import { AppContainer, AppStack, AppText, AppTitle, EmptyState } from "@poklady/ui";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { DailyGameClient } from "@/features/game/daily-game-client";
import { getServerApiClient } from "@/lib/api";
import { getMessages, isValidLocale } from "@/lib/i18n";
import { buildLocalizedMetadata } from "@/lib/seo";

export const dynamic = "force-dynamic";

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
    title: t.game.title,
    description: t.game.subtitle,
    csPath: "/cs/play",
    enPath: "/en/play",
  });
}

export default async function PlayPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isValidLocale(locale)) notFound();
  const t = getMessages(locale);

  let game: DailyGameResponse | null = null;
  try {
    game = await getServerApiClient().getDailyGame();
  } catch {
    game = null;
  }

  return (
    <AppContainer size="md" py="xl">
      <AppStack gap="md">
        <div>
          <AppTitle order={1}>{t.game.title}</AppTitle>
          <AppText c="dimmed" mt={4}>
            {t.game.subtitle}
          </AppText>
        </div>

        {game ? (
          <DailyGameClient locale={locale} game={game} />
        ) : (
          <EmptyState
            title={t.game.title}
            description={
              locale === "cs"
                ? "Denní výzva je momentálně nedostupná."
                : "Daily challenge API is currently unavailable."
            }
          />
        )}
      </AppStack>
    </AppContainer>
  );
}
