import cs from "@/messages/cs.json";
import en from "@/messages/en.json";

export type Locale = "cs" | "en";
export type Messages = typeof cs;

export const SUPPORTED_LOCALES: readonly Locale[] = ["cs", "en"] as const;

export function isValidLocale(value: string): value is Locale {
  return value === "cs" || value === "en";
}

export function getMessages(locale: Locale): Messages {
  return locale === "en" ? en : cs;
}

export function pickLocalized(locale: Locale, csValue: string, enValue: string): string {
  return locale === "en" ? enValue : csValue;
}
