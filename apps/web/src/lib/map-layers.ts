import type { Locale } from "@/lib/i18n";

export type MapEraId =
  | "military-2"
  | "military-3"
  | "ortofoto-1950"
  | "ortofoto-2003"
  | "lidar-dmr5g"
  | "ortofoto-now"
  | "ztm-now"
  | "esri-satellite"
  | "opentopomap"
  | "vector-now";

export interface MapEraDefinition {
  id: MapEraId;
  yearLabel: string;
  yearLabelEn: string;
  nameCs: string;
  nameEn: string;
  descriptionCs: string;
  descriptionEn: string;
  attribution: string;
  attributionEn: string;
  tileUrl: string | null;
  styleUrl?: string;
  maxZoom: number;
  czOnly?: boolean;
}

export const MAP_ERAS: readonly MapEraDefinition[] = [
  {
    id: "military-2",
    yearLabel: "1836–1852",
    yearLabelEn: "1836–1852",
    nameCs: "II. vojenské mapování",
    nameEn: "2nd Military Survey (1836–1852)",
    descriptionCs: "Ručně kreslené císařské mapy Habsburské monarchie",
    descriptionEn: "Hand-drawn Habsburg Empire imperial survey maps",
    attribution: "© CENIA / MŽP ČR — II. vojenské mapování",
    attributionEn: "© CENIA — 2nd Military Survey (1836–1852)",
    tileUrl: "/api/tiles/military-2/{z}/{x}/{y}",
    maxZoom: 16,
    czOnly: true,
  },
  {
    id: "military-3",
    yearLabel: "1877–1880",
    yearLabelEn: "1877–1880",
    nameCs: "III. vojenské mapování",
    nameEn: "3rd Military Survey (1877–1880)",
    descriptionCs: "Podrobné topografické mapy konce 19. století",
    descriptionEn: "Detailed late 19th-century topographic maps",
    attribution: "© CENIA / MŽP ČR — III. vojenské mapování",
    attributionEn: "© CENIA — 3rd Military Survey (1877–1880)",
    tileUrl: "/api/tiles/military-3/{z}/{x}/{y}",
    maxZoom: 16,
    czOnly: true,
  },
  {
    id: "ortofoto-1950",
    yearLabel: "50. léta",
    yearLabelEn: "1950s",
    nameCs: "Historické ortofoto (50. léta)",
    nameEn: "1950s Historical Aerial",
    descriptionCs: "Černobílé letecké snímky před demolicí pohraničních obcí",
    descriptionEn: "B&W aerial photography prior to borderland demolitions",
    attribution: "© CENIA / VGHMÚř Dobruška — Historická ortofotomapa 50. let",
    attributionEn: "© CENIA / VGHMÚř Dobruška — 1950s Historical Aerial",
    tileUrl: "/api/tiles/ortofoto-1950/{z}/{x}/{y}",
    maxZoom: 17,
    czOnly: true,
  },
  {
    id: "ortofoto-2003",
    yearLabel: "2003",
    yearLabelEn: "2003",
    nameCs: "Archivní ortofoto 2003",
    nameEn: "2003 Archive Aerial",
    descriptionCs: "Letecké snímkování ČÚZK ze začátku 21. století",
    descriptionEn: "Early 2000s ČÚZK archive aerial imagery",
    attribution: "© ČÚZK — Archivní ortofoto ČR (2003)",
    attributionEn: "© ČÚZK — Archive Aerial Imagery (2003)",
    tileUrl: "/api/tiles/ortofoto-2003/{z}/{x}/{y}",
    maxZoom: 17,
    czOnly: true,
  },
  {
    id: "lidar-dmr5g",
    yearLabel: "Lidar",
    yearLabelEn: "Lidar",
    nameCs: "Lidar reliéf (DMR 5G)",
    nameEn: "Lidar Terrain Relief (DMR 5G)",
    descriptionCs: "Laserový sken terénu — odhaluje základy zaniklých domů pod lesem",
    descriptionEn: "Laser elevation scan — reveals vanished foundations beneath forest",
    attribution: "© ČÚZK — DMR 5G Lidar",
    attributionEn: "© ČÚZK — DMR 5G Lidar Terrain",
    tileUrl: "/api/tiles/lidar-dmr5g/{z}/{x}/{y}",
    maxZoom: 17,
    czOnly: true,
  },
  {
    id: "ortofoto-now",
    yearLabel: "Dnes (Satelit ČR)",
    yearLabelEn: "Today (Czech Aerial)",
    nameCs: "Současné ortofoto ČR",
    nameEn: "Today's Aerial (ČÚZK)",
    descriptionCs: "Aktuální detailní letecké snímky České republiky",
    descriptionEn: "Current high-resolution Czech aerial photography",
    attribution: "© ČÚZK — Ortofoto ČR",
    attributionEn: "© ČÚZK — Czech Aerial Orthophoto",
    tileUrl: "/api/tiles/ortofoto-now/{z}/{x}/{y}",
    maxZoom: 18,
    czOnly: true,
  },
  {
    id: "ztm-now",
    yearLabel: "Dnes (Topo ČR)",
    yearLabelEn: "Today (Czech Topo)",
    nameCs: "Topografická mapa ČÚZK",
    nameEn: "ČÚZK Topographic Map",
    descriptionCs: "Oficiální základní topografická mapa ČR",
    descriptionEn: "Official Czech national topographic map",
    attribution: "© ČÚZK — Základní topografická mapa ČR",
    attributionEn: "© ČÚZK — Czech Topographic Map",
    tileUrl: "/api/tiles/ztm-now/{z}/{x}/{y}",
    maxZoom: 18,
    czOnly: true,
  },
  {
    id: "esri-satellite",
    yearLabel: "Satelit (CZ+DE)",
    yearLabelEn: "Satellite (CZ+DE)",
    nameCs: "Satelitní snímky (celá Šumava i Bavorsko)",
    nameEn: "Cross-Border Satellite (Šumava & Bavaria)",
    descriptionCs: "Letecké a satelitní snímky pro české i bavorské pohraničí",
    descriptionEn: "Aerial and satellite imagery covering both Czechia and Bavaria",
    attribution: "© Esri, Maxar, Earthstar Geographics",
    attributionEn: "© Esri, Maxar, Earthstar Geographics",
    tileUrl: "/api/tiles/esri-satellite/{z}/{x}/{y}",
    maxZoom: 18,
  },
  {
    id: "opentopomap",
    yearLabel: "Topo (CZ+DE)",
    yearLabelEn: "Topo (CZ+DE)",
    nameCs: "Turistická reliéfní mapa (OpenTopoMap)",
    nameEn: "Topographic Relief Map (OpenTopoMap)",
    descriptionCs: "Vrstevnice, stezky a reliéf na obou stranách hranice",
    descriptionEn: "Contours, trails, and terrain across both sides of the border",
    attribution: "© OpenTopoMap (CC-BY-SA) • © OpenStreetMap contributors",
    attributionEn: "© OpenTopoMap (CC-BY-SA) • © OpenStreetMap contributors",
    tileUrl: "/api/tiles/opentopomap/{z}/{x}/{y}",
    maxZoom: 17,
  },
  {
    id: "vector-now",
    yearLabel: "Vektor",
    yearLabelEn: "Vector",
    nameCs: "Moderní vektorová mapa",
    nameEn: "Modern Vector Map",
    descriptionCs: "Rychlá vektorová mapa OpenFreeMap / OpenStreetMap",
    descriptionEn: "Fast OpenFreeMap / OpenStreetMap vector basemap",
    attribution: "© OpenStreetMap contributors (ODbL) • OpenFreeMap",
    attributionEn: "© OpenStreetMap contributors (ODbL) • OpenFreeMap",
    tileUrl: null,
    styleUrl: "https://tiles.openfreemap.org/styles/liberty",
    maxZoom: 18,
  },
] as const;

