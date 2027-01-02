import type { Locale } from "@/lib/i18n";

export type AtlasCategoryId =
  | "all"
  | "vanished-villages"
  | "monuments"
  | "castles"
  | "peaks"
  | "lakes"
  | "viewpoints"
  | "farms"
  | "bakeries"
  | "crafts";

export interface CategoryMeta {
  id: AtlasCategoryId;
  labelCs: string;
  labelEn: string;
  singularCs: string;
  singularEn: string;
  color: string;
  dot: string;
  detailHighlightTitleCs: string;
  detailHighlightTitleEn: string;
  detailHighlightDescCs: string;
  detailHighlightDescEn: string;
}

export const ATLAS_CATEGORIES: readonly CategoryMeta[] = [
  {
    id: "all",
    labelCs: "Vše",
    labelEn: "All",
    singularCs: "Šumavské místo",
    singularEn: "Šumava place",
    color: "spruce",
    dot: "#1e5233",
    detailHighlightTitleCs: "Přehled místa",
    detailHighlightTitleEn: "Place overview",
    detailHighlightDescCs: "Propojené historické a geografické informace ze sémantického webu.",
    detailHighlightDescEn: "Connected historical and geographic information from the semantic web.",
  },
  {
    id: "vanished-villages",
    labelCs: "Zaniklé obce",
    labelEn: "Vanished villages",
    singularCs: "Zaniklá obec",
    singularEn: "Vanished village",
    color: "red",
    dot: "#b84a39",
    detailHighlightTitleCs: "Karta zaniklé obce",
    detailHighlightTitleEn: "Vanished village dossier",
    detailHighlightDescCs:
      "Poválečně vysídlená nebo zaniklá šumavská osada. Ve Stroji času níže uvidíš původní zástavbu z 50. let i 19. století.",
    detailHighlightDescEn:
      "A post-war displaced or vanished Šumava settlement. Use the Time Machine below to see the original buildings from the 1950s and 19th century.",
  },
  {
    id: "monuments",
    labelCs: "Památky NPÚ",
    labelEn: "NPÚ Monuments",
    singularCs: "Kulturní památka NPÚ",
    singularEn: "NPÚ Heritage Monument",
    color: "spruce",
    dot: "#2e6c45",
    detailHighlightTitleCs: "Památková ochrana NPÚ",
    detailHighlightTitleEn: "NPÚ Heritage Protection",
    detailHighlightDescCs:
      "Evidovaná kulturní památka České republiky s přímým napojením na Památkový katalog Národního památkového ústavu.",
    detailHighlightDescEn:
      "Registered Czech cultural monument linked directly to the National Heritage Institute (NPÚ) catalog.",
  },
  {
    id: "castles",
    labelCs: "Hrady & zříceniny",
    labelEn: "Castles & ruins",
    singularCs: "Hrad / zřícenina",
    singularEn: "Castle / ruin",
    color: "orange",
    dot: "#6b3e26",
    detailHighlightTitleCs: "Hradní a šlechtická stopa",
    detailHighlightTitleEn: "Castle & noble heritage",
    detailHighlightDescCs:
      "Historické opevnění nebo hradní zřícenina strážící šumavské obchodní stezky a pohraničí.",
    detailHighlightDescEn:
      "Historic fortification or castle ruin guarding the Šumava trade routes and borderlands.",
  },
  {
    id: "peaks",
    labelCs: "Vrcholy & hory",
    labelEn: "Mountain peaks",
    singularCs: "Šumavský vrchol",
    singularEn: "Mountain peak",
    color: "teal",
    dot: "#0e7c66",
    detailHighlightTitleCs: "Horský profil & podmínky",
    detailHighlightTitleEn: "Mountain profile & conditions",
    detailHighlightDescCs:
      "Významný vrchol Šumavy s aktuálním horským počasím, nadmořskou výškou a Lidar reliéfem terénu.",
    detailHighlightDescEn:
      "Prominent Šumava peak with live mountain weather, elevation data, and Lidar terrain relief.",
  },
  {
    id: "lakes",
    labelCs: "Ledovcová jezera",
    labelEn: "Glacial lakes",
    singularCs: "Ledovcové jezero",
    singularEn: "Glacial lake",
    color: "blue",
    dot: "#1b74a8",
    detailHighlightTitleCs: "Přírodní profil jezera",
    detailHighlightTitleEn: "Glacial lake profile",
    detailHighlightDescCs:
      "Vzácné ledovcové jezero modelované čtvrtohorním ledovcem v přísně chráněné zóně Šumavy.",
    detailHighlightDescEn:
      "Rare Quaternary glacial lake located in the strictly protected core zone of Šumava.",
  },
  {
    id: "viewpoints",
    labelCs: "Rozhledny",
    labelEn: "Lookouts",
    singularCs: "Rozhledna / vyhlídka",
    singularEn: "Lookout / viewpoint",
    color: "cyan",
    dot: "#0b7a99",
    detailHighlightTitleCs: "Vyhlídkový bod",
    detailHighlightTitleEn: "Viewpoint dossier",
    detailHighlightDescCs:
      "Vyhlídka nebo rozhledna s výhledem na šumavské hřebeny — zkontroluj aktuální počasí a vítr v kartě vedle.",
    detailHighlightDescEn:
      "Lookout tower or ridge viewpoint across Šumava — check live mountain weather and wind alongside.",
  },
  {
    id: "farms",
    labelCs: "Farmy",
    labelEn: "Local farms",
    singularCs: "Lokální farma",
    singularEn: "Local farm",
    color: "amber",
    dot: "#d48a10",
    detailHighlightTitleCs: "Nákup přímo od farmáře",
    detailHighlightTitleEn: "Buy direct from the farm",
    detailHighlightDescCs:
      "Regionální farma nebo prodej ze dvora na Šumavě. Zkontroluj otevírací dobu, web výrobce a trasu v Mapy.cz.",
    detailHighlightDescEn:
      "Regional Šumava farm or farm-gate shop. Check opening hours, producer website, and navigation via Mapy.cz.",
  },
  {
    id: "bakeries",
    labelCs: "Pekárny & jídlo",
    labelEn: "Bakeries & food",
    singularCs: "Pekárna & lokální jídlo",
    singularEn: "Bakery & local food",
    color: "yellow",
    dot: "#b87400",
    detailHighlightTitleCs: "Lokální gastronomie & pekařství",
    detailHighlightTitleEn: "Local bakery & food producer",
    detailHighlightDescCs:
      "Regionální pekárna, cukrárna nebo lokální prodejna potravin zmapovaná v OpenStreetMap.",
    detailHighlightDescEn:
      "Regional bakery or local food business mapped in OpenStreetMap across Šumava.",
  },
  {
    id: "crafts",
    labelCs: "Řemesla & pivovary",
    labelEn: "Crafts & breweries",
    singularCs: "Řemeslo / minipivovar",
    singularEn: "Craft / microbrewery",
    color: "violet",
    dot: "#7c4dff",
    detailHighlightTitleCs: "Šumavské řemeslo & tradice",
    detailHighlightTitleEn: "Šumava craft & brewing tradition",
    detailHighlightDescCs: "Tradiční šumavská dílna, sklárna, keramika nebo řemeslný minipivovar.",
    detailHighlightDescEn:
      "Traditional Šumava workshop, glassworks, ceramics studio, or craft microbrewery.",
  },
] as const;

