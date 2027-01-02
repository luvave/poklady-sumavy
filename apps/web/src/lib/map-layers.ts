export type MapEraId =
  | "military-2"
  | "military-3"
  | "ortofoto-1950"
  | "ortofoto-2003"
  | "lidar-dmr5g"
  | "ortofoto-now"
  | "ztm-now"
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
  tileUrl: string | null;
  styleUrl?: string;
  maxZoom: number;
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
    tileUrl: "/api/tiles/military-2/{z}/{x}/{y}",
    maxZoom: 16,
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
    tileUrl: "/api/tiles/military-3/{z}/{x}/{y}",
    maxZoom: 16,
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
    tileUrl: "/api/tiles/ortofoto-1950/{z}/{x}/{y}",
    maxZoom: 17,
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
    tileUrl: "/api/tiles/ortofoto-2003/{z}/{x}/{y}",
    maxZoom: 17,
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
    tileUrl: "/api/tiles/lidar-dmr5g/{z}/{x}/{y}",
    maxZoom: 17,
  },
  {
    id: "ortofoto-now",
    yearLabel: "Dnes (Satelit)",
    yearLabelEn: "Today (Aerial)",
    nameCs: "Současné ortofoto ČR",
    nameEn: "Today's Aerial (ČÚZK)",
    descriptionCs: "Aktuální detailní letecké snímky České republiky",
    descriptionEn: "Current high-resolution Czech aerial photography",
    attribution: "© ČÚZK — Ortofoto ČR",
    tileUrl: "/api/tiles/ortofoto-now/{z}/{x}/{y}",
    maxZoom: 18,
  },
  {
    id: "ztm-now",
    yearLabel: "Dnes (Topo)",
    yearLabelEn: "Today (Topo)",
    nameCs: "Topografická mapa ČÚZK",
    nameEn: "ČÚZK Topographic Map",
    descriptionCs: "Oficiální základní topografická mapa ČR",
    descriptionEn: "Official Czech national topographic map",
    attribution: "© ČÚZK — Základní topografická mapa ČR",
    tileUrl: "/api/tiles/ztm-now/{z}/{x}/{y}",
    maxZoom: 18,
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

export function getEraYearLabel(era: MapEraDefinition, locale: "cs" | "en"): string {
  return locale === "cs" ? era.yearLabel : era.yearLabelEn;
}

export function buildRasterStyle(era: MapEraDefinition) {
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
        attribution: era.attribution,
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
