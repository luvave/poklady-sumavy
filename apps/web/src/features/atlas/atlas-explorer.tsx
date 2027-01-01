"use client";

import type {
  AtlasGeoJsonCollection,
  AtlasGeoJsonProperties,
  AtlasSearchHit,
  StatsResponse,
} from "@poklady/api-client";
import { AppBadge, AppButton, AppCard, AppGroup, AppStack, AppText, AppTitle } from "@poklady/ui";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { createBrowserApiClient } from "@/lib/api";
import { SemanticAtlasMap } from "@/lib/atlas-map";
import {
  ATLAS_CATEGORIES,
  type AtlasCategoryId,
  getCategoryMeta,
  getCategorySingularLabel,
  normalizeCategoryId,
} from "@/lib/categories";
import type { Locale } from "@/lib/i18n";
import { MAP_ERAS, type MapEraId } from "@/lib/map-layers";

interface AtlasExplorerProps {
  locale: Locale;
  initialGeoJson: AtlasGeoJsonCollection | null;
  stats: StatsResponse | null;
}

export function AtlasExplorer({ locale, initialGeoJson }: AtlasExplorerProps) {
  const [activeCategory, setActiveCategory] = useState<AtlasCategoryId>("all");
  const [eraId, setEraId] = useState<MapEraId>("vector-now");
  const [searchQuery, setSearchQuery] = useState("");
  const [searchHits, setSearchHits] = useState<AtlasSearchHit[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [focusPoint, setFocusPoint] = useState<{
    latitude: number;
    longitude: number;
    zoom?: number;
  } | null>(null);
  const [selected, setSelected] = useState<
    (AtlasGeoJsonProperties & { latitude: number; longitude: number }) | null
  >(null);

  const api = useMemo(() => createBrowserApiClient(), []);

  // Exact counts computed directly from initialGeoJson so chip counts always match map counts 1:1
  const categoryCounts = useMemo(() => {
    const counts: Record<AtlasCategoryId, number> = {
      all: initialGeoJson?.features.length ?? 0,
      "vanished-villages": 0,
      monuments: 0,
      castles: 0,
      peaks: 0,
      lakes: 0,
      viewpoints: 0,
      farms: 0,
      bakeries: 0,
      crafts: 0,
    };
    if (!initialGeoJson) return counts;
    for (const f of initialGeoJson.features) {
      const id = normalizeCategoryId(f.properties.category, f.properties.kind);
      counts[id] = (counts[id] ?? 0) + 1;
    }
    return counts;
  }, [initialGeoJson]);

  const filteredGeoJson = useMemo<AtlasGeoJsonCollection | null>(() => {
    if (!initialGeoJson) return null;
    if (activeCategory === "all") return initialGeoJson;

    const features = initialGeoJson.features.filter(
      (f) => normalizeCategoryId(f.properties.category, f.properties.kind) === activeCategory,
    );

    return {
      type: "FeatureCollection",
      totalCount: features.length,
      features,
    };
  }, [initialGeoJson, activeCategory]);

  useEffect(() => {
    const trimmed = searchQuery.trim();
    if (trimmed.length < 2) {
      setSearchHits([]);
      return;
    }

    const timer = setTimeout(() => {
      setIsSearching(true);
      api
        .searchAtlas({ q: trimmed, limit: 10 })
        .then((hits) => setSearchHits(hits))
        .catch(() => setSearchHits([]))
        .finally(() => setIsSearching(false));
    }, 180);

    return () => clearTimeout(timer);
  }, [searchQuery, api]);

  const selectedSlug = selected ? (locale === "cs" ? selected.slugCs : selected.slugEn) : "";
  const selectedName = selected ? (locale === "cs" ? selected.nameCs : selected.nameEn) : "";
  const selectedMeta = selected ? getCategoryMeta(selected.category, selected.kind) : null;
  const isSelectedProducer = selected?.kind === "farm" || selected?.kind === "craft";

  return (
    <div style={{ position: "relative", width: "100%", background: "#f4f7f5" }}>
      {/* Top Semantic Control Strip */}
      <div
        style={{
          background: "#ffffff",
          borderBottom: "1px solid #e2ebe5",
          padding: "12px 20px",
        }}
      >
        <div
          style={{
            maxWidth: 1440,
            margin: "0 auto",
            display: "flex",
            flexDirection: "column",
            gap: 10,
          }}
        >
          {/* Row 1: Search + Map Era Switcher */}
          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 12,
            }}
          >
            <div style={{ position: "relative", flex: "1 1 300px", maxWidth: 480 }}>
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={
                  locale === "cs"
                    ? "Hledej místo, historický německý název (Buchwald), obec nebo NPÚ..."
                    : "Search place, historical German name (Buchwald), municipality, or NPÚ..."
                }
                aria-label={
                  locale === "cs" ? "Hledat v sémantickém atlasu" : "Search semantic atlas"
                }
                style={{
                  width: "100%",
                  padding: "9px 14px",
                  borderRadius: 10,
                  border: "1px solid #cbd7cf",
                  fontSize: 14,
                  background: "#f9fbfa",
                  color: "#15261c",
                  outline: "none",
                }}
              />

              {searchQuery.trim().length >= 2 && (
                <div
                  style={{
                    position: "absolute",
                    top: "calc(100% + 6px)",
                    left: 0,
                    right: 0,
                    background: "#ffffff",
                    border: "1px solid #d5e0d8",
                    borderRadius: 12,
                    boxShadow: "0 16px 36px rgba(15, 36, 24, 0.14)",
                    zIndex: 30,
                    maxHeight: 340,
                    overflowY: "auto",
                  }}
                >
                  {isSearching && (
                    <div style={{ padding: 12, fontSize: 13, color: "#5c7063" }}>
                      {locale === "cs" ? "Hledám v sémantickém grafu..." : "Searching graph..."}
                    </div>
                  )}
                  {!isSearching && searchHits.length === 0 && (
                    <div style={{ padding: 12, fontSize: 13, color: "#5c7063" }}>
                      {locale === "cs" ? "Nic nenalezeno." : "No entities matched."}
                    </div>
                  )}
                  {searchHits.map((hit) => (
                    <button
                      key={hit.slugCs}
                      type="button"
                      onClick={() => {
                        setFocusPoint({
                          latitude: hit.latitude,
                          longitude: hit.longitude,
                          zoom: 14.5,
                        });
                        setSelected({
                          slugCs: hit.slugCs,
                          slugEn: hit.slugEn,
                          nameCs: hit.nameCs,
                          nameEn: hit.nameEn,
                          nameDe: hit.nameDe,
                          kind: hit.kind,
                          category: hit.category,
                          municipality: hit.municipality,
                          year: hit.year,
                          elevationM: null,
                          hasImage: false,
                          hasWikidata: Boolean(hit.wikidataQid),
                          hasNpu: Boolean(hit.npuId),
                          latitude: hit.latitude,
                          longitude: hit.longitude,
                        });
                        setSearchQuery("");
                        setSearchHits([]);
                      }}
                      style={{
                        width: "100%",
                        textAlign: "left",
                        padding: "10px 14px",
                        border: "none",
                        borderBottom: "1px solid #eef3ef",
                        background: "transparent",
                        cursor: "pointer",
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        gap: 8,
                      }}
                    >
                      <div>
                        <div style={{ fontSize: 14, fontWeight: 600, color: "#15261c" }}>
                          {locale === "cs" ? hit.nameCs : hit.nameEn}
                          {hit.nameDe && hit.nameDe !== hit.nameCs ? (
                            <span style={{ fontWeight: 400, color: "#687b6f", marginLeft: 6 }}>
                              ({hit.nameDe})
                            </span>
                          ) : null}
                        </div>
                        <div style={{ fontSize: 12, color: "#5c7063" }}>
                          {hit.municipality ?? "Šumava"}
                          {hit.year ? ` · ${hit.year}` : ""}
                        </div>
                      </div>
                      <span
                        style={{
                          fontSize: 11,
                          fontWeight: 600,
                          color: "#1e5233",
                          background: "#eef5f0",
                          padding: "2px 8px",
                          borderRadius: 999,
                          whiteSpace: "nowrap",
                        }}
                      >
                        {getCategorySingularLabel(hit.category, locale, hit.kind)}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <span style={{ fontSize: 12.5, fontWeight: 700, color: "#4a5f52" }}>
                {locale === "cs" ? "Mapová vrstva:" : "Map layer:"}
              </span>
              <select
                aria-label={locale === "cs" ? "Vybrat mapové období" : "Select map era"}
                value={eraId}
                onChange={(e) => setEraId(e.target.value as MapEraId)}
                style={{
                  padding: "7px 10px",
                  borderRadius: 8,
                  border: "1px solid #cbd7cf",
                  background: "#ffffff",
                  fontSize: 12.5,
                  fontWeight: 600,
                  color: "#15261c",
                  cursor: "pointer",
                }}
              >
                {MAP_ERAS.map((era) => (
                  <option key={era.id} value={era.id}>
                    {era.yearLabel} — {locale === "cs" ? era.nameCs : era.nameEn}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Row 2: Rich 10-pill Category Filter Strip with exact live counts */}
          <div style={{ display: "flex", flexWrap: "wrap", gap: 6, alignItems: "center" }}>
            {ATLAS_CATEGORIES.map((cat) => {
              const count = categoryCounts[cat.id] ?? 0;
              if (cat.id !== "all" && count === 0) return null;
              const active = activeCategory === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setActiveCategory(cat.id)}
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 6,
                    padding: "5px 11px",
                    borderRadius: 999,
                    border: active ? "1px solid #1e5233" : "1px solid #d5e0d8",
                    background: active ? "#1e5233" : "#ffffff",
                    color: active ? "#ffffff" : "#22382b",
                    fontSize: 12,
                    fontWeight: 600,
                    cursor: "pointer",
                  }}
                >
                  <span
                    style={{
                      width: 8,
                      height: 8,
                      borderRadius: "50%",
                      background: active ? "#ffffff" : cat.dot,
                    }}
                  />
                  {locale === "cs" ? cat.labelCs : cat.labelEn} (
                  {count.toLocaleString(locale === "cs" ? "cs-CZ" : "en-US")})
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Main WebGL Clustered Map Canvas */}
      <div style={{ position: "relative" }}>
        <SemanticAtlasMap
          data={filteredGeoJson}
          eraId={eraId}
          locale={locale}
          focusPoint={focusPoint}
          onSelectEntity={(entity) => setSelected(entity)}
          height="calc(100vh - 175px)"
        />

        {/* Floating Intro Card */}
        {!selected && (
          <div
            style={{
              position: "absolute",
              top: 14,
              left: 14,
              zIndex: 5,
              maxWidth: 365,
              background: "rgba(255, 255, 255, 0.94)",
              backdropFilter: "blur(10px)",
              border: "1px solid rgba(30, 82, 51, 0.14)",
              borderRadius: 14,
              padding: "14px 16px",
              boxShadow: "0 12px 32px rgba(15, 36, 24, 0.12)",
            }}
          >
            <AppText size="xs" fw={700} c="spruce" tt="uppercase" mb={4}>
              {locale === "cs" ? "Živý sémantický atlas Šumavy" : "Live Šumava Semantic Atlas"}
            </AppText>
            <AppTitle order={2} fz={20} mb={6}>
              {locale === "cs"
                ? `${(filteredGeoJson?.totalCount ?? 0).toLocaleString("cs-CZ")} propojených míst`
                : `${(filteredGeoJson?.totalCount ?? 0).toLocaleString("en-US")} connected places`}
            </AppTitle>
            <AppText size="xs" c="dimmed" mb={10}>
              {locale === "cs"
                ? "Vyber libovolné místo na mapě pro kompletní encyklopedickou kartu, historii, související místa, lokální výrobce i Stroj času (1836–2026)."
                : "Select any place on the map for its full encyclopedic dossier, history, semantic connections, local producers, and 1836–2026 Time Machine."}
            </AppText>
            <AppGroup gap={6}>
              <Link
                href={`/${locale}/places/${locale === "cs" ? "cerne-jezero" : "black-lake"}`}
                style={{ textDecoration: "none" }}
              >
                <AppBadge color="blue" variant="light" style={{ cursor: "pointer" }}>
                  {locale === "cs" ? "Černé jezero" : "Black Lake"}
                </AppBadge>
              </Link>
              <Link href={`/${locale}/places/bucina`} style={{ textDecoration: "none" }}>
                <AppBadge color="red" variant="light" style={{ cursor: "pointer" }}>
                  {locale === "cs" ? "Bučina (zaniklá obec)" : "Bučina (vanished)"}
                </AppBadge>
              </Link>
              <Link
                href={`/${locale}/places/${locale === "cs" ? "hrad-kasperk" : "kasperk-castle"}`}
                style={{ textDecoration: "none" }}
              >
                <AppBadge color="orange" variant="light" style={{ cursor: "pointer" }}>
                  {locale === "cs" ? "Hrad Kašperk" : "Kašperk Castle"}
                </AppBadge>
              </Link>
            </AppGroup>
          </div>
        )}

        {/* Category-Tailored Slide-Over Preview Card */}
        {selected && selectedMeta && (
          <div
            style={{
              position: "absolute",
              top: 16,
              right: 16,
              zIndex: 10,
              width: "min(380px, calc(100vw - 32px))",
            }}
          >
            <AppCard
              p="lg"
              shadow="lg"
              style={{
                background: "rgba(255, 255, 255, 0.97)",
                backdropFilter: "blur(10px)",
                border: "1px solid #d5e0d8",
              }}
            >
              <AppStack gap="xs">
                <AppGroup justify="space-between" align="flex-start">
                  <AppBadge color={selectedMeta.color} variant="light">
                    {locale === "cs" ? selectedMeta.singularCs : selectedMeta.singularEn}
                  </AppBadge>
                  <button
                    type="button"
                    aria-label={locale === "cs" ? "Zavřít náhled" : "Close preview"}
                    onClick={() => setSelected(null)}
                    style={{
                      border: "none",
                      background: "transparent",
                      fontSize: 18,
                      cursor: "pointer",
                      color: "#5c7063",
                      lineHeight: 1,
                    }}
                  >
                    ×
                  </button>
                </AppGroup>

                <AppTitle order={3} fz={22}>
                  {selectedName}
                </AppTitle>

                {selected.nameDe && selected.nameDe !== selectedName && (
                  <AppText size="sm" c="dimmed" fs="italic">
                    {locale === "cs" ? "Historický německý název:" : "Historical German name:"}{" "}
                    {selected.nameDe}
                  </AppText>
                )}

                <AppText size="xs" c="dimmed">
                  {locale === "cs"
                    ? selectedMeta.detailHighlightDescCs
                    : selectedMeta.detailHighlightDescEn}
                </AppText>

                <AppGroup gap={6}>
                  {selected.municipality && (
                    <AppBadge variant="outline" color="gray" size="sm">
                      {selected.municipality}
                    </AppBadge>
                  )}
                  {selected.year && (
                    <AppBadge variant="outline" color="red" size="sm">
                      {selectedMeta.id === "vanished-villages"
                        ? locale === "cs"
                          ? `Zánik ${selected.year}`
                          : `Dissolved ${selected.year}`
                        : selected.year}
                    </AppBadge>
                  )}
                  {selected.elevationM && (
                    <AppBadge variant="outline" color="teal" size="sm">
                      {selected.elevationM} {locale === "cs" ? "m n. m." : "m a.s.l."}
                    </AppBadge>
                  )}
                  {selected.hasWikidata && (
                    <AppBadge variant="dot" color="teal" size="sm">
                      Wikidata
                    </AppBadge>
                  )}
                  {selected.hasNpu && (
                    <AppBadge variant="dot" color="orange" size="sm">
                      NPÚ
                    </AppBadge>
                  )}
                </AppGroup>

                <AppText size="xs" c="dimmed" mt={2}>
                  GPS: {selected.latitude.toFixed(5)}° N, {selected.longitude.toFixed(5)}° E
                </AppText>

                <Link
                  href={`/${locale}/places/${selectedSlug}`}
                  style={{ textDecoration: "none", marginTop: 6 }}
                >
                  <AppButton fullWidth color={isSelectedProducer ? "amber" : "spruce"}>
                    {isSelectedProducer
                      ? locale === "cs"
                        ? "Otevřít profil výrobce & mapu →"
                        : "Open producer profile & map →"
                      : locale === "cs"
                        ? "Otevřít detail, historii & Stroj času →"
                        : "Open dossier, history & Time Machine →"}
                  </AppButton>
                </Link>
              </AppStack>
            </AppCard>
          </div>
        )}
      </div>
    </div>
  );
}
