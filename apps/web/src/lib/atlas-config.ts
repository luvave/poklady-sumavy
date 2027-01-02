import type { AtlasCategoryId } from "@/lib/categories";
import type { MapEraId } from "@/lib/map-layers";

/**
 * Centralized, configuration-oriented settings for the Semantic Atlas frontend.
 * Tune default curated categories, quick presets, map viewport, and search behavior here.
 */
export interface AtlasFilterPreset {
  id: string;
  labelCs: string;
  labelEn: string;
  labelDe: string;
  categories: AtlasCategoryId[];
}

export const ATLAS_RESET_EVENT = "poklady:atlas-reset";

export const ATLAS_CONFIG = {
  defaultEraId: "vector-now" as MapEraId,
  defaultViewport: {
    latitude: 49.02,
    longitude: 13.55,
    zoom: 9.8,
  },
  /** Curated default categories selected on initial load so the map is immediately engaging without clutter. */
  defaultCategories: [
    "vanished-villages",
    "farms",
    "bakeries",
    "crafts",
    "castles",
  ] as AtlasCategoryId[],
  presets: [
    {
      id: "curated",
      labelCs: "Nejzajímavější",
      labelEn: "Curated Highlights",
      labelDe: "Highlights",
      categories: ["vanished-villages", "farms", "bakeries", "crafts", "castles"],
    },
    {
      id: "vanished",
      labelCs: "Zaniklá Šumava",
      labelEn: "Vanished Šumava",
      labelDe: "Verschwundener Böhmerwald",
      categories: ["vanished-villages", "sacral"],
    },
    {
      id: "producers",
      labelCs: "Lokální produkty",
      labelEn: "Local Producers",
      labelDe: "Regionale Produkte",
      categories: ["farms", "bakeries", "crafts"],
    },
    {
      id: "nature",
      labelCs: "Příroda & vrcholy",
      labelEn: "Nature & Peaks",
      labelDe: "Natur & Gipfel",
      categories: ["peaks", "lakes", "nature", "viewpoints"],
    },
    {
      id: "all",
      labelCs: "Vše v atlasu",
      labelEn: "All Entities",
      labelDe: "Alle Orte",
      categories: ["all"],
    },
  ] as AtlasFilterPreset[],
  search: {
    minQueryLength: 2,
    debounceMs: 160,
    maxResults: 12,
    focusZoom: 14.5,
  },
  randomPickZoom: 13.5,
} as const;
