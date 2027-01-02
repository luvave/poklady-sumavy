"use client";

import type {
  AtlasGeoJsonCollection,
  AtlasGeoJsonProperties,
  AtlasSearchHit,
  StatsResponse,
} from "@poklady/api-client";
import {
  AppBadge,
  AppButton,
  AppCard,
  AppGroup,
  AppLoader,
  AppStack,
  AppText,
  AppTitle,
  UiIcon,
  showErrorToast,
} from "@poklady/ui";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { createBrowserApiClient } from "@/lib/api";
import { ATLAS_CONFIG, ATLAS_RESET_EVENT, type AtlasFilterPreset } from "@/lib/atlas-config";
import { SemanticAtlasMap, type SelectedPinScreenPos } from "@/lib/atlas-map";
import {
  ATLAS_CATEGORIES,
  type AtlasCategoryId,
  getCategoryLabel,
  getCategoryMeta,
  getCategorySingularLabel,
  normalizeCategoryId,
} from "@/lib/categories";
import type { Locale } from "@/lib/i18n";
import { getEraYearLabel, MAP_ERAS, type MapEraId } from "@/lib/map-layers";

interface AtlasExplorerProps {
  locale: Locale;
  initialGeoJson: AtlasGeoJsonCollection | null;
  stats: StatsResponse | null;
}

// Module-level browser cache so returning to /cs or /en via Logo / Back link renders all 33k places in 0ms
let cachedAtlasGeoJson: AtlasGeoJsonCollection | null = null;
let inflightAtlasPromise: Promise<AtlasGeoJsonCollection | null> | null = null;

function sameCategorySelection(a: Set<AtlasCategoryId>, b: AtlasCategoryId[]): boolean {
  if (a.size !== b.length) return false;
  return b.every((id) => a.has(id));
}