export function getMapEra(id: MapEraId): MapEraDefinition {
  const found = MAP_ERAS.find((e) => e.id === id);
  if (found) return found;
  return MAP_ERAS[0] as MapEraDefinition;
}

/**
 * Checks whether coordinates lie on the Czech side of the Šumava / Bavarian Forest border
 * where CENIA & ČÚZK WMS layers have full tile coverage.
 */
export function isLikelyCzechSumava(lat: number, lon: number): boolean {
  // Piecewise linear approximation of the CZ–DE/AT border along Šumava (lon -> min Czech lat)
  const borderPoints: ReadonlyArray<[number, number]> = [
    [12.75, 49.38],
    [13.0, 49.31],
    [13.2, 49.12],
    [13.4, 48.98],
    [13.59, 48.95],
    [13.81, 48.77],
    [14.0, 48.62],
    [14.12, 48.55],
    [14.31, 48.55],
    [14.75, 48.55],
  ];
  if (lon < 12.75) return false;
  if (lon > 14.75) return lat >= 48.58;
  for (let i = 0; i < borderPoints.length - 1; i++) {
    const p1 = borderPoints[i];
    const p2 = borderPoints[i + 1];
    if (!p1 || !p2) continue;
    const [lon1, lat1] = p1;
    const [lon2, lat2] = p2;
    if (lon >= lon1 && lon <= lon2) {
      const t = (lon - lon1) / (lon2 - lon1);
      const borderLat = lat1 + t * (lat2 - lat1);
      // Small 0.015° tolerance (~1.5 km) so border peaks like Poledník/Plechý stay enabled
      return lat >= borderLat - 0.015;
    }
  }
  return true;
}

export function getEraYearLabel(era: MapEraDefinition, locale: Locale): string {
  if (locale === "cs") return era.yearLabel;
  if (locale === "de") {
    switch (era.id) {
      case "ortofoto-1950":
        return "1950er";
      case "ortofoto-now":
        return "Heute (Luftbild)";
      case "ztm-now":
        return "Heute (Topo)";
      case "vector-now":
        return "Vektor";
      default:
        return era.yearLabelEn;
    }
  }
  return era.yearLabelEn;
}

export function getEraAttribution(era: MapEraDefinition, locale: Locale): string {
  return locale === "cs" ? era.attribution : era.attributionEn;
}

export function buildRasterStyle(era: MapEraDefinition, locale: Locale = "cs") {
  if (era.styleUrl || !era.tileUrl) {
    return era.styleUrl ?? "https://tiles.openfreemap.org/styles/liberty";
  }
  return {
    version: 8 as const,
    glyphs: "https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf",
    sources: {
      eraRaster: {
        type: "raster" as const,
        tiles: [era.tileUrl],
        tileSize: 256,
        maxzoom: era.maxZoom,
        attribution: getEraAttribution(era, locale),
      },
    },
    layers: [
      {
        id: "era-raster-layer",
        type: "raster" as const,
        source: "eraRaster",
        minzoom: 0,
        maxzoom: 22,
      },
    ],
  };
}
