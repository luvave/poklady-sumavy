"use client";

import "maplibre-gl/dist/maplibre-gl.css";
import type { AtlasGeoJsonCollection, AtlasGeoJsonProperties } from "@poklady/api-client";
import * as maplibregl from "maplibre-gl";
import { useEffect, useRef } from "react";
import type { Locale } from "@/lib/i18n";
import { buildRasterStyle, getEraAttribution, getMapEra, type MapEraId } from "@/lib/map-layers";

export interface SelectedPinScreenPos {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface SemanticAtlasMapProps {
  data: AtlasGeoJsonCollection | null;
  eraId: MapEraId;
  locale: Locale;
  focusPoint?: { latitude: number; longitude: number; zoom?: number } | null;
  selectedCoords?: { latitude: number; longitude: number } | null;
  onPinPositionChange?: (pos: SelectedPinScreenPos | null) => void;
  onSelectEntity?: (
    props: AtlasGeoJsonProperties & { latitude: number; longitude: number },
  ) => void;
  height?: string | number;
}

const SOURCE_ID = "sumava-entities";

function attachEntityLayers(
  map: maplibregl.Map,
  geojson: AtlasGeoJsonCollection,
  onSelectRef: React.RefObject<
    ((props: AtlasGeoJsonProperties & { latitude: number; longitude: number }) => void) | undefined
  >,
) {
  if (map.getSource(SOURCE_ID)) {
    const src = map.getSource(SOURCE_ID) as maplibregl.GeoJSONSource;
    src.setData(geojson as unknown as maplibregl.GeoJSONSourceSpecification["data"]);
    return;
  }

  map.addSource(SOURCE_ID, {
    type: "geojson",
    data: geojson as unknown as maplibregl.GeoJSONSourceSpecification["data"],
    cluster: true,
    clusterMaxZoom: 13,
    clusterRadius: 46,
  });

  // Clustered bubbles
  map.addLayer({
    id: "sumava-clusters",
    type: "circle",
    source: SOURCE_ID,
    filter: ["has", "point_count"],
    paint: {
      "circle-color": ["step", ["get", "point_count"], "#2e6c45", 25, "#1e5233", 100, "#966000"],
      "circle-radius": ["step", ["get", "point_count"], 17, 25, 22, 100, 28],
      "circle-stroke-width": 2.5,
      "circle-stroke-color": "#ffffff",
      "circle-opacity": 0.92,
    },
  });

  map.addLayer({
    id: "sumava-cluster-count",
    type: "symbol",
    source: SOURCE_ID,
    filter: ["has", "point_count"],
    layout: {
      "text-field": "{point_count_abbreviated}",
      "text-font": ["Noto Sans Regular"],
      "text-size": 12,
    },
    paint: {
      "text-color": "#ffffff",
    },
  });

  // Individual semantic entity points
  map.addLayer({
    id: "sumava-unclustered",
    type: "circle",
    source: SOURCE_ID,
    filter: ["!", ["has", "point_count"]],
    paint: {
      "circle-color": [
        "match",
        ["get", "category"],
        "vanished-villages",
        "#b84a39",
        "farms",
        "#d48a10",
        "breweries",
        "#d48a10",
        "bakeries",
        "#d48a10",
        "crafts",
        "#7c4dff",
        "castles",
        "#6b3e26",
        "lakes",
        "#1b74a8",
        "peaks",
        "#1e5233",
        "#2e6c45",
      ],
      "circle-radius": ["interpolate", ["linear"], ["zoom"], 9, 5, 13, 7.5, 16, 10],
      "circle-stroke-width": 2,
      "circle-stroke-color": "#ffffff",
    },
  });

  map.on("click", "sumava-clusters", (e) => {
    const features = map.queryRenderedFeatures(e.point, { layers: ["sumava-clusters"] });
    const clusterId = features[0]?.properties?.cluster_id as number | undefined;
    if (clusterId === undefined) return;
    const source = map.getSource(SOURCE_ID) as maplibregl.GeoJSONSource;
    source
      .getClusterExpansionZoom(clusterId)
      .then((zoom) => {
        const geom = features[0]?.geometry as
          { type: "Point"; coordinates: [number, number] } | undefined;
        if (geom) {
          map.easeTo({ center: geom.coordinates, zoom: zoom + 0.5 });
        }
      })
      .catch(() => {});
  });

  map.on("click", "sumava-unclustered", (e) => {
    const feature = e.features?.[0];
    if (!feature || feature.geometry.type !== "Point") return;
    const [longitude, latitude] = feature.geometry.coordinates;
    const props = feature.properties as unknown as AtlasGeoJsonProperties;
    onSelectRef.current?.({ ...props, latitude, longitude });
  });

  map.on("mouseenter", "sumava-clusters", () => {
    map.getCanvas().style.cursor = "pointer";
  });
  map.on("mouseleave", "sumava-clusters", () => {
    map.getCanvas().style.cursor = "";
  });
  map.on("mouseenter", "sumava-unclustered", () => {
    map.getCanvas().style.cursor = "pointer";
  });
  map.on("mouseleave", "sumava-unclustered", () => {
    map.getCanvas().style.cursor = "";
  });
}

export function SemanticAtlasMap({
  data,
  eraId,
  locale,
  focusPoint,
  selectedCoords,
  onPinPositionChange,
  onSelectEntity,
  height = "calc(100vh - 128px)",
}: SemanticAtlasMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const styleReadyRef = useRef<boolean>(false);
  const dataRef = useRef<AtlasGeoJsonCollection | null>(data);
  const onSelectRef = useRef(onSelectEntity);
  const selectedCoordsRef = useRef(selectedCoords);
  const onPinPosRef = useRef(onPinPositionChange);
  dataRef.current = data;
  onSelectRef.current = onSelectEntity;
  selectedCoordsRef.current = selectedCoords;
  onPinPosRef.current = onPinPositionChange;

  const era = getMapEra(eraId);

  const initialEraRef = useRef<MapEraId>(eraId);
  const initialLocaleRef = useRef<Locale>(locale);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    maplibregl.setWorkerUrl("/maplibre-gl-worker.mjs");
    styleReadyRef.current = false;

    const map = new maplibregl.Map({
      container: containerRef.current,
      style: buildRasterStyle(getMapEra(initialEraRef.current), initialLocaleRef.current) as
        maplibregl.StyleSpecification | string,
      center: [13.56, 49.05],
      zoom: 10.1,
      minZoom: 8.5,
      maxZoom: 18,
      attributionControl: false,
    });

    map.addControl(new maplibregl.NavigationControl({ showCompass: false }), "bottom-right");

    map.on("style.load", () => {
      styleReadyRef.current = true;
      if (dataRef.current) {
        attachEntityLayers(map, dataRef.current, onSelectRef);
      }
    });

    const emitPinPos = () => {
      const coords = selectedCoordsRef.current;
      const cb = onPinPosRef.current;
      const container = containerRef.current;
      if (!cb) return;
      if (!coords || !container) {
        cb(null);
        return;
      }
      const pt = map.project([coords.longitude, coords.latitude]);
      cb({ x: pt.x, y: pt.y, width: container.clientWidth, height: container.clientHeight });
    };

    map.on("move", emitPinPos);
    map.on("resize", emitPinPos);

    mapRef.current = map;

    return () => {
      styleReadyRef.current = false;
      map.remove();
      mapRef.current = null;
    };
  }, []);

  // Switch basemap era seamlessly while preserving clustered entities
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    styleReadyRef.current = false;
    map.setStyle(buildRasterStyle(era, locale) as maplibregl.StyleSpecification | string);
  }, [era, locale]);

  // Update GeoJSON data when category/filter changes or async fetch completes
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !data) return;
    if (styleReadyRef.current || map.isStyleLoaded()) {
      attachEntityLayers(map, data, onSelectRef);
    }
  }, [data]);

  // Recompute screen coordinates of selected pin whenever selection coordinates change
  const selLat = selectedCoords?.latitude;
  const selLng = selectedCoords?.longitude;
  useEffect(() => {
    const map = mapRef.current;
    const container = containerRef.current;
    if (!onPinPositionChange) return;
    if (!map || !container || selLat === undefined || selLng === undefined) {
      onPinPositionChange(null);
      return;
    }
    const pt = map.project([selLng, selLat]);
    onPinPositionChange({
      x: pt.x,
      y: pt.y,
      width: container.clientWidth,
      height: container.clientHeight,
    });
  }, [selLat, selLng, onPinPositionChange]);

  // Fly to focused entity from search
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !focusPoint) return;
    map.flyTo({
      center: [focusPoint.longitude, focusPoint.latitude],
      zoom: focusPoint.zoom ?? 14.5,
      essential: true,
    });
  }, [focusPoint]);

  // Resize MapLibre canvas whenever container height/maximized mode toggles
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    const raf = requestAnimationFrame(() => {
      map.resize();
    });
    return () => cancelAnimationFrame(raf);
  }, [height]);

  return (
    <div
      style={{
        position: "relative",
        width: "100%",
        height,
        minHeight: height === "100dvh" ? 0 : 380,
      }}
    >
      <div ref={containerRef} style={{ width: "100%", height: "100%" }} />
      <div
        style={{
          position: "absolute",
          bottom: 10,
          left: 10,
          background: "rgba(255, 255, 255, 0.92)",
          backdropFilter: "blur(6px)",
          padding: "4px 10px",
          borderRadius: 8,
          fontSize: 11,
          color: "#2c3e32",
          border: "1px solid rgba(30,82,51,0.12)",
          pointerEvents: "none",
          zIndex: 2,
        }}
      >
        {getEraAttribution(era, locale)} · Wikidata (CC0)
      </div>
    </div>
  );
}
