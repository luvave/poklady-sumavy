import { AppContainer, AppStack, AppText, AppTitle } from "@poklady/ui";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PassportClient } from "@/features/passport/passport-client";
import { getMessages, isValidLocale } from "@/lib/i18n";
import { buildLocalizedMetadata } from "@/lib/seo";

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
    title: t.passport.title,
    description: t.passport.subtitle,
    csPath: "/cs/passport",
    enPath: "/en/passport",
    noIndex: true,
  });
}

export default async function PassportPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isValidLocale(locale)) notFound();
  const t = getMessages(locale);

  return (
    <AppContainer size="lg" py="xl">
      <AppStack gap="lg">
        <div>
          <AppTitle order={1}>{t.passport.title}</AppTitle>
          <AppText c="dimmed" mt={4}>
            {t.passport.subtitle}
          </AppText>
        </div>
        <PassportClient locale={locale} />
      </AppStack>
    </AppContainer>
  );
}
