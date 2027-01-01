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
import type { Locale } from "@/lib/i18n";
import { MAP_ERAS, type MapEraId } from "@/lib/map-layers";

type LayerFilter = "all" | "vanished-villages" | "heritage" | "nature" | "producers";

interface AtlasExplorerProps {
  locale: Locale;
  initialGeoJson: AtlasGeoJsonCollection | null;
  stats: StatsResponse | null;
}

const CATEGORY_LABELS: Record<string, { cs: string; en: string; color: string }> = {
  "vanished-villages": { cs: "Zaniklá obec", en: "Vanished village", color: "red" },
  monuments: { cs: "Památka NPÚ", en: "Heritage monument", color: "spruce" },
  castles: { cs: "Hrad / zřícenina", en: "Castle / ruin", color: "orange" },
  peaks: { cs: "Vrchol", en: "Mountain peak", color: "teal" },
  lakes: { cs: "Ledovcové jezero", en: "Glacial lake", color: "blue" },
  viewpoints: { cs: "Rozhledna", en: "Lookout", color: "cyan" },
  farms: { cs: "Lokální farma", en: "Local farm", color: "amber" },
  breweries: { cs: "Minipivovar", en: "Microbrewery", color: "amber" },
  bakeries: { cs: "Pekárna & jídlo", en: "Bakery & food", color: "amber" },
  crafts: { cs: "Řemeslo & sklo", en: "Craft & glass", color: "violet" },
};

