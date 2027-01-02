import type { UiIconName } from "@poklady/ui";
import type { Locale } from "@/lib/i18n";

export type AtlasCategoryId =
  | "all"
  | "vanished-villages"
  | "monuments"
  | "castles"
  | "sacral"
  | "peaks"
  | "lakes"
  | "nature"
  | "viewpoints"
  | "technical"
  | "settlements"
  | "farms"
  | "bakeries"
  | "crafts";

export interface CategoryMeta {
  id: AtlasCategoryId;
  icon: UiIconName;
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
    icon: "compass",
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
    icon: "history",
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
    icon: "shield",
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
    icon: "castle",
    labelCs: "Hrady & zámky",
    labelEn: "Castles & chateaux",
    singularCs: "Hrad / zámek",
    singularEn: "Castle / chateau",
    color: "orange",
    dot: "#6b3e26",
    detailHighlightTitleCs: "Hradní a šlechtická stopa",
    detailHighlightTitleEn: "Castle & noble heritage",
    detailHighlightDescCs:
      "Historické opevnění, zámek nebo zřícenina strážící šumavské obchodní stezky a pohraničí.",
    detailHighlightDescEn:
      "Historic fortification, chateau, or castle ruin guarding the Šumava trade routes and borderlands.",
  },
  {
    id: "sacral",
    icon: "church",
    labelCs: "Sakrální památky",
    labelEn: "Sacral heritage",
    singularCs: "Kostel / kaple / kříž",
    singularEn: "Church / chapel / shrine",
    color: "grape",
    dot: "#6a4c93",
    detailHighlightTitleCs: "Sakrální architektura Šumavy",
    detailHighlightTitleEn: "Šumava sacral architecture",
    detailHighlightDescCs:
      "Kostel, poutní kaple, boží muka nebo historický kříž tvořící duchovní a krajinotvornou paměť Šumavy.",
    detailHighlightDescEn:
      "Church, pilgrimage chapel, wayside shrine, or historic cross shaping the cultural landscape of Šumava.",
  },
  {
    id: "peaks",
    icon: "mountain",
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
    icon: "waves",
    labelCs: "Jezera & vody",
    labelEn: "Lakes & waters",
    singularCs: "Jezero / vodní plocha",
    singularEn: "Lake / water body",
    color: "blue",
    dot: "#1b74a8",
    detailHighlightTitleCs: "Přírodní profil vody",
    detailHighlightTitleEn: "Water & lake profile",
    detailHighlightDescCs:
      "Ledovcové jezero, rybník, rašelinné jezírko nebo historická vodní plocha šumavského povodí.",
    detailHighlightDescEn:
      "Glacial lake, pond, peat tarn, or historic water body in the Šumava watershed.",
  },
  {
    id: "nature",
    icon: "trees",
    labelCs: "Příroda & chráněná území",
    labelEn: "Nature & reserves",
    singularCs: "Přírodní lokalita",
    singularEn: "Natural site",
    color: "green",
    dot: "#2d8a4e",
    detailHighlightTitleCs: "Přírodní dědictví Šumavy",
    detailHighlightTitleEn: "Šumava natural heritage",
    detailHighlightDescCs:
      "Přírodní rezervace, památný strom, rašeliniště, prales nebo geologická lokalita Národního parku a CHKO Šumava.",
    detailHighlightDescEn:
      "Nature reserve, protected monument tree, peat bog, old-growth forest, or geological landmark of Šumava.",
  },
  {
    id: "viewpoints",
    icon: "eye",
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
    id: "technical",
    icon: "factory",
    labelCs: "Technické památky",
    labelEn: "Technical heritage",
    singularCs: "Technická památka",
    singularEn: "Technical landmark",
    color: "gray",
    dot: "#546e7a",
    detailHighlightTitleCs: "Technické a hospodářské dědictví",
    detailHighlightTitleEn: "Technical & industrial heritage",
    detailHighlightDescCs:
      "Historický most, plavební kanál, mlýn, sklárna, nádraží nebo technické dílo spjaté se šumavským řemeslem.",
    detailHighlightDescEn:
      "Historic bridge, timber-floating canal, mill, glassworks, railway station, or engineering landmark.",
  },
  {
    id: "settlements",
    icon: "home",
    labelCs: "Obce & osady",
    labelEn: "Villages & towns",
    singularCs: "Obec / osada",
    singularEn: "Village / settlement",
    color: "indigo",
    dot: "#3f51b5",
    detailHighlightTitleCs: "Šumavské sídlo v čase",
    detailHighlightTitleEn: "Šumava settlement through time",
    detailHighlightDescCs:
      "Obec, město nebo horská osada se zachyceným vývojem zástavby na mapách z 19. století, 50. let i dneška.",
    detailHighlightDescEn:
      "Town, village, or mountain hamlet whose growth is visible across 19th-century, 1950s, and modern maps.",
  },
  {
    id: "farms",
    icon: "wheat",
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
    icon: "store",
    labelCs: "Pekárny & jídlo",
    labelEn: "Bakeries & food",
    singularCs: "Pekárna & lokální jídlo",
    singularEn: "Bakery & local food",
    color: "yellow",
    dot: "#b87400",
    detailHighlightTitleCs: "Lokální gastronomie & pekařství",
    detailHighlightTitleEn: "Local bakery & food producer",
    detailHighlightDescCs:
      "Regionální pekárna, řeznictví, cukrárna nebo lokální prodejna potravin zmapovaná v OpenStreetMap.",
    detailHighlightDescEn:
      "Regional bakery, butcher, or local food producer mapped in OpenStreetMap across Šumava.",
  },
  {
    id: "crafts",
    icon: "hammer",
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
  if (c === "sacral") return "sacral";
  if (c === "nature") return "nature";
  if (c === "technical") return "technical";
  if (c === "settlements") return "settlements";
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

const CATEGORY_LABEL_DE: Record<AtlasCategoryId, { label: string; singular: string }> = {
  all: { label: "Alle", singular: "Ort im Böhmerwald" },
  "vanished-villages": { label: "Verschwundene Dörfer", singular: "Verschwundenes Dorf" },
  monuments: { label: "Denkmäler NPÚ", singular: "Kulturdenkmal NPÚ" },
  castles: { label: "Burgen & Schlösser", singular: "Burg / Schloss" },
  sacral: { label: "Sakralbauten", singular: "Kirche / Kapelle" },
  peaks: { label: "Gipfel & Berge", singular: "Berggipfel" },
  lakes: { label: "Seen & Gewässer", singular: "See / Gewässer" },
  nature: { label: "Natur & Schutzgebiete", singular: "Naturdenkmal" },
  viewpoints: { label: "Aussichtstürme", singular: "Aussichtspunkt" },
  technical: { label: "Technische Denkmäler", singular: "Technisches Denkmal" },
  settlements: { label: "Orte & Siedlungen", singular: "Ort / Siedlung" },
  farms: { label: "Bauernhöfe", singular: "Regionaler Hof" },
  bakeries: { label: "Bäckereien & Essen", singular: "Bäckerei & Lebensmittel" },
  crafts: { label: "Handwerk & Brauereien", singular: "Handwerk / Brauerei" },
};

export function getCategoryLabel(cat: CategoryMeta, locale: Locale): string {
  if (locale === "de") return CATEGORY_LABEL_DE[cat.id]?.label ?? cat.labelEn;
  return locale === "cs" ? cat.labelCs : cat.labelEn;
}

export function getCategorySingularLabel(
  rawCategory: string,
  locale: Locale,
  kind?: string,
): string {
  const meta = getCategoryMeta(rawCategory, kind);
  if (locale === "de") return CATEGORY_LABEL_DE[meta.id]?.singular ?? meta.singularEn;
  return locale === "cs" ? meta.singularCs : meta.singularEn;
}

const OSM_TAG_CS: Record<string, string> = {
  butcher: "řeznictví",
  bakery: "pekárna",
  farm: "farma a prodej ze dvora",
  brewery: "minipivovar",
  cheese: "sýrárna",
  dairy: "mlékárna",
  greengrocer: "ovoce a zelenina",
  beverages: "regionální nápoje",
  honey: "včelařství a med",
  craft: "řemeslná dílna",
  pottery: "keramická dílna",
  glass: "sklářství",
  carpenter: "truhlářství",
  blacksmith: "kovářství",
  deli: "lahůdky",
  confectionery: "cukrárna",
  pastry: "cukrárna a pečivo",
  organic: "biopotraviny",
  wine: "vinotéka",
  coffee: "pražírna kávy",
  tea: "čajovna",
  seafood: "rybárna",
  chocolate: "čokoládovna",
  brewery_tap: "pivovarský výčep",
  marketplace: "farmářský trh",
};

export function localizeOpeningHours(raw: string, locale: Locale): string {
  if (!raw) return raw;
  if (locale === "de") {
    return raw
      .replace(/\bDaily\b/gi, "Täglich")
      .replace(/\bMon\b/g, "Mo")
      .replace(/\bTue\b/g, "Di")
      .replace(/\bWed\b/g, "Mi")
      .replace(/\bThu\b/g, "Do")
      .replace(/\bFri\b/g, "Fr")
      .replace(/\bSat\b/g, "Sa")
      .replace(/\bSun\b/g, "So")
      .replace(/\bTu\b/g, "Di")
      .replace(/\bWe\b/g, "Mi")
      .replace(/\bTh\b/g, "Do")
      .replace(/\bSu\b/g, "So")
      .replace(/\bPH\b/g, "Feiertage")
      .replace(/\boff\b/gi, "geschlossen")
      .replace(/\bclosed\b/gi, "geschlossen");
  }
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
    .replace(/\bMon\b/g, "Po")
    .replace(/\bTue\b/g, "Út")
    .replace(/\bWed\b/g, "St")
    .replace(/\bThu\b/g, "Čt")
    .replace(/\bFri\b/g, "Pá")
    .replace(/\bSat\b/g, "So")
    .replace(/\bSun\b/g, "Ne")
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
  if (!raw) return raw;
  const cleaned = raw
    .replace(/\s*z OpenStreetMap\.?/gi, ".")
    .replace(/\s*sourced from OpenStreetMap\.?/gi, ".")
    .replace(/\.\./g, ".")
    .trim();
  if (locale !== "cs") return cleaned;
  // Translate exact single-word OSM tags, parenthesized tags, or standalone words
  const exact = OSM_TAG_CS[cleaned.toLowerCase()];
  if (exact) {
    return exact.charAt(0).toUpperCase() + exact.slice(1);
  }
  return cleaned
    .replace(/\(([a-z_]+)\)/gi, (match, tag: string) => {
      const mapped = OSM_TAG_CS[tag.toLowerCase()];
      return mapped ? `(${mapped})` : match;
    })
    .replace(
      /\b(butcher|bakery|brewery|cheese|dairy|greengrocer|beverages|confectionery|pastry|deli|seafood|pottery|carpenter|blacksmith)\b/gi,
      (match) => OSM_TAG_CS[match.toLowerCase()] ?? match,
    );
}
