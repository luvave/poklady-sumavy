import type { PlaceDetailDto } from "@poklady/api-client";
import type { Metadata } from "next";
import type { Locale } from "./i18n";

export function getSiteUrl(): string {
  return (process.env.NEXT_PUBLIC_APP_URL ?? "https://poklady-sumavy.vercel.app").replace(
    /\/+$/,
    "",
  );
}

export function buildLocalizedMetadata({
  locale,
  title,
  description,
  csPath,
  enPath,
  noIndex = false,
  imageUrl,
}: {
  locale: Locale;
  title: string;
  description: string;
  csPath: string;
  enPath: string;
  noIndex?: boolean;
  imageUrl?: string;
}): Metadata {
  const base = getSiteUrl();
  const canonical = `${base}${locale === "cs" ? csPath : enPath}`;

  return {
    title: `${title} | Poklady Šumavy`,
    description,
    alternates: {
      canonical,
      languages: {
        cs: `${base}${csPath}`,
        en: `${base}${enPath}`,
        "x-default": `${base}${csPath}`,
      },
    },
    robots: noIndex ? { index: false, follow: false } : { index: true, follow: true },
    openGraph: {
      title: `${title} | Poklady Šumavy`,
      description,
      url: canonical,
      siteName: "Poklady Šumavy",
      locale: locale === "cs" ? "cs_CZ" : "en_US",
      type: "website",
      images: imageUrl ? [{ url: imageUrl, alt: title }] : undefined,
    },
  };
}

export function buildPlaceJsonLd(place: PlaceDetailDto, locale: Locale) {
  const isBusiness = place.kind === "farm" || place.kind === "craft";
  const name = locale === "en" ? place.nameEn : place.nameCs;
  const description = locale === "en" ? place.summaryEn : place.summaryCs;
  const base = getSiteUrl();
  const slug = locale === "en" ? place.slugEn : place.slugCs;

  return {
    "@context": "https://schema.org",
    "@type": isBusiness ? "LocalBusiness" : "TouristAttraction",
    name,
    description,
    url: `${base}/${locale}/places/${slug}`,
    image: place.media.imageUrl,
    geo: {
      "@type": "GeoCoordinates",
      latitude: place.latitude,
      longitude: place.longitude,
      ...(place.elevationM ? { elevation: `${place.elevationM} m` } : {}),
    },
    sameAs: [place.wikidataUrl, place.websiteUrl].filter(Boolean),
  };
}
