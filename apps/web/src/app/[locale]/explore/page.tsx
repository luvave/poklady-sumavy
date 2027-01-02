import { permanentRedirect } from "next/navigation";
import { isValidLocale } from "@/lib/i18n";

export default async function ExploreRedirectPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const safeLocale = isValidLocale(locale) ? locale : "cs";
  permanentRedirect(`/${safeLocale}/local`);
}
