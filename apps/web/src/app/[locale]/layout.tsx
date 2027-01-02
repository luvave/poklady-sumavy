import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { LocaleHtmlLang } from "@/components/locale-html-lang";
import { SiteShell } from "@/features/layout/site-shell";
import { isValidLocale } from "@/lib/i18n";

export default async function LocaleLayout({
  children,
  params,
}: {
  children: ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isValidLocale(locale)) {
    notFound();
  }

  return (
    <SiteShell locale={locale}>
      <LocaleHtmlLang locale={locale} />
      {children}
    </SiteShell>
  );
}
