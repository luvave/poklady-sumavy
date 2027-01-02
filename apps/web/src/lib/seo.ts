import type { PlaceDetailDto } from "@poklady/api-client";
import type { Metadata } from "next";
import { pickLocalized, type Locale } from "./i18n";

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
  dePath,
  noIndex = false,
  imageUrl,
  keywords,
}: {
  locale: Locale;
  title: string;
  description: string;
  csPath: string;
  enPath: string;
  dePath?: string;
  noIndex?: boolean;
  imageUrl?: string;
  keywords?: string[];
}): Metadata {
  const base = getSiteUrl();
  const resolvedDePath = dePath ?? enPath.replace(/^\/en/, "/de");
  const canonicalPath = locale === "cs" ? csPath : locale === "de" ? resolvedDePath : enPath;
  const canonical = `${base}${canonicalPath}`;
  const ogLocale = locale === "cs" ? "cs_CZ" : locale === "de" ? "de_DE" : "en_US";
  const alternateLocale = ["cs_CZ", "en_US", "de_DE"].filter((l) => l !== ogLocale);
  const fullTitle = title.includes("Poklady Šumavy") ? title : `${title} | Poklady Šumavy`;
  const resolvedImage = imageUrl || `${base}/opengraph-image`;

  return {
    metadataBase: new URL(base),
    title: fullTitle,
    description,
    keywords:
      keywords ??
      (locale === "cs"
        ? [
            "Poklady Šumavy",
            "Šumava mapa",
            "zaniklé obce Šumavy",
            "lokální výrobci Šumava",
            "historické mapy Šumavy",
            "výlety na Šumavě",
          ]
        : locale === "de"
          ? [
              "Böhmerwald Karte",
              "Poklady Šumavy",
              "verschwundene Dörfer Böhmerwald",
              "regionale Produkte Böhmerwald",
              "historische Karten Böhmerwald",
            ]
          : [
              "Poklady Šumavy",
              "Šumava map",
              "Bohemian Forest vanished villages",
              "Šumava local producers",
              "historical maps Šumava",
            ]),
    authors: [{ name: "Lukáš", url: "https://github.com/luvave" }],
    creator: "Lukáš",
    publisher: "Poklady Šumavy",
    alternates: {
      canonical,
      languages: {
        cs: `${base}${csPath}`,
        en: `${base}${enPath}`,
        de: `${base}${resolvedDePath}`,
        "x-default": `${base}${csPath}`,
      },
    },
    robots: noIndex
      ? { index: false, follow: false }
      : {
          index: true,
          follow: true,
          googleBot: {
            index: true,
            follow: true,
            "max-image-preview": "large",
            "max-snippet": -1,
            "max-video-preview": -1,
          },
        },
    openGraph: {
      title: fullTitle,
      description,
      url: canonical,
      siteName: "Poklady Šumavy",
      locale: ogLocale,
      alternateLocale,
      type: "website",
      images: [
        {
          url: resolvedImage,
          width: 1200,
          height: 630,
          alt: fullTitle,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: fullTitle,
      description,
      images: [resolvedImage],
    },
  };
}

export function buildWebsiteJsonLd(locale: Locale) {
  const base = getSiteUrl();
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: "Poklady Šumavy",
    url: `${base}/${locale}`,
    inLanguage: locale === "cs" ? "cs-CZ" : locale === "de" ? "de-DE" : "en-US",
    description:
      locale === "cs"
        ? "Interaktivní mapa Šumavy, zaniklé obce, lokální výrobci, historické mapy a souvislosti."
        : locale === "de"
          ? "Interaktive Karte des Böhmerwalds, verschwundene Dörfer, regionale Betriebe und historische Karten."
          : "Interactive Šumava map, vanished villages, local producers, historical maps, and connections.",
    author: {
      "@type": "Person",
      name: "Lukáš",
      url: `${base}/${locale}/about`,
    },
  };
}

export function buildPlaceJsonLd(place: PlaceDetailDto, locale: Locale) {
  const isBusiness = place.kind === "farm" || place.kind === "craft";
  const name = pickLocalized(locale, place.nameCs, place.nameEn, place.nameDe);
  const description = pickLocalized(locale, place.summaryCs, place.summaryEn);
  const base = getSiteUrl();
  const slug = locale === "cs" ? place.slugCs : place.slugEn;
  const pageUrl = `${base}/${locale}/places/${slug}`;

  return [
    {
      "@context": "https://schema.org",
      "@type": isBusiness ? "LocalBusiness" : "TouristAttraction",
      name,
      description,
      url: pageUrl,
      inLanguage: locale === "cs" ? "cs-CZ" : locale === "de" ? "de-DE" : "en-US",
      ...(place.media.imageUrl ? { image: [place.media.imageUrl] } : {}),
      ...(place.openingHours ? { openingHours: place.openingHours } : {}),
      address: {
        "@type": "PostalAddress",
        addressLocality: place.municipality ?? place.regionArea,
        addressRegion: "Šumava",
      },
      geo: {
        "@type": "GeoCoordinates",
        latitude: place.latitude,
        longitude: place.longitude,
        ...(place.elevationM ? { elevation: `${place.elevationM} m` } : {}),
      },
      sameAs: [
        place.wikidataUrl,
        place.wikipediaCsUrl,
        place.wikipediaEnUrl,
        place.websiteUrl,
      ].filter(Boolean),
    },
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        {
          "@type": "ListItem",
          position: 1,
          name: "Poklady Šumavy",
          item: `${base}/${locale}`,
        },
        {
          "@type": "ListItem",
          position: 2,
          name,
          item: pageUrl,
        },
      ],
    },
  ];
}