export function normalizeCategoryId(rawCategory: string, kind?: string): AtlasCategoryId {
  const c = rawCategory.trim().toLowerCase();
  if (c === "vanished-villages" || c === "vanished_village") return "vanished-villages";
  if (c === "castles" || c === "castle" || c === "castle_ruin") return "castles";
  if (c === "monuments") return "monuments";
  if (c === "peaks" || c === "peak" || c === "mountain_peak") return "peaks";
  if (c === "lakes" || c === "glacial_lake") return "lakes";
  if (c === "viewpoints") return "viewpoints";
  if (c === "farms" || c === "local_farm") return "farms";
  if (c === "bakeries" || c === "bakery") return "bakeries";
  if (c === "crafts" || c === "glassmaking" || c === "breweries" || c === "brewery")
    return "crafts";
  if (kind === "craft") return "crafts";
  if (kind === "farm") return "farms";
  return "monuments";
}

export function getCategoryMeta(rawCategory: string, kind?: string): CategoryMeta {
  const id = normalizeCategoryId(rawCategory, kind);
  return ATLAS_CATEGORIES.find((cat) => cat.id === id) ?? (ATLAS_CATEGORIES[0] as CategoryMeta);
}

export function getCategorySingularLabel(
  rawCategory: string,
  locale: Locale,
  kind?: string,
): string {
  const meta = getCategoryMeta(rawCategory, kind);
  return locale === "cs" ? meta.singularCs : meta.singularEn;
}

const OSM_TAG_CS: Record<string, string> = {
  butcher: "řeznictví",
  bakery: "pekárna",
  farm: "farma",
  brewery: "pivovar",
  cheese: "sýrárna",
  dairy: "mlékárna",
  greengrocer: "ovoce a zelenina",
  beverages: "nápoje",
  honey: "včelařství a med",
  craft: "řemeslná dílna",
  pottery: "keramika",
  glass: "sklářství",
  carpenter: "truhlářství",
  blacksmith: "kovářství",
  deli: "lahůdky",
  confectionery: "cukrárna",
  pastry: "cukrárna",
  organic: "biopotraviny",
  wine: "vinotéka",
  coffee: "pražírna kávy",
  tea: "čajovna",
  seafood: "rybárna",
  chocolate: "čokoládovna",
  brewery_tap: "pivovarský výčep",
};

export function localizeOpeningHours(raw: string, locale: Locale): string {
  if (!raw) return raw;
  if (locale === "en") {
    return raw
      .replace(/\bMo\b/g, "Mon")
      .replace(/\bTu\b/g, "Tue")
      .replace(/\bWe\b/g, "Wed")
      .replace(/\bTh\b/g, "Thu")
      .replace(/\bFr\b/g, "Fri")
      .replace(/\bSa\b/g, "Sat")
      .replace(/\bSu\b/g, "Sun")
      .replace(/\bPH\b/g, "Holidays");
  }

  return raw
    .replace(/\bDaily\b/gi, "Denně")
    .replace(/\bMo\b/g, "Po")
    .replace(/\bTu\b/g, "Út")
    .replace(/\bWe\b/g, "St")
    .replace(/\bTh\b/g, "Čt")
    .replace(/\bFr\b/g, "Pá")
    .replace(/\bSa\b/g, "So")
    .replace(/\bSu\b/g, "Ne")
    .replace(/\bPH\b/g, "Svátky")
    .replace(/\boff\b/gi, "zavřeno")
    .replace(/\bclosed\b/gi, "zavřeno")
    .replace(/\bby appointment\b/gi, "po domluvě");
}

export function localizeProducerText(raw: string, locale: Locale): string {
  if (!raw || locale !== "cs") return raw;
  let result = localizeOpeningHours(raw, "cs");
  result = result.replace(/\(([a-z_]+)\)/gi, (match, tag: string) => {
    const mapped = OSM_TAG_CS[tag.toLowerCase()];
    return mapped ? `(${mapped})` : match;
  });
  return result;
}
