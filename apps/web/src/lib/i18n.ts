import cs from "@/messages/cs.json";
import de from "@/messages/de.json";
import en from "@/messages/en.json";

export type Locale = "cs" | "en" | "de";
export type Messages = typeof cs;

export const SUPPORTED_LOCALES: readonly Locale[] = ["cs", "en", "de"] as const;

export const LOCALE_OPTIONS: readonly { code: Locale; shortLabel: string; nativeLabel: string }[] =
  [
    { code: "cs", shortLabel: "CS", nativeLabel: "Čeština" },
    { code: "en", shortLabel: "EN", nativeLabel: "English" },
    { code: "de", shortLabel: "DE", nativeLabel: "Deutsch" },
  ] as const;

export function isValidLocale(value: string): value is Locale {
  return value === "cs" || value === "en" || value === "de";
}

export function getMessages(locale: Locale): Messages {
  if (locale === "de") return de;
  if (locale === "en") return en;
  return cs;
}

export function pickLocalized(
  locale: Locale,
  csValue: string,
  enValue: string,
  deValue?: string | null,
): string {
  if (locale === "de") {
    return deValue && deValue.trim().length > 0 ? deValue : enValue || csValue;
  }
  return locale === "en" ? enValue : csValue;
}

export function tLocale(locale: Locale, copy: { cs: string; en: string; de: string }): string {
  if (locale === "de") return copy.de;
  if (locale === "en") return copy.en;
  return copy.cs;
}
