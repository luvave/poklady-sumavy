import type { PlaceDetailDto } from "@poklady/api-client";
import {
  AppAnchor,
  AppBadge,
  AppButton,
  AppCard,
  AppContainer,
  AppDivider,
  AppGroup,
  AppSimpleGrid,
  AppStack,
  AppText,
  AppTitle,
  UiIcon,
} from "@poklady/ui";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { SmartImage } from "@/components/smart-image";
import { PhotoGallery } from "@/features/places/photo-gallery";
import { getServerApiClient } from "@/lib/api";
import {
  getCategoryMeta,
  getCategorySingularLabel,
  localizeOpeningHours,
  localizeProducerText,
} from "@/lib/categories";
import { isValidLocale, type Locale, pickLocalized } from "@/lib/i18n";
import { buildLocalizedMetadata, buildPlaceJsonLd } from "@/lib/seo";
import { TimeMachineMap } from "@/lib/time-machine-map";

export const revalidate = 300;

async function fetchPlace(slug: string): Promise<PlaceDetailDto | null> {
  try {
    const place = await getServerApiClient().getPlaceBySlug(slug);
    if (!place.weather) {
      try {
        const lat = place.latitude.toFixed(2);
        const lon = place.longitude.toFixed(2);
        const res = await fetch(
          `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,wind_speed_10m,weather_code&timezone=Europe%2FPrague`,
          { next: { revalidate: 1800 }, signal: AbortSignal.timeout(3000) },
        );
        if (res.ok) {
          const json = (await res.json()) as {
            current?: { temperature_2m: number; wind_speed_10m: number; weather_code: number };
          };
          if (json.current) {
            place.weather = {
              temperatureC: json.current.temperature_2m,
              windSpeedKmh: json.current.wind_speed_10m,
              weatherCode: json.current.weather_code,
              attribution: "Open-Meteo.com (CC BY 4.0)",
              attributionUrl: "https://open-meteo.com/",
            };
          }
        }
      } catch {
        // Keep null weather fallback if Open-Meteo is unreachable
      }
    }
    return place;
  } catch {
    return null;
  }
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}): Promise<Metadata> {
  const { locale: raw, slug } = await params;
  const locale: Locale = isValidLocale(raw) ? raw : "cs";
  const place = await fetchPlace(slug);
  if (!place) {
    return {
      title: locale === "cs" ? "Místo nenalezeno — Poklady Šumavy" : "Not found — Poklady Šumavy",
    };
  }

  const name = pickLocalized(locale, place.nameCs, place.nameEn);
  const summary = pickLocalized(locale, place.summaryCs, place.summaryEn);
  const catLabel = getCategorySingularLabel(place.category, locale, place.kind);

  return buildLocalizedMetadata({
    locale,
    csPath: `/cs/places/${place.slugCs}`,
    enPath: `/en/places/${place.slugEn}`,
    title: `${name} (${catLabel}) | Poklady Šumavy`,
    description: summary,
    imageUrl: place.media.imageUrl || undefined,
  });
}

function relationBadgeLabel(type: string, locale: Locale): string {
  switch (type) {
    case "same-municipality":
      return locale === "cs" ? "Stejná obec" : "Same municipality";
    case "nearby-vanished":
      return locale === "cs" ? "Zaniklá obec v okolí" : "Nearby vanished village";
    default:
      return locale === "cs" ? "Blízká souvislost" : "Nearby connection";
  }
}