export function AtlasExplorer({ locale, initialGeoJson, stats }: AtlasExplorerProps) {
  const [layerFilter, setLayerFilter] = useState<LayerFilter>("all");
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

  // Client-side instant filtering of all 2,800+ entities (0ms network latency!)
  const filteredGeoJson = useMemo<AtlasGeoJsonCollection | null>(() => {
    if (!initialGeoJson) return null;
    if (layerFilter === "all") return initialGeoJson;

    const features = initialGeoJson.features.filter((f) => {
      const cat = f.properties.category;
      const kind = f.properties.kind;
      if (layerFilter === "vanished-villages") {
        return cat === "vanished-villages" || cat === "vanished_village";
      }
      if (layerFilter === "heritage") {
        return cat === "monuments" || cat === "castles" || cat === "castle_ruin";
      }
      if (layerFilter === "nature") {
        return (
          cat === "peaks" ||
          cat === "mountain_peak" ||
          cat === "lakes" ||
          cat === "glacial_lake" ||
          cat === "viewpoints"
        );
      }
      if (layerFilter === "producers") return kind === "farm" || kind === "craft";
      return true;
    });

    return {
      type: "FeatureCollection",
      totalCount: features.length,
      features,
    };
  }, [initialGeoJson, layerFilter]);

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

  const filterPills: { id: LayerFilter; labelCs: string; labelEn: string; dot: string }[] = [
    {
      id: "all",
      labelCs: `Vše (${(stats?.totalPlaces ?? initialGeoJson?.totalCount ?? 0).toLocaleString("cs-CZ")})`,
      labelEn: `All (${(stats?.totalPlaces ?? initialGeoJson?.totalCount ?? 0).toLocaleString("en-US")})`,
      dot: "#1e5233",
    },
    {
      id: "vanished-villages",
      labelCs: `Zaniklé obce (${stats?.vanishedVillagesCount ?? 492})`,
      labelEn: `Vanished villages (${stats?.vanishedVillagesCount ?? 492})`,
      dot: "#b84a39",
    },
    {
      id: "heritage",
      labelCs: `Památky & hrady (${stats?.monumentsCount ?? 1780})`,
      labelEn: `Monuments & castles (${stats?.monumentsCount ?? 1780})`,
      dot: "#2e6c45",
    },
    {
      id: "nature",
      labelCs: "Vrcholy, jezera & rozhledny",
      labelEn: "Peaks, lakes & lookouts",
      dot: "#1b74a8",
    },
    {
      id: "producers",
      labelCs: `Lokální výrobci (${stats?.farmsAndCraftsCount ?? 460})`,
      labelEn: `Local producers (${stats?.farmsAndCraftsCount ?? 460})`,
      dot: "#d48a10",
    },
  ];

  const selectedSlug = selected ? (locale === "cs" ? selected.slugCs : selected.slugEn) : "";
  const selectedName = selected ? (locale === "cs" ? selected.nameCs : selected.nameEn) : "";
  const selectedMeta = selected ? CATEGORY_LABELS[selected.category] : undefined;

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
            flexWrap: "wrap",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 12,
          }}
        >
          {/* Czech + German Historical Search */}
          <div style={{ position: "relative", flex: "1 1 280px", maxWidth: 420 }}>
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={
                locale === "cs"
                  ? "Hledej místo, německý název (Buchwald), obec nebo QID..."
                  : "Search place, German name (Buchwald), municipality, or QID..."
              }
              aria-label={locale === "cs" ? "Hledat v sémantickém atlasu" : "Search semantic atlas"}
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
                    {locale === "cs" ? "Hledám v grafu..." : "Searching graph..."}
                  </div>
                )}
                {!isSearching && searchHits.length === 0 && (
                  <div style={{ padding: 12, fontSize: 13, color: "#5c7063" }}>
                    {locale === "cs" ? "Nic nenalezeno." : "No entities matched."}
                  </div>
                )}
                {searchHits.map((hit) => {
                  const catInfo = CATEGORY_LABELS[hit.category];
                  return (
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
                        {catInfo ? (locale === "cs" ? catInfo.cs : catInfo.en) : hit.category}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Semantic Layer Pills */}
          <div style={{ display: "flex", flexWrap: "wrap", gap: 6, alignItems: "center" }}>
            {filterPills.map((pill) => {
              const active = layerFilter === pill.id;
              return (
                <button
                  key={pill.id}
                  type="button"
                  onClick={() => setLayerFilter(pill.id)}
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 6,
                    padding: "6px 12px",
                    borderRadius: 999,
                    border: active ? "1px solid #1e5233" : "1px solid #d5e0d8",
                    background: active ? "#1e5233" : "#ffffff",
                    color: active ? "#ffffff" : "#22382b",
                    fontSize: 12.5,
                    fontWeight: 600,
                    cursor: "pointer",
                  }}
                >
                  <span
                    style={{
                      width: 8,
                      height: 8,
                      borderRadius: "50%",
                      background: active ? "#ffffff" : pill.dot,
                    }}
                  />
                  {locale === "cs" ? pill.labelCs : pill.labelEn}
                </button>
              );
            })}
          </div>

          {/* 8-Era Map Layer Selector */}
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <span style={{ fontSize: 12, fontWeight: 700, color: "#4a5f52" }}>
              {locale === "cs" ? "Mapa:" : "Era:"}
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
      </div>

      {/* Main WebGL Clustered Map Canvas */}
      <div style={{ position: "relative" }}>
        <SemanticAtlasMap
          data={filteredGeoJson}
          eraId={eraId}
          locale={locale}
          focusPoint={focusPoint}
          onSelectEntity={(entity) => setSelected(entity)}
          height="calc(100vh - 140px)"
        />

        {/* Floating Quick Jump Bar for Iconic Time-Machine Places */}
        {!selected && (
          <div
            style={{
              position: "absolute",
              top: 14,
              left: 14,
              zIndex: 5,
              maxWidth: 360,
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
                ? `${(filteredGeoJson?.totalCount ?? 0).toLocaleString("cs-CZ")} reálných míst v grafu`
                : `${(filteredGeoJson?.totalCount ?? 0).toLocaleString("en-US")} live entities in graph`}
            </AppTitle>
            <AppText size="xs" c="dimmed" mb={10}>
              {locale === "cs"
                ? "Klikni na libovolný bod na mapě pro detail se Strojem času (1836–2026), sémantickými vazbami z Wikidat a okolními lokálními výrobci."
                : "Click any point to open its 1836–2026 Time Machine, Wikidata semantic graph, and nearby local producers."}
            </AppText>
            <AppGroup gap={6}>
              <Link
                href={`/${locale}/places/${locale === "cs" ? "cerne-jezero" : "black-lake"}`}
                style={{ textDecoration: "none" }}
              >
                <AppBadge color="spruce" variant="light" style={{ cursor: "pointer" }}>
                  Černé jezero
                </AppBadge>
              </Link>
              <Link
                href={`/${locale}/places/${locale === "cs" ? "bucina" : "bucina"}`}
                style={{ textDecoration: "none" }}
              >
                <AppBadge color="red" variant="light" style={{ cursor: "pointer" }}>
                  Bučina (1950s)
                </AppBadge>
              </Link>
              <Link
                href={`/${locale}/places/${locale === "cs" ? "hrad-kasperk" : "kasperk-castle"}`}
                style={{ textDecoration: "none" }}
              >
                <AppBadge color="orange" variant="light" style={{ cursor: "pointer" }}>
                  Hrad Kašperk
                </AppBadge>
              </Link>
            </AppGroup>
          </div>
        )}

        {/* Selected Entity Slide-Over Preview Card */}
        {selected && (
          <div
            style={{
              position: "absolute",
              top: 16,
              right: 16,
              zIndex: 10,
              width: "min(370px, calc(100vw - 32px))",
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
                  <AppBadge color={selectedMeta?.color ?? "spruce"} variant="light">
                    {selectedMeta
                      ? locale === "cs"
                        ? selectedMeta.cs
                        : selectedMeta.en
                      : selected.category}
                  </AppBadge>
                  <button
                    type="button"
                    aria-label={locale === "cs" ? "Zavřít kartu" : "Close preview"}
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
                    {locale === "cs" ? "Historický název:" : "Historical name:"} {selected.nameDe}
                  </AppText>
                )}

                <AppGroup gap={6}>
                  {selected.municipality && (
                    <AppBadge variant="outline" color="gray" size="sm">
                      {selected.municipality}
                    </AppBadge>
                  )}
                  {selected.year && (
                    <AppBadge variant="outline" color="red" size="sm">
                      {selected.year}
                    </AppBadge>
                  )}
                  {selected.elevationM && (
                    <AppBadge variant="outline" color="spruce" size="sm">
                      {selected.elevationM} m n. m.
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

                <AppText size="xs" c="dimmed" mt={4}>
                  {selected.latitude.toFixed(5)}° N, {selected.longitude.toFixed(5)}° E
                </AppText>

                <Link
                  href={`/${locale}/places/${selectedSlug}`}
                  style={{ textDecoration: "none", marginTop: 6 }}
                >
                  <AppButton fullWidth color="spruce">
                    {locale === "cs"
                      ? "Otevřít Stroj času & sémantický graf →"
                      : "Open Time Machine & Semantic Graph →"}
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
