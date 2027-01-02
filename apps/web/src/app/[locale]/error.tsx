"use client";

import { AppContainer, ErrorState, showErrorToast } from "@poklady/ui";
import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { captureException } from "@/lib/analytics";

export default function LocaleError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const pathname = usePathname() ?? "/cs";
  const locale = pathname.startsWith("/de") ? "de" : pathname.startsWith("/en") ? "en" : "cs";

  const title =
    locale === "de"
      ? "Seite konnte nicht geladen werden"
      : locale === "en"
        ? "Failed to load page"
        : "Nepodařilo se načíst stránku";
  const message =
    locale === "de"
      ? "Beim Laden der Daten vom Server ist ein Fehler aufgetreten. Bitte versuchen Sie es erneut."
      : locale === "en"
        ? "An error occurred while loading data from the server. Please try again."
        : "Došlo k chybě při načítání dat ze serveru. Zkuste to prosím znovu.";
  const retryLabel =
    locale === "de" ? "Erneut versuchen" : locale === "en" ? "Try again" : "Zkusit znovu";

  useEffect(() => {
    showErrorToast(message, title, "route-error");
    captureException(error, { pathname, digest: error.digest ?? null });
  }, [error, message, pathname, title]);

  return (
    <AppContainer size="md" py="xl">
      <ErrorState title={title} message={message} retryLabel={retryLabel} onRetry={reset} />
    </AppContainer>
  );
}