export default async function PlaceDetailPage({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}) {
  const { locale: raw, slug } = await params;
  const locale: Locale = isValidLocale(raw) ? raw : "cs";
  const place = await fetchPlace(slug);
  if (!place) notFound();

  const name = pickLocalized(locale, place.nameCs, place.nameEn);
  const summary = localizeProducerText(
    pickLocalized(locale, place.summaryCs, place.summaryEn),
    locale,
  );
  const history = localizeProducerText(
    pickLocalized(locale, place.historyCs, place.historyEn),
    locale,
  );
  const products = locale === "cs" ? place.productsCs : place.productsEn;
  const jsonLd = buildPlaceJsonLd(place, locale);
  const catMeta = getCategoryMeta(place.category, place.kind);
  const isVanished = catMeta.id === "vanished-villages";
  const isProducer = place.kind === "farm" || place.kind === "craft";
  const isNature =
    catMeta.id === "peaks" ||
    catMeta.id === "lakes" ||
    catMeta.id === "viewpoints" ||
    catMeta.id === "nature";
  const vanishedReason = locale === "cs" ? place.vanishedReasonCs : place.vanishedReasonEn;
  const galleryPhotos =
    place.gallery && place.gallery.length > 0
      ? place.gallery
      : place.media.imageUrl
        ? [
            {
              imageUrl: place.media.imageUrl,
              thumbnailUrl: place.media.imageUrl,
              caption: name,
              author: place.media.author || "Wikimedia Commons",
              license: place.media.license || "Wikimedia Commons",
              sourceUrl: place.media.sourceUrl || "https://commons.wikimedia.org/",
              sourceLabel: "Wikimedia Commons",
            },
          ]
        : [];

  return (
    <AppContainer size="xl" py="xl">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <AppStack gap="xl">
        {/* 1. EDITORIAL HEADER */}
        <div>
          <AppGroup gap={8} mb="sm">
            <Link
              href={`/${locale}`}
              style={{
                display: "inline-flex",
                alignItems: "center",
                minHeight: 40,
                padding: "6px 12px",
                borderRadius: 8,
                background: "#eef5f0",
                fontSize: 14,
                color: "#1e5233",
                fontWeight: 600,
                textDecoration: "none",
              }}
            >
              ←{" "}
              {locale === "cs"
                ? "Zpět na Atlas"
                : locale === "de"
                  ? "Zurück zum Atlas"
                  : "Back to Atlas"}
            </Link>
          </AppGroup>

          <AppGroup gap="xs" mb="xs" wrap="wrap">
            <AppBadge color={catMeta.color} size="md">
              <span style={{ display: "inline-flex", alignItems: "center", gap: 5 }}>
                <UiIcon name={catMeta.icon} size={13} />
                {locale === "cs" ? catMeta.singularCs : catMeta.singularEn}
              </span>
            </AppBadge>
            {place.municipality && (
              <AppBadge variant="light" color="gray" size="md">
                {place.municipality}
              </AppBadge>
            )}
            {place.elevationM && (
              <AppBadge variant="light" color="teal" size="md">
                {place.elevationM} {locale === "cs" ? "m n. m." : "m a.s.l."}
              </AppBadge>
            )}
            {place.yearFounded && (
              <AppBadge variant="outline" color="spruce" size="md">
                {locale === "cs" ? `Vznik: ${place.yearFounded}` : `Founded: ${place.yearFounded}`}
              </AppBadge>
            )}
            {place.yearDissolved && (
              <AppBadge variant="filled" color="red" size="md">
                {locale === "cs"
                  ? `Zánik: ${place.yearDissolved}`
                  : `Dissolved: ${place.yearDissolved}`}
              </AppBadge>
            )}
          </AppGroup>

          <AppGroup justify="space-between" align="flex-end" wrap="wrap" gap="md">
            <div>
              <AppTitle order={1} fz={{ base: 30, sm: 44 }} lh={1.15}>
                {name}
              </AppTitle>

              {place.nameDe && place.nameDe !== name && (
                <AppText size="md" c="dimmed" fs="italic" mt={4}>
                  {locale === "cs" ? "Historický německý název:" : "Historical German name:"}{" "}
                  <strong>{place.nameDe}</strong>
                </AppText>
              )}
            </div>

            <AppGroup gap="xs">
              <AppButton
                component="a"
                href={place.mapyCzUrl}
                target="_blank"
                rel="noopener noreferrer"
                size="sm"
                variant="light"
                color="spruce"
              >
                {locale === "cs"
                  ? "Navigovat v Mapy.cz"
                  : locale === "de"
                    ? "Navigation in Mapy.cz"
                    : "Navigate in Mapy.cz"}{" "}
                ↗
              </AppButton>
              {place.websiteUrl && (
                <AppButton
                  component="a"
                  href={place.websiteUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  size="sm"
                  color="amber"
                >
                  {locale === "cs"
                    ? "Oficiální web"
                    : locale === "de"
                      ? "Offizielle Website"
                      : "Official website"}{" "}
                  ↗
                </AppButton>
              )}
            </AppGroup>
          </AppGroup>

          <AppText size="lg" c="dimmed" mt="sm" maw={880} lh={1.6}>
            {summary}
          </AppText>
        </div>

        {/* 2. PRIMARY CONTENT FIRST: PHOTOS, HISTORY, STORY & CATEGORY-TAILORED ENCYCLOPEDIC FACTS */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(310px, 1fr))",
            gap: 24,
            alignItems: "start",
          }}
        >
          {/* Left Primary Column: Multi-Photo Gallery + Full Story, Vanished Cause & Timeline */}
          <AppStack gap="lg">
            <PhotoGallery photos={galleryPhotos} placeName={name} locale={locale} />

            {/* Entity-Specific Dossier Callout: render ONLY when genuine place-specific data exists */}
            {(Boolean(vanishedReason) || (isProducer && products.length > 0)) && (
              <AppCard
                p="lg"
                style={{
                  background: isVanished ? "#fdf5f3" : "#fdf9ef",
                  border: `1px solid ${isVanished ? "#efc9c2" : "#f0dcab"}`,
                }}
              >
                <AppGroup gap={6} mb={4}>
                  <UiIcon name={catMeta.icon} size={15} style={{ color: catMeta.dot }} />
                  <AppText size="xs" fw={700} tt="uppercase" c={catMeta.color}>
                    {isVanished
                      ? locale === "cs"
                        ? "Proč obec zanikla"
                        : "Why this village vanished"
                      : locale === "cs"
                        ? "Nabídka & lokální produkty"
                        : "Offer & Local Products"}
                  </AppText>
                </AppGroup>
                {vanishedReason && (
                  <AppText size="sm" lh={1.65}>
                    {vanishedReason}
                  </AppText>
                )}

                {isProducer && products.length > 0 && (
                  <AppGroup gap={6} mt={vanishedReason ? "sm" : 6}>
                    {products.map((prod) => (
                      <AppBadge key={prod} color="amber" variant="light">
                        {localizeProducerText(prod, locale)}
                      </AppBadge>
                    ))}
                  </AppGroup>
                )}
              </AppCard>
            )}

            {/* Full History & Story: render ONLY when there is deeper content beyond the header summary */}
            {Boolean(
              (history && history.trim() !== summary.trim()) ||
              place.wikipediaCsUrl ||
              place.wikipediaEnUrl,
            ) && (
              <AppCard p="lg" withBorder>
                <AppGroup gap={8} mb="sm">
                  <UiIcon name="history" size={20} style={{ color: "#1e5233" }} />
                  <AppTitle order={2} fz={23}>
                    {isProducer
                      ? locale === "cs"
                        ? "O výrobci a nabídce"
                        : "About this producer"
                      : locale === "cs"
                        ? "Historie a příběh místa"
                        : "History & Story"}
                  </AppTitle>
                </AppGroup>
                <AppText size="md" lh={1.78}>
                  {history || summary}
                </AppText>
                {(place.wikipediaCsUrl || place.wikipediaEnUrl) && (
                  <AppText size="xs" c="dimmed" mt="md">
                    {locale === "cs" ? "Rozšířený encyklopedický kontext:" : "Encyclopedic source:"}{" "}
                    <AppAnchor
                      href={
                        (locale === "cs" ? place.wikipediaCsUrl : place.wikipediaEnUrl) ??
                        place.wikipediaCsUrl ??
                        place.wikipediaEnUrl ??
                        "#"
                      }
                      target="_blank"
                      rel="noopener noreferrer"
                      size="xs"
                    >
                      {locale === "cs"
                        ? "Číst celý článek na Wikipedii ↗"
                        : "Read full article on Wikipedia ↗"}
                    </AppAnchor>
                  </AppText>
                )}
              </AppCard>
            )}

            {/* Historical Timeline */}
            {place.timeline && place.timeline.length > 0 && (
              <AppCard p="lg" withBorder>
                <AppGroup gap={8} mb="sm">
                  <UiIcon name="calendar" size={18} style={{ color: "#1e5233" }} />
                  <AppTitle order={3} fz={19}>
                    {locale === "cs" ? "Časová osa místa" : "Historical Timeline"}
                  </AppTitle>
                </AppGroup>
                <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                  {place.timeline.map((ev) => (
                    <div
                      key={`${ev.yearLabel}-${ev.titleEn}`}
                      style={{
                        display: "grid",
                        gridTemplateColumns: "92px 1fr",
                        gap: 12,
                        paddingBottom: 10,
                        borderBottom: "1px solid #eef3ef",
                      }}
                    >
                      <AppBadge variant="light" color="spruce" size="sm">
                        {locale === "en" && ev.yearLabel === "Dnes" ? "Today" : ev.yearLabel}
                      </AppBadge>
                      <div>
                        <AppText size="sm" fw={700}>
                          {locale === "cs" ? ev.titleCs : ev.titleEn}
                        </AppText>
                        {(locale === "cs" ? ev.detailCs : ev.detailEn) && (
                          <AppText size="xs" c="dimmed" mt={2} lh={1.5}>
                            {locale === "cs" ? ev.detailCs : ev.detailEn}
                          </AppText>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </AppCard>
            )}
          </AppStack>

          {/* Right Column: Structured Encyclopedic Facts + Category-Prioritized Weather/Contact */}
          <AppStack gap="md">
            {/* Producer Contact Card FIRST for Farms/Bakeries/Crafts */}
            {isProducer && (place.openingHours || place.phone || place.websiteUrl) && (
              <AppCard p="lg" withBorder style={{ background: "#fffcf5" }}>
                <AppTitle order={3} fz={18} mb="xs">
                  {locale === "cs" ? "Praktické informace & kontakt" : "Practical info & contact"}
                </AppTitle>
                <AppStack gap="xs">
                  {place.openingHours && (
                    <AppText size="sm">
                      <strong>{locale === "cs" ? "Otevírací doba:" : "Opening hours:"}</strong>{" "}
                      {localizeOpeningHours(place.openingHours, locale)}
                    </AppText>
                  )}
                  {place.phone && (
                    <AppText size="sm">
                      <strong>{locale === "cs" ? "Telefon:" : "Phone:"}</strong> {place.phone}
                    </AppText>
                  )}
                  {place.websiteUrl && (
                    <AppAnchor
                      href={place.websiteUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      size="sm"
                    >
                      {locale === "cs" ? "Otevřít web výrobce ↗" : "Open producer website ↗"}
                    </AppAnchor>
                  )}
                </AppStack>
              </AppCard>
            )}

            {/* Wikipedia-style Structured Infobox Table */}
            <AppCard p={0} withBorder radius="md" style={{ overflow: "hidden" }}>
              <div
                style={{
                  background: "#1f5a3f",
                  color: "#ffffff",
                  padding: "12px 16px",
                }}
              >
                <AppText
                  size="xs"
                  fw={700}
                  tt="uppercase"
                  style={{ opacity: 0.85, letterSpacing: "0.06em" }}
                >
                  {locale === "cs"
                    ? "Přehled & fakta"
                    : locale === "de"
                      ? "Steckbrief & Fakten"
                      : "Quick Facts & Overview"}
                </AppText>
                <AppTitle order={3} fz={18} c="white" mt={2}>
                  {name}
                </AppTitle>
              </div>
              <table
                style={{
                  width: "100%",
                  borderCollapse: "collapse",
                  fontSize: 13.5,
                }}
              >
                <tbody>
                  <tr style={{ borderBottom: "1px solid #e7efe9" }}>
                    <th
                      style={{
                        textAlign: "left",
                        padding: "9px 14px",
                        background: "#f7faf8",
                        color: "#4a6152",
                        fontWeight: 600,
                        width: "42%",
                      }}
                    >
                      {locale === "cs" ? "Kategorie" : locale === "de" ? "Kategorie" : "Category"}
                    </th>
                    <td style={{ padding: "9px 14px", color: "#15261c", fontWeight: 600 }}>
                      {locale === "cs" ? catMeta.singularCs : catMeta.singularEn}
                    </td>
                  </tr>
                  {place.nameDe && place.nameDe !== name && (
                    <tr style={{ borderBottom: "1px solid #e7efe9" }}>
                      <th
                        style={{
                          textAlign: "left",
                          padding: "9px 14px",
                          background: "#f7faf8",
                          color: "#4a6152",
                          fontWeight: 600,
                        }}
                      >
                        {locale === "cs"
                          ? "Německý název"
                          : locale === "de"
                            ? "Deutscher Name"
                            : "German name"}
                      </th>
                      <td style={{ padding: "9px 14px", color: "#15261c" }}>{place.nameDe}</td>
                    </tr>
                  )}
                  {place.municipality && (
                    <tr style={{ borderBottom: "1px solid #e7efe9" }}>
                      <th
                        style={{
                          textAlign: "left",
                          padding: "9px 14px",
                          background: "#f7faf8",
                          color: "#4a6152",
                          fontWeight: 600,
                        }}
                      >
                        {locale === "cs"
                          ? "Obec / oblast"
                          : locale === "de"
                            ? "Gemeinde / Gebiet"
                            : "Municipality"}
                      </th>
                      <td style={{ padding: "9px 14px", color: "#15261c" }}>
                        {place.municipality}
                      </td>
                    </tr>
                  )}
                  {place.elevationM && (
                    <tr style={{ borderBottom: "1px solid #e7efe9" }}>
                      <th
                        style={{
                          textAlign: "left",
                          padding: "9px 14px",
                          background: "#f7faf8",
                          color: "#4a6152",
                          fontWeight: 600,
                        }}
                      >
                        {locale === "cs"
                          ? "Nadmořská výška"
                          : locale === "de"
                            ? "Höhe"
                            : "Elevation"}
                      </th>
                      <td style={{ padding: "9px 14px", color: "#15261c", fontWeight: 600 }}>
                        {place.elevationM} {locale === "cs" ? "m n. m." : "m"}
                      </td>
                    </tr>
                  )}
                  {place.yearFounded && (
                    <tr style={{ borderBottom: "1px solid #e7efe9" }}>
                      <th
                        style={{
                          textAlign: "left",
                          padding: "9px 14px",
                          background: "#f7faf8",
                          color: "#4a6152",
                          fontWeight: 600,
                        }}
                      >
                        {locale === "cs"
                          ? "První zmínka / vznik"
                          : locale === "de"
                            ? "Gründung"
                            : "Founded"}
                      </th>
                      <td style={{ padding: "9px 14px", color: "#15261c" }}>{place.yearFounded}</td>
                    </tr>
                  )}
                  {place.yearDissolved && (
                    <tr style={{ borderBottom: "1px solid #e7efe9" }}>
                      <th
                        style={{
                          textAlign: "left",
                          padding: "9px 14px",
                          background: "#f7faf8",
                          color: "#4a6152",
                          fontWeight: 600,
                        }}
                      >
                        {locale === "cs" ? "Zánik" : locale === "de" ? "Untergang" : "Dissolved"}
                      </th>
                      <td style={{ padding: "9px 14px", color: "#b91c1c", fontWeight: 600 }}>
                        {place.yearDissolved}
                      </td>
                    </tr>
                  )}
                  <tr style={{ borderBottom: "1px solid #e7efe9" }}>
                    <th
                      style={{
                        textAlign: "left",
                        padding: "9px 14px",
                        background: "#f7faf8",
                        color: "#4a6152",
                        fontWeight: 600,
                      }}
                    >
                      {locale === "cs"
                        ? "Souřadnice"
                        : locale === "de"
                          ? "Koordinaten"
                          : "Coordinates"}
                    </th>
                    <td
                      style={{
                        padding: "9px 14px",
                        color: "#15261c",
                        fontVariantNumeric: "tabular-nums",
                      }}
                    >
                      {place.latitude.toFixed(5)}° N, {place.longitude.toFixed(5)}° E
                    </td>
                  </tr>
                  {(place.semanticFacts ?? []).map((fact) => (
                    <tr key={fact.labelEn} style={{ borderBottom: "1px solid #e7efe9" }}>
                      <th
                        style={{
                          textAlign: "left",
                          padding: "9px 14px",
                          background: "#f7faf8",
                          color: "#4a6152",
                          fontWeight: 600,
                        }}
                      >
                        {locale === "cs" ? fact.labelCs : fact.labelEn}
                      </th>
                      <td style={{ padding: "9px 14px", color: "#15261c" }}>
                        {fact.sourceUrl ? (
                          <AppAnchor
                            href={fact.sourceUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            size="sm"
                          >
                            {locale === "cs" ? fact.valueCs : fact.valueEn} ↗
                          </AppAnchor>
                        ) : (
                          <span>
                            {fact.labelEn === "Opening hours"
                              ? localizeOpeningHours(
                                  locale === "cs" ? fact.valueCs : fact.valueEn,
                                  locale,
                                )
                              : localizeProducerText(
                                  locale === "cs" ? fact.valueCs : fact.valueEn,
                                  locale,
                                )}
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                  {place.semanticRelations.length > 0 && (
                    <tr style={{ borderBottom: "1px solid #e7efe9" }}>
                      <th
                        style={{
                          textAlign: "left",
                          padding: "9px 14px",
                          background: "#f7faf8",
                          color: "#4a6152",
                          fontWeight: 600,
                        }}
                      >
                        {locale === "cs"
                          ? "Související místa"
                          : locale === "de"
                            ? "Verbundene Orte"
                            : "Connected places"}
                      </th>
                      <td style={{ padding: "9px 14px", color: "#15261c" }}>
                        {place.semanticRelations.length} ·{" "}
                        <Link
                          href={`/${locale}/semantic?place=${encodeURIComponent(place.slugCs)}`}
                          style={{ color: "#1f5a3f", fontWeight: 600 }}
                        >
                          {locale === "cs"
                            ? "Otevřít graf souvislostí →"
                            : locale === "de"
                              ? "Verbindungsgraph öffnen →"
                              : "Open connections graph →"}
                        </Link>
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </AppCard>

            {/* Live Mountain Weather: render ONLY when live data is available */}
            {place.weather && (
              <AppCard p="lg" withBorder style={{ background: isNature ? "#eef7f5" : "#f7faf8" }}>
                <AppTitle order={3} fz={17} mb="xs">
                  {locale === "cs" ? "Aktuální počasí na místě" : "Live weather on site"}
                </AppTitle>
                <AppGroup gap="xl" mb="xs">
                  <div>
                    <AppText size="xs" c="dimmed">
                      {locale === "cs" ? "Teplota" : "Temperature"}
                    </AppText>
                    <AppText fz={28} fw={800} c="spruce">
                      {Math.round(place.weather.temperatureC)} °C
                    </AppText>
                  </div>
                  <div>
                    <AppText size="xs" c="dimmed">
                      {locale === "cs" ? "Vítr" : "Wind"}
                    </AppText>
                    <AppText fz={20} fw={700}>
                      {place.weather.windSpeedKmh} km/h
                    </AppText>
                  </div>
                </AppGroup>
                <AppAnchor
                  href={place.weather.attributionUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  size="xs"
                >
                  {locale === "cs"
                    ? "Data o počasí: Open-Meteo.com (CC BY 4.0) ↗"
                    : "Weather data by Open-Meteo.com (CC BY 4.0) ↗"}
                </AppAnchor>
              </AppCard>
            )}
          </AppStack>
        </div>

        {/* 3. EMBEDDED 8-ERA HISTORICAL TIME MACHINE (IMMEDIATELY BELOW STORY, PHOTOS & FACTS) */}
        <section>
          <AppDivider mb="lg" />
          <AppGroup justify="space-between" align="flex-end" mb="sm" wrap="wrap">
            <div>
              <AppTitle order={2} fz={24}>
                {locale === "cs"
                  ? "Stroj času: Historické mapy (1836–2026)"
                  : "Time Machine: Historical Maps (1836–2026)"}
              </AppTitle>
              <AppText size="sm" c="dimmed">
                {locale === "cs"
                  ? "Porovnej II. a III. vojenské mapování, letecké snímky z 50. let, Lidar reliéf a dnešní podobu krajiny."
                  : "Compare 19th-century imperial surveys, 1950s aerials, Lidar terrain relief, and today's landscape."}
              </AppText>
            </div>
          </AppGroup>

          <TimeMachineMap
            latitude={place.latitude}
            longitude={place.longitude}
            placeName={name}
            locale={locale}
            defaultLeftEra={isVanished ? "ortofoto-1950" : "military-2"}
            defaultRightEra="vector-now"
            zoom={14.5}
            height={460}
          />
        </section>

        {/* 4. RELATED PERSONALITIES FROM WIKIDATA (P19 / P20 / P551 / P937 / P112 / P84) */}
        {place.relatedPeople && place.relatedPeople.length > 0 && (
          <section>
            <AppDivider mb="lg" />
            <AppGroup gap={8} mb={4}>
              <UiIcon name="users" size={22} style={{ color: "#1e5233" }} />
              <AppTitle order={2} fz={24}>
                {locale === "cs"
                  ? "Osobnosti spojené s tímto místem"
                  : "Historical personalities linked to this place"}
              </AppTitle>
            </AppGroup>
            <AppText size="sm" c="dimmed" mb="md">
              {locale === "cs"
                ? "Rodáci, obyvatelé, zakladatelé a tvůrci propojení s místem v sémantickém grafu Wikidat:"
                : "People born, living, working, or founding this place according to the Wikidata knowledge graph:"}
            </AppText>

            <AppSimpleGrid cols={{ base: 1, sm: 2, lg: 3 }} spacing="md">
              {place.relatedPeople.map((person) => {
                const pName = locale === "cs" ? person.nameCs : person.nameEn;
                const pDesc = locale === "cs" ? person.descriptionCs : person.descriptionEn;
                const years =
                  person.birthYear || person.deathYear
                    ? `${person.birthYear ?? "?"}–${person.deathYear ?? ""}`
                    : null;
                return (
                  <AppCard key={person.wikidataQid} p="md" withBorder>
                    <AppGroup align="flex-start" wrap="nowrap" gap="sm">
                      {person.imageUrl && (
                        <SmartImage
                          src={person.imageUrl}
                          alt={pName}
                          width={56}
                          height={56}
                          borderRadius="50%"
                          showSpinner={false}
                          containerStyle={{ flexShrink: 0 }}
                        />
                      )}
                      <div style={{ minWidth: 0 }}>
                        <AppBadge size="xs" variant="light" color="spruce" mb={4}>
                          {locale === "cs" ? person.relationCs : person.relationEn}
                        </AppBadge>
                        <AppText fw={700} size="md">
                          {pName}{" "}
                          {years ? (
                            <span style={{ fontWeight: 400, color: "#687b6f" }}>({years})</span>
                          ) : null}
                        </AppText>
                        {pDesc && (
                          <AppText size="xs" c="dimmed" mt={2} lineClamp={2}>
                            {pDesc}
                          </AppText>
                        )}
                        {person.wikipediaUrl && (
                          <AppAnchor
                            href={person.wikipediaUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            size="xs"
                            mt={6}
                            display="inline-block"
                          >
                            {locale === "cs"
                              ? "Profil na Wikipedii / Wikidatech ↗"
                              : "Profile on Wikipedia / Wikidata ↗"}
                          </AppAnchor>
                        )}
                      </div>
                    </AppGroup>
                  </AppCard>
                );
              })}
            </AppSimpleGrid>
          </section>
        )}

        {/* 5. SEMANTIC RELATIONS — WITH CLEAR EXPLANATION OF WHY EACH ENTITY IS RELATED */}
        {place.semanticRelations.length > 0 && (
          <section>
            <AppDivider mb="lg" />
            <AppTitle order={2} fz={24} mb={4}>
              {locale === "cs"
                ? "Související místa a události (sémantický graf)"
                : "Related places & historical connections"}
            </AppTitle>
            <AppText size="sm" c="dimmed" mb="md">
              {locale === "cs"
                ? "U každé karty vidíš přesný důvod, čím s tímto místem souvisí v datech Wikidat a NPÚ:"
                : "Each card explains exactly how the entity connects in Wikidata and NPÚ heritage records:"}
            </AppText>

            <AppSimpleGrid cols={{ base: 1, sm: 2, lg: 3 }} spacing="md">
              {place.semanticRelations.map((rel) => {
                const relSlug = locale === "cs" ? rel.slugCs : rel.slugEn;
                const relName = locale === "cs" ? rel.nameCs : rel.nameEn;
                const relCat = getCategoryMeta(rel.category, rel.kind);
                return (
                  <Link
                    key={`${rel.relationType}-${rel.slugCs}`}
                    href={`/${locale}/places/${relSlug}`}
                    style={{ textDecoration: "none", color: "inherit" }}
                  >
                    <AppCard p="md" withBorder style={{ background: "#ffffff", height: "100%" }}>
                      <AppStack gap={6}>
                        <AppGroup justify="space-between" gap="xs">
                          <AppBadge size="xs" variant="light" color={relCat.color}>
                            {locale === "cs" ? relCat.singularCs : relCat.singularEn}
                          </AppBadge>
                          <AppBadge size="xs" variant="outline" color="gray">
                            {relationBadgeLabel(rel.relationType, locale)}
                          </AppBadge>
                        </AppGroup>

                        <AppText fw={700} size="md">
                          {relName}
                        </AppText>

                        {rel.nameDe && rel.nameDe !== relName && (
                          <AppText size="xs" c="dimmed" fs="italic">
                            {rel.nameDe}
                          </AppText>
                        )}

                        <AppText
                          size="xs"
                          c="spruce"
                          fw={600}
                          style={{
                            background: "#f3f8f5",
                            padding: "6px 8px",
                            borderRadius: 6,
                            marginTop: 2,
                          }}
                        >
                          {locale === "cs" ? rel.relationReasonCs : rel.relationReasonEn}
                        </AppText>
                      </AppStack>
                    </AppCard>
                  </Link>
                );
              })}
            </AppSimpleGrid>
          </section>
        )}

        {/* 5. NEARBY LOCAL PRODUCERS */}
        {place.nearbyProducers.length > 0 && (
          <section>
            <AppDivider mb="lg" />
            <AppTitle order={2} fz={24} mb={4}>
              {locale === "cs"
                ? "Co dnes koupit v okolí (farmy, pekárny & řemesla)"
                : "Buy local nearby (farms, bakeries & crafts)"}
            </AppTitle>
            <AppText size="sm" c="dimmed" mb="md">
              {locale === "cs"
                ? "Nejbližší lokální výrobci a prodejny z OpenStreetMap v okruhu 15 km:"
                : "Closest regional producers and local shops from OpenStreetMap within 15 km:"}
            </AppText>

            <AppSimpleGrid cols={{ base: 1, sm: 2, lg: 3 }} spacing="md">
              {place.nearbyProducers.map((prod) => {
                const prodSlug = locale === "cs" ? prod.slugCs : prod.slugEn;
                const prodName = locale === "cs" ? prod.nameCs : prod.nameEn;
                const prodCat = getCategoryMeta(prod.category, prod.kind);
                return (
                  <AppCard key={prod.id} p="md" withBorder>
                    <AppStack gap="xs" justify="space-between" h="100%">
                      <div>
                        <AppGroup justify="space-between" mb={6}>
                          <AppBadge color={prodCat.color} variant="light" size="sm">
                            {locale === "cs" ? prodCat.singularCs : prodCat.singularEn}
                          </AppBadge>
                          {prod.distanceKm != null && (
                            <AppBadge color="spruce" variant="outline" size="sm">
                              {prod.distanceKm.toFixed(1)} km
                            </AppBadge>
                          )}
                        </AppGroup>

                        <Link
                          href={`/${locale}/places/${prodSlug}`}
                          style={{ textDecoration: "none", color: "inherit" }}
                        >
                          <AppText fw={700} size="md">
                            {prodName}
                          </AppText>
                        </Link>

                        <AppText size="xs" c="dimmed" mt={4} lineClamp={2}>
                          {localizeProducerText(
                            pickLocalized(locale, prod.summaryCs, prod.summaryEn),
                            locale,
                          )}
                        </AppText>

                        {prod.openingHours && (
                          <AppText size="xs" c="dimmed" mt={6}>
                            {localizeOpeningHours(prod.openingHours, locale)}
                          </AppText>
                        )}
                      </div>

                      <AppGroup gap="xs" mt="xs">
                        {prod.websiteUrl && (
                          <AppAnchor
                            href={prod.websiteUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            size="xs"
                          >
                            {locale === "cs" ? "Web výrobce ↗" : "Website ↗"}
                          </AppAnchor>
                        )}
                        <AppAnchor
                          href={prod.mapyCzUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          size="xs"
                        >
                          Mapy.cz ↗
                        </AppAnchor>
                      </AppGroup>
                    </AppStack>
                  </AppCard>
                );
              })}
            </AppSimpleGrid>
          </section>
        )}

        {/* 6. RELATED EXTERNAL SOURCES & OPEN DATA LINKS (AT THE BOTTOM) */}
        <section>
          <AppDivider mb="lg" />
          <AppCard p="lg" withBorder style={{ background: "#f9fbfa" }}>
            <AppTitle order={3} fz={18} mb="xs">
              {locale === "cs"
                ? "Související odkazy a otevřené zdroje"
                : "Related links & open data sources"}
            </AppTitle>
            <AppGroup gap="md" wrap="wrap">
              {place.wikidataUrl && (
                <AppAnchor
                  href={place.wikidataUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  size="sm"
                >
                  Wikidata ({place.wikidataQid}) ↗
                </AppAnchor>
              )}
              {place.npuUrl && (
                <AppAnchor href={place.npuUrl} target="_blank" rel="noopener noreferrer" size="sm">
                  {locale === "cs"
                    ? `Památkový katalog NPÚ (${place.npuId}) ↗`
                    : `NPÚ Heritage Catalog (${place.npuId}) ↗`}
                </AppAnchor>
              )}
              {place.wikipediaCsUrl && (
                <AppAnchor
                  href={place.wikipediaCsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  size="sm"
                >
                  {locale === "cs" ? "Česká Wikipedie ↗" : "Czech Wikipedia ↗"}
                </AppAnchor>
              )}
              {place.wikipediaEnUrl && (
                <AppAnchor
                  href={place.wikipediaEnUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  size="sm"
                >
                  {locale === "cs" ? "Anglická Wikipedie ↗" : "English Wikipedia ↗"}
                </AppAnchor>
              )}
              {place.osmId && (
                <AppAnchor
                  href={`https://www.openstreetmap.org/${place.osmId}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  size="sm"
                >
                  OpenStreetMap ({place.osmId}) ↗
                </AppAnchor>
              )}
              <AppAnchor href={place.mapyCzUrl} target="_blank" rel="noopener noreferrer" size="sm">
                Mapy.cz ↗
              </AppAnchor>
            </AppGroup>
          </AppCard>
        </section>
      </AppStack>
    </AppContainer>
  );
}