export function AtlasExplorer({ locale, initialGeoJson, stats }: AtlasExplorerProps) {
  const [geoJson, setGeoJson] = useState<AtlasGeoJsonCollection | null>(
    () => initialGeoJson ?? cachedAtlasGeoJson,
  );
  const [isLoadingGeoJson, setIsLoadingGeoJson] = useState<boolean>(
    () => !(initialGeoJson ?? cachedAtlasGeoJson),
  );
  const [geoJsonError, setGeoJsonError] = useState<string | null>(null);
  const [reloadNonce, setReloadNonce] = useState(0);
  const [selectedCategories, setSelectedCategories] = useState<Set<AtlasCategoryId>>(
    () => new Set(ATLAS_CONFIG.defaultCategories),
  );
  const [eraId, setEraId] = useState<MapEraId>(ATLAS_CONFIG.defaultEraId);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchOnlyActiveCategories, setSearchOnlyActiveCategories] = useState(false);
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
  const [isMapMaximized, setIsMapMaximized] = useState(false);

  useEffect(() => {
    if (!isMapMaximized) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setIsMapMaximized(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [isMapMaximized]);

  const selectedCoords = useMemo(
    () => (selected ? { latitude: selected.latitude, longitude: selected.longitude } : null),
    [selected],
  );
  const [pinPos, setPinPos] = useState<SelectedPinScreenPos | null>(null);
  const api = useMemo(() => createBrowserApiClient(), []);

  useEffect(() => {
    if (initialGeoJson) {
      cachedAtlasGeoJson = initialGeoJson;
      setGeoJson(initialGeoJson);
      setIsLoadingGeoJson(false);
      return;
    }
    if (cachedAtlasGeoJson) {
      setGeoJson(cachedAtlasGeoJson);
      setIsLoadingGeoJson(false);
      return;
    }

    let cancelled = false;
    setIsLoadingGeoJson(true);
    setGeoJsonError(null);
    if (!inflightAtlasPromise) {
      inflightAtlasPromise = fetch("/api/atlas/geojson", {
        headers: { Accept: "application/json" },
      })
        .then(async (res) => {
          if (!res.ok) throw new Error(`HTTP ${res.status}`);
          return (await res.json()) as AtlasGeoJsonCollection;
        })
        .catch(() => api.getAtlasGeoJson())
        .then((data) => {
          cachedAtlasGeoJson = data;
          return data;
        })
        .catch(() => null)
        .finally(() => {
          inflightAtlasPromise = null;
        });
    }

    void inflightAtlasPromise.then((data) => {
      if (cancelled) return;
      if (data) {
        setGeoJson(data);
        setGeoJsonError(null);
      } else {
        const msg =
          locale === "cs"
            ? "Nepodařilo se načíst mapová data atlasu. Zkuste to prosím znovu."
            : locale === "de"
              ? "Kartendaten des Atlas konnten nicht geladen werden. Bitte erneut versuchen."
              : "Failed to load atlas map data. Please try again.";
        setGeoJsonError(msg);
        showErrorToast(
          msg,
          locale === "cs"
            ? "Chyba načítání atlasu"
            : locale === "de"
              ? "Atlas-Ladefehler"
              : "Atlas loading error",
          "atlas-geojson-error",
        );
      }
      setIsLoadingGeoJson(false);
    });

    return () => {
      cancelled = true;
    };
  }, [api, initialGeoJson, locale, reloadNonce]);

  const resetAtlas = useCallback(() => {
    setSelectedCategories(new Set(ATLAS_CONFIG.defaultCategories));
    setEraId(ATLAS_CONFIG.defaultEraId);
    setSearchQuery("");
    setSearchHits([]);
    setSelected(null);
    setFocusPoint({
      latitude: ATLAS_CONFIG.defaultViewport.latitude,
      longitude: ATLAS_CONFIG.defaultViewport.longitude,
      zoom: ATLAS_CONFIG.defaultViewport.zoom,
    });
  }, []);

  // Listen to logo clicks on the homepage so clicking "Poklady Šumavy" always resets cleanly
  useEffect(() => {
    const handler = () => resetAtlas();
    window.addEventListener(ATLAS_RESET_EVENT, handler);
    return () => window.removeEventListener(ATLAS_RESET_EVENT, handler);
  }, [resetAtlas]);

  const isAllSelected = selectedCategories.has("all");

  // Exact counts computed directly from geoJson so chip counts always match map counts 1:1
  const categoryCounts = useMemo(() => {
    const counts: Record<AtlasCategoryId, number> = {
      all: geoJson?.features.length ?? stats?.totalPlaces ?? 0,
      "vanished-villages": 0,
      monuments: 0,
      castles: 0,
      sacral: 0,
      peaks: 0,
      lakes: 0,
      nature: 0,
      viewpoints: 0,
      technical: 0,
      settlements: 0,
      farms: 0,
      bakeries: 0,
      crafts: 0,
    };
    if (!geoJson) return counts;
    for (const f of geoJson.features) {
      const id = normalizeCategoryId(f.properties.category, f.properties.kind);
      counts[id] = (counts[id] ?? 0) + 1;
    }
    return counts;
  }, [geoJson, stats]);

  const filteredGeoJson = useMemo<AtlasGeoJsonCollection | null>(() => {
    if (!geoJson) return null;
    if (isAllSelected) return geoJson;

    const features = geoJson.features.filter((f) =>
      selectedCategories.has(normalizeCategoryId(f.properties.category, f.properties.kind)),
    );

    return {
      type: "FeatureCollection",
      totalCount: features.length,
      features,
    };
  }, [geoJson, isAllSelected, selectedCategories]);

  const toggleCategory = useCallback((catId: AtlasCategoryId) => {
    setSelectedCategories((prev) => {
      if (catId === "all") {
        return new Set<AtlasCategoryId>(["all"]);
      }

      const next = new Set(prev);
      next.delete("all");

      if (next.has(catId)) {
        next.delete(catId);
        // Never leave the map empty — fall back to curated defaults if the last chip is turned off
        if (next.size === 0) {
          return new Set(ATLAS_CONFIG.defaultCategories);
        }
      } else {
        next.add(catId);
      }
      return next;
    });
  }, []);

  const applyPreset = useCallback((preset: AtlasFilterPreset) => {
    setSelectedCategories(new Set(preset.categories));
  }, []);

  // Instant local matches + debounced backend semantic search merged & deduplicated
  const localMatches = useMemo<AtlasSearchHit[]>(() => {
    const trimmed = searchQuery.trim().toLowerCase();
    if (!geoJson || trimmed.length < ATLAS_CONFIG.search.minQueryLength) {
      return [];
    }

    const out: AtlasSearchHit[] = [];
    for (const f of geoJson.features) {
      const p = f.properties;
      const catId = normalizeCategoryId(p.category, p.kind);
      if (searchOnlyActiveCategories && !isAllSelected && !selectedCategories.has(catId)) {
        continue;
      }

      const hay = `${p.nameCs} ${p.nameEn} ${p.nameDe ?? ""} ${p.municipality ?? ""}`.toLowerCase();
      if (!hay.includes(trimmed)) continue;

      const [lon, lat] = f.geometry.coordinates;
      if (typeof lat !== "number" || typeof lon !== "number") continue;

      out.push({
        slugCs: p.slugCs,
        slugEn: p.slugEn,
        nameCs: p.nameCs,
        nameEn: p.nameEn,
        nameDe: p.nameDe,
        kind: p.kind,
        category: p.category,
        municipality: p.municipality,
        year: p.year,
        latitude: lat,
        longitude: lon,
        wikidataQid: p.hasWikidata ? "Q" : null,
        npuId: p.hasNpu ? "NPU" : null,
      });

      if (out.length >= ATLAS_CONFIG.search.maxResults) break;
    }

    return out;
  }, [geoJson, searchQuery, searchOnlyActiveCategories, isAllSelected, selectedCategories]);

  useEffect(() => {
    const trimmed = searchQuery.trim();
    if (trimmed.length < ATLAS_CONFIG.search.minQueryLength) {
      setSearchHits([]);
      return;
    }

    const timer = setTimeout(() => {
      setIsSearching(true);
      api
        .searchAtlas({ q: trimmed, limit: ATLAS_CONFIG.search.maxResults })
        .then((hits) => setSearchHits(hits))
        .catch(() => setSearchHits([]))
        .finally(() => setIsSearching(false));
    }, ATLAS_CONFIG.search.debounceMs);

    return () => clearTimeout(timer);
  }, [searchQuery, api]);

  const combinedSearchHits = useMemo(() => {
    const seen = new Set<string>();
    const merged: AtlasSearchHit[] = [];
    for (const hit of [...searchHits, ...localMatches]) {
      const catId = normalizeCategoryId(hit.category, hit.kind);
      if (searchOnlyActiveCategories && !isAllSelected && !selectedCategories.has(catId)) {
        continue;
      }
      if (seen.has(hit.slugCs)) continue;
      seen.add(hit.slugCs);
      merged.push(hit);
      if (merged.length >= ATLAS_CONFIG.search.maxResults) break;
    }
    return merged;
  }, [searchHits, localMatches, searchOnlyActiveCategories, isAllSelected, selectedCategories]);

  const selectedSlug = selected ? (locale === "cs" ? selected.slugCs : selected.slugEn) : "";
  const selectedName = selected ? (locale === "cs" ? selected.nameCs : selected.nameEn) : "";
  const selectedMeta = selected ? getCategoryMeta(selected.category, selected.kind) : null;
  const isSelectedProducer = selected?.kind === "farm" || selected?.kind === "craft";

  return (
    <div
      style={{
        position: "relative",
        width: "100%",
        background: "#f4f7f5",
        padding: "16px 20px 28px",
      }}
    >
      <div
        style={{
          maxWidth: 1440,
          margin: "0 auto",
          display: "flex",
          flexDirection: "column",
          gap: 14,
        }}
      >
        {/* Top Filter Control Card — aligned 1:1 with the map below */}
        <div
          style={{
            background: "#ffffff",
            border: "1px solid #d5e0d8",
            borderRadius: 16,
            padding: "14px 18px",
            boxShadow: "0 4px 16px rgba(15, 36, 24, 0.04)",
          }}
        >
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              gap: 10,
            }}
          >
            {/* Row 1: Smarter Search + Quick Actions + Map Era Switcher */}
            <div
              style={{
                display: "flex",
                flexWrap: "wrap",
                alignItems: "center",
                justifyContent: "space-between",
                gap: 12,
              }}
            >
              <div style={{ position: "relative", flex: "1 1 320px", maxWidth: 520 }}>
                <div style={{ position: "relative", display: "flex", alignItems: "center" }}>
                  <input
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Escape") {
                        setSearchQuery("");
                        setSearchHits([]);
                      }
                    }}
                    placeholder={
                      locale === "cs"
                        ? "Hledej místo, německý název (Buchwald), obec, pekárnu, pivovar..."
                        : locale === "de"
                          ? "Ort, deutschen Namen (Buchwald), Gemeinde, Bäckerei, Brauerei suchen..."
                          : "Search place, German name (Buchwald), municipality, bakery, brewery..."
                    }
                    aria-label={
                      locale === "cs"
                        ? "Hledat v sémantickém atlasu"
                        : locale === "de"
                          ? "Im semantischen Atlas suchen"
                          : "Search semantic atlas"
                    }
                    style={{
                      width: "100%",
                      padding: "9px 34px 9px 14px",
                      borderRadius: 10,
                      border: "1px solid #cbd7cf",
                      fontSize: 14,
                      background: "#f9fbfa",
                      color: "#15261c",
                      outline: "none",
                    }}
                  />
                  {searchQuery.length > 0 && (
                    <button
                      type="button"
                      aria-label={
                        locale === "cs"
                          ? "Vymazat hledání"
                          : locale === "de"
                            ? "Suche leeren"
                            : "Clear search"
                      }
                      onClick={() => {
                        setSearchQuery("");
                        setSearchHits([]);
                      }}
                      style={{
                        position: "absolute",
                        right: 10,
                        border: "none",
                        background: "transparent",
                        color: "#5c7063",
                        fontSize: 16,
                        cursor: "pointer",
                        lineHeight: 1,
                      }}
                    >
                      ×
                    </button>
                  )}
                </div>

                {searchQuery.trim().length >= ATLAS_CONFIG.search.minQueryLength && (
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
                      maxHeight: 380,
                      overflowY: "auto",
                    }}
                  >
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        padding: "8px 14px",
                        borderBottom: "1px solid #eef3ef",
                        background: "#f8fbf9",
                        fontSize: 12,
                        color: "#4a5f52",
                      }}
                    >
                      <span>
                        {isSearching && combinedSearchHits.length === 0
                          ? locale === "cs"
                            ? "Hledám v sémantickém grafu..."
                            : locale === "de"
                              ? "Suche im semantischen Graph..."
                              : "Searching semantic graph..."
                          : locale === "cs"
                            ? `Nalezeno ${combinedSearchHits.length} výsledků`
                            : locale === "de"
                              ? `${combinedSearchHits.length} Treffer`
                              : `${combinedSearchHits.length} matches`}
                      </span>
                      <label
                        style={{
                          display: "inline-flex",
                          alignItems: "center",
                          gap: 5,
                          cursor: "pointer",
                          fontWeight: 600,
                        }}
                      >
                        <input
                          type="checkbox"
                          checked={searchOnlyActiveCategories}
                          onChange={(e) => setSearchOnlyActiveCategories(e.target.checked)}
                        />
                        {locale === "cs"
                          ? "Jen vybrané kategorie"
                          : locale === "de"
                            ? "Nur aktive Kategorien"
                            : "Active categories only"}
                      </label>
                    </div>

                    {!isSearching && combinedSearchHits.length === 0 && (
                      <div style={{ padding: 14, fontSize: 13, color: "#5c7063" }}>
                        {locale === "cs"
                          ? "Nic nenalezeno. Zkus kratší výraz nebo vypni filtr aktivních kategorií."
                          : locale === "de"
                            ? "Keine Treffer. Versuche einen kürzeren Begriff oder deaktiviere den Kategoriefilter."
                            : "No entities matched. Try a shorter query or search all categories."}
                      </div>
                    )}

                    {combinedSearchHits.map((hit) => (
                      <button
                        key={hit.slugCs}
                        type="button"
                        onClick={() => {
                          const hitCat = normalizeCategoryId(hit.category, hit.kind);
                          if (!isAllSelected && !selectedCategories.has(hitCat)) {
                            setSelectedCategories((prev) => {
                              const next = new Set(prev);
                              next.add(hitCat);
                              return next;
                            });
                          }
                          setFocusPoint({
                            latitude: hit.latitude,
                            longitude: hit.longitude,
                            zoom: ATLAS_CONFIG.search.focusZoom,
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

              <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                <button
                  type="button"
                  className="poklady-hover-chip"
                  onClick={() => {
                    const pool = filteredGeoJson?.features ?? geoJson?.features ?? [];
                    if (pool.length === 0) return;
                    const pick = pool[Math.floor(Math.random() * pool.length)];
                    if (!pick) return;
                    const [lon, lat] = pick.geometry.coordinates;
                    if (typeof lat !== "number" || typeof lon !== "number") return;
                    setFocusPoint({
                      latitude: lat,
                      longitude: lon,
                      zoom: ATLAS_CONFIG.randomPickZoom,
                    });
                    setSelected({ ...pick.properties, latitude: lat, longitude: lon });
                  }}
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 6,
                    padding: "7px 14px",
                    borderRadius: 9,
                    border: "1px solid #b45d18",
                    background: "linear-gradient(135deg, #c96f21 0%, #a85513 100%)",
                    boxShadow: "0 2px 8px rgba(168, 85, 19, 0.24)",
                    fontSize: 12.5,
                    fontWeight: 700,
                    color: "#ffffff",
                    cursor: "pointer",
                  }}
                >
                  <UiIcon name="shuffle" size={14} />
                  {locale === "cs"
                    ? "Náhodný poklad"
                    : locale === "de"
                      ? "Zufälliger Schatz"
                      : "Random treasure"}
                </button>
                <div
                  aria-hidden="true"
                  style={{ width: 1, height: 22, background: "#dce6df", margin: "0 2px" }}
                />
                <span
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 5,
                    fontSize: 12.5,
                    fontWeight: 700,
                    color: "#4a5f52",
                  }}
                >
                  <UiIcon name="layers" size={14} />
                  {locale === "cs"
                    ? "Mapová vrstva:"
                    : locale === "de"
                      ? "Kartenebene:"
                      : "Map layer:"}
                </span>
                <select
                  aria-label={
                    locale === "cs"
                      ? "Vybrat mapové období"
                      : locale === "de"
                        ? "Kartenepoche wählen"
                        : "Select map era"
                  }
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
                      {getEraYearLabel(era, locale)} — {locale === "cs" ? era.nameCs : era.nameEn}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Divider between Search/Actions and Quick Presets */}
            <div style={{ height: 1, background: "#e5eee8", width: "100%" }} />

            {/* Row 2: Quick Curated Presets */}
            <div style={{ display: "flex", flexWrap: "wrap", gap: 6, alignItems: "center" }}>
              <span
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 5,
                  fontSize: 11.5,
                  fontWeight: 700,
                  color: "#5c7063",
                  marginRight: 4,
                }}
              >
                <UiIcon name="compass" size={13} />
                {locale === "cs"
                  ? "Rychlý výběr:"
                  : locale === "de"
                    ? "Schnellauswahl:"
                    : "Quick presets:"}
              </span>
              {ATLAS_CONFIG.presets.map((preset) => {
                const active = sameCategorySelection(selectedCategories, preset.categories);
                return (
                  <button
                    key={preset.id}
                    type="button"
                    className="poklady-hover-chip"
                    onClick={() => applyPreset(preset)}
                    style={{
                      padding: "5px 11px",
                      borderRadius: 7,
                      border: active ? "1px solid #1e5233" : "1px solid #dce6df",
                      background: active ? "#e8f3ec" : "#f8fbf9",
                      color: active ? "#144026" : "#3a4f42",
                      fontSize: 11.5,
                      fontWeight: active ? 700 : 600,
                      cursor: "pointer",
                    }}
                  >
                    {locale === "cs"
                      ? preset.labelCs
                      : locale === "de"
                        ? preset.labelDe
                        : preset.labelEn}
                  </button>
                );
              })}
              <span
                style={{
                  fontSize: 11.5,
                  color: "#687b6f",
                  marginLeft: "auto",
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 6,
                }}
              >
                {isLoadingGeoJson ? (
                  <>
                    <AppLoader size="xs" color="spruce" />
                    {locale === "cs"
                      ? "Načítám místa a vrstvy…"
                      : locale === "de"
                        ? "Lade Orte und Ebenen…"
                        : "Loading places & layers…"}
                  </>
                ) : locale === "cs" ? (
                  `Zobrazeno ${(filteredGeoJson?.totalCount ?? 0).toLocaleString("cs-CZ")} z ${categoryCounts.all.toLocaleString("cs-CZ")} míst · kliknutím zapínej/vypínej vrstvy`
                ) : locale === "de" ? (
                  `${(filteredGeoJson?.totalCount ?? 0).toLocaleString("de-DE")} von ${categoryCounts.all.toLocaleString("de-DE")} Orten · Chips zum Umschalten klicken`
                ) : (
                  `Showing ${(filteredGeoJson?.totalCount ?? 0).toLocaleString("en-US")} of ${categoryCounts.all.toLocaleString("en-US")} places · click chips to toggle`
                )}
              </span>
            </div>

            {/* Divider between Quick Presets and Category Filters */}
            <div style={{ height: 1, background: "#e5eee8", width: "100%" }} />

            {/* Row 3: Multi-Select Category Chips with exact live counts */}
            <div style={{ display: "flex", flexWrap: "wrap", gap: 7, alignItems: "center" }}>
              {isLoadingGeoJson && !geoJson
                ? Array.from({ length: 10 }).map((_, idx) => (
                    <span
                      key={idx}
                      aria-hidden="true"
                      className="poklady-img-skeleton"
                      style={{
                        display: "inline-block",
                        width: 96 + (idx % 4) * 20,
                        height: 30,
                        borderRadius: 999,
                      }}
                    />
                  ))
                : ATLAS_CATEGORIES.map((cat) => {
                    const count = categoryCounts[cat.id] ?? 0;
                    if (cat.id !== "all" && count === 0) return null;
                    const active =
                      cat.id === "all" ? isAllSelected : selectedCategories.has(cat.id);
                    return (
                      <button
                        key={cat.id}
                        type="button"
                        aria-pressed={active}
                        className="poklady-hover-chip"
                        onClick={() => toggleCategory(cat.id)}
                        style={{
                          display: "inline-flex",
                          alignItems: "center",
                          gap: 6,
                          padding: "6px 12px",
                          borderRadius: 999,
                          border: active ? "1px solid #1e5233" : "1px solid #d5e0d8",
                          background: active ? "#1e5233" : "#ffffff",
                          color: active ? "#ffffff" : "#22382b",
                          fontSize: 12,
                          fontWeight: 600,
                          cursor: "pointer",
                          transition:
                            "background 120ms ease, color 120ms ease, transform 120ms ease",
                        }}
                      >
                        <UiIcon
                          name={cat.icon}
                          size={13}
                          style={{ color: active ? "#ffffff" : cat.dot }}
                        />
                        {getCategoryLabel(cat, locale)} (
                        {count.toLocaleString(
                          locale === "cs" ? "cs-CZ" : locale === "de" ? "de-DE" : "en-US",
                        )}
                        )
                      </button>
                    );
                  })}
            </div>
          </div>
        </div>

        {/* Main WebGL Clustered Map Canvas (aligned 1:1 with filter card above, expandable to fullscreen) */}
        <div
          style={
            isMapMaximized
              ? {
                  position: "fixed",
                  inset: 0,
                  zIndex: 450,
                  background: "#eef3ef",
                }
              : {
                  width: "100%",
                }
          }
        >
          <div
            style={
              isMapMaximized
                ? {
                    position: "relative",
                    width: "100%",
                    height: "100dvh",
                  }
                : {
                    position: "relative",
                    borderRadius: 16,
                    overflow: "hidden",
                    border: "1px solid #d5e0d8",
                    boxShadow: "0 12px 32px rgba(15, 36, 24, 0.08)",
                    background: "#eef3ef",
                  }
            }
          >
            <SemanticAtlasMap
              data={filteredGeoJson}
              eraId={eraId}
              locale={locale}
              focusPoint={focusPoint}
              selectedCoords={selectedCoords}
              onPinPositionChange={setPinPos}
              onSelectEntity={(entity) => setSelected(entity)}
              height={isMapMaximized ? "100dvh" : "clamp(420px, 56vh, 580px)"}
            />

            {/* Full-map loading overlay while atlas data initializes */}
            {isLoadingGeoJson && (
              <div
                aria-live="polite"
                style={{
                  position: "absolute",
                  inset: 0,
                  zIndex: 25,
                  background: "rgba(244, 248, 245, 0.78)",
                  backdropFilter: "blur(4px)",
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: 12,
                  pointerEvents: "none",
                }}
              >
                <div
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 12,
                    padding: "12px 20px",
                    borderRadius: 999,
                    background: "#ffffff",
                    border: "1px solid #d5e0d8",
                    boxShadow: "0 10px 28px rgba(15, 36, 24, 0.12)",
                  }}
                >
                  <AppLoader size="sm" color="spruce" />
                  <span style={{ fontSize: 13.5, fontWeight: 600, color: "#1d3528" }}>
                    {locale === "cs"
                      ? "Načítám mapu a body Šumavy…"
                      : locale === "de"
                        ? "Lade Karte und Orte im Böhmerwald…"
                        : "Loading Šumava map & places…"}
                  </span>
                </div>
              </div>
            )}

            {/* Maximize / Restore Map Toggle */}
            <button
              type="button"
              onClick={() => setIsMapMaximized((prev) => !prev)}
              aria-label={
                isMapMaximized
                  ? locale === "cs"
                    ? "Zmenšit mapu"
                    : locale === "de"
                      ? "Vollbild beenden"
                      : "Exit fullscreen map"
                  : locale === "cs"
                    ? "Maximalizovat mapu"
                    : locale === "de"
                      ? "Karte vergrößern"
                      : "Maximize map"
              }
              style={{
                position: "absolute",
                top: 14,
                ...(selected ? { left: 14 } : { right: 14 }),
                zIndex: 25,
                display: "inline-flex",
                alignItems: "center",
                gap: 6,
                padding: "7px 12px",
                minHeight: 34,
                borderRadius: 8,
                border: "1px solid #cbd7cf",
                background: "rgba(255, 255, 255, 0.96)",
                backdropFilter: "blur(6px)",
                boxShadow: "0 4px 12px rgba(15, 36, 24, 0.12)",
                color: "#15261c",
                fontSize: 12.5,
                fontWeight: 600,
                cursor: "pointer",
              }}
            >
              <svg
                width="14"
                height="14"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                {isMapMaximized ? (
                  <path d="M8 3v3a2 2 0 0 1-2 2H3m18 0h-3a2 2 0 0 1-2-2V3m0 18v-3a2 2 0 0 1 2-2h3M3 16h3a2 2 0 0 1 2 2v3" />
                ) : (
                  <path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7" />
                )}
              </svg>
              {isMapMaximized
                ? locale === "cs"
                  ? "Zmenšit (Esc)"
                  : locale === "de"
                    ? "Verkleinern (Esc)"
                    : "Exit fullscreen"
                : locale === "cs"
                  ? "Maximalizovat"
                  : locale === "de"
                    ? "Vollbild"
                    : "Maximize"}
            </button>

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
                <AppGroup gap="xs" align="center" mb={4}>
                  {isLoadingGeoJson ? <AppLoader size={12} color="spruce" /> : null}
                  <AppText size="xs" fw={700} c="spruce" tt="uppercase">
                    {locale === "cs"
                      ? "Atlas Šumavy"
                      : locale === "de"
                        ? "Böhmerwald-Atlas"
                        : "Šumava Atlas"}
                  </AppText>
                </AppGroup>
                {geoJsonError ? (
                  <AppGroup gap="xs" mt={6} mb={6}>
                    <AppText size="xs" c="red">
                      {geoJsonError}
                    </AppText>
                    <AppButton
                      size="xs"
                      variant="light"
                      color="red"
                      onClick={() => setReloadNonce((n) => n + 1)}
                    >
                      {locale === "cs" ? "Zkusit znovu" : "Retry"}
                    </AppButton>
                  </AppGroup>
                ) : null}
                <AppTitle order={2} fz={20} mb={6}>
                  {isLoadingGeoJson
                    ? locale === "cs"
                      ? "Načítám šumavský atlas..."
                      : "Loading Šumava atlas..."
                    : locale === "cs"
                      ? `${(filteredGeoJson?.totalCount ?? 0).toLocaleString("cs-CZ")} vybraných míst`
                      : `${(filteredGeoJson?.totalCount ?? 0).toLocaleString("en-US")} selected places`}
                </AppTitle>
                <AppText size="xs" c="dimmed" mb={10}>
                  {locale === "cs"
                    ? "Výchozí pohled zvýrazňuje nejzajímavější vrstvy (zaniklé obce, lokální výrobce a hrady). Další vrstvy zapneš kliknutím na štítky nahoře."
                    : "Default view highlights the most intriguing layers (vanished villages, local producers, and castles). Toggle any additional category chips above."}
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

            {/* Pin-Anchored Preview Card with Pointer Arrow (Desktop) / Safe Bottom Sheet (Mobile) */}
            {selected &&
              selectedMeta &&
              (() => {
                const isMobileMap = !pinPos || pinPos.width < 640;
                const cardW = 340;
                const halfW = cardW / 2;
                const clampedLeft = pinPos
                  ? Math.max(halfW + 12, Math.min(pinPos.width - halfW - 12, pinPos.x))
                  : 200;
                const placeBelow = pinPos ? pinPos.y < 270 : false;
                const arrowOffset = pinPos
                  ? Math.max(-halfW + 24, Math.min(halfW - 24, pinPos.x - clampedLeft))
                  : 0;

                const containerStyle: React.CSSProperties = isMobileMap
                  ? {
                      position: "absolute",
                      left: 10,
                      right: 10,
                      bottom: 10,
                      zIndex: 15,
                    }
                  : {
                      position: "absolute",
                      left: clampedLeft,
                      top: placeBelow
                        ? Math.min(pinPos.height - 20, pinPos.y + 18)
                        : Math.max(12, pinPos.y - 16),
                      transform: placeBelow ? "translate(-50%, 0)" : "translate(-50%, -100%)",
                      width: cardW,
                      zIndex: 15,
                    };

                return (
                  <div style={containerStyle}>
                    <div style={{ position: "relative" }}>
                      {/* Pointer Arrow toward the clicked pin on desktop */}
                      {!isMobileMap && (
                        <div
                          aria-hidden="true"
                          style={{
                            position: "absolute",
                            left: `calc(50% + ${arrowOffset}px)`,
                            ...(placeBelow ? { top: -7 } : { bottom: -7 }),
                            width: 14,
                            height: 14,
                            background: "rgba(255, 255, 255, 0.98)",
                            borderLeft: placeBelow ? "1px solid #d5e0d8" : "none",
                            borderTop: placeBelow ? "1px solid #d5e0d8" : "none",
                            borderRight: placeBelow ? "none" : "1px solid #d5e0d8",
                            borderBottom: placeBelow ? "none" : "1px solid #d5e0d8",
                            transform: "translateX(-50%) rotate(45deg)",
                            zIndex: 1,
                          }}
                        />
                      )}
                      <AppCard
                        p="md"
                        shadow="lg"
                        style={{
                          position: "relative",
                          zIndex: 2,
                          background: "rgba(255, 255, 255, 0.98)",
                          backdropFilter: "blur(10px)",
                          border: "1px solid #d5e0d8",
                        }}
                      >
                        <AppStack gap={8}>
                          <AppGroup justify="space-between" align="flex-start" wrap="nowrap">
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
                                padding: "2px 6px",
                              }}
                            >
                              ×
                            </button>
                          </AppGroup>

                          <AppTitle order={3} fz={19} lh={1.2}>
                            {selectedName}
                          </AppTitle>

                          {selected.nameDe && selected.nameDe !== selectedName && (
                            <AppText size="xs" c="dimmed" fs="italic">
                              {locale === "cs" ? "Historický název:" : "Historical name:"}{" "}
                              {selected.nameDe}
                            </AppText>
                          )}

                          <AppGroup gap={6}>
                            {selected.municipality && (
                              <AppBadge variant="outline" color="gray" size="xs">
                                {selected.municipality}
                              </AppBadge>
                            )}
                            {selected.year && (
                              <AppBadge variant="outline" color="red" size="xs">
                                {selected.year}
                              </AppBadge>
                            )}
                            {selected.elevationM && (
                              <AppBadge variant="outline" color="teal" size="xs">
                                {selected.elevationM} {locale === "cs" ? "m n. m." : "m a.s.l."}
                              </AppBadge>
                            )}
                            {selected.hasNpu && (
                              <AppBadge variant="dot" color="orange" size="xs">
                                NPÚ
                              </AppBadge>
                            )}
                          </AppGroup>

                          <AppGroup gap={8} mt={4} wrap="nowrap">
                            <Link
                              href={`/${locale}/places/${selectedSlug}`}
                              prefetch={true}
                              style={{
                                flex: 1,
                                display: "inline-flex",
                                alignItems: "center",
                                justifyContent: "center",
                                gap: 6,
                                padding: "9px 12px",
                                borderRadius: 8,
                                background: isSelectedProducer ? "#c97a00" : "#1f5a3f",
                                color: "#ffffff",
                                fontWeight: 600,
                                fontSize: 13,
                                textDecoration: "none",
                              }}
                            >
                              <span>
                                {isSelectedProducer
                                  ? locale === "cs"
                                    ? "Otevřít profil"
                                    : locale === "de"
                                      ? "Profil öffnen"
                                      : "Open profile"
                                  : locale === "cs"
                                    ? "Otevřít detail & Stroj času"
                                    : locale === "de"
                                      ? "Detail & Zeitmaschine"
                                      : "Open detail & Time Machine"}
                              </span>
                              <UiIcon name="arrowRight" size={14} />
                            </Link>
                            <a
                              href={`https://mapy.cz/turisticka?x=${selected.longitude}&y=${selected.latitude}&z=15&source=coor&id=${selected.longitude}%2C${selected.latitude}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              title="Mapy.cz"
                              aria-label="Mapy.cz"
                              style={{
                                display: "inline-flex",
                                alignItems: "center",
                                justifyContent: "center",
                                gap: 4,
                                padding: "9px 10px",
                                borderRadius: 8,
                                border: "1px solid #d5e0d8",
                                background: "#f7faf8",
                                color: "#1f5a3f",
                                fontWeight: 600,
                                fontSize: 12,
                                textDecoration: "none",
                                flexShrink: 0,
                              }}
                            >
                              <UiIcon name="mapyCz" size={15} />
                              <span>Mapy.cz</span>
                            </a>
                          </AppGroup>
                        </AppStack>
                      </AppCard>
                    </div>
                  </div>
                );
              })()}
          </div>
        </div>
      </div>
    </div>
  );
}
