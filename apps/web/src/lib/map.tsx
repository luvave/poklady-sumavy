"use client";

import * as maplibregl from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import { useEffect, useRef } from "react";

export interface MapMarkerItem {
  id: string;
  label: string;
  latitude: number;
  longitude: number;
  kind: "attraction" | "farm" | "craft" | "guess" | "target";
}

export interface SumavaMapProps {
  markers: MapMarkerItem[];
  height?: number;
  selectedId?: string | null;
  onSelectMarker?: (id: string) => void;
  onMapClick?: (coords: { latitude: number; longitude: number }) => void;
  center?: [number, number];
  zoom?: number;
}

const PIN_COLORS: Record<MapMarkerItem["kind"], string> = {
  attraction: "#1e5233",
  farm: "#c28009",
  craft: "#7c3aed",
  guess: "#dc2626",
  target: "#0f766e",
};

export function SumavaMap({
  markers,
  height = 480,
  selectedId,
  onSelectMarker,
  onMapClick,
  center = [13.52, 49.07],
  zoom = 9.5,
}: SumavaMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const markersRef = useRef<maplibregl.Marker[]>([]);
  const onMapClickRef = useRef(onMapClick);
  onMapClickRef.current = onMapClick;

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    maplibregl.setWorkerUrl("/maplibre-gl-worker.mjs");

    const map = new maplibregl.Map({
      container: containerRef.current,
      style: "https://tiles.openfreemap.org/styles/liberty",
      center,
      zoom,
      attributionControl: { compact: false },
    });

    map.addControl(new maplibregl.NavigationControl(), "top-right");

    map.on("click", (event) => {
      if (onMapClickRef.current) {
        onMapClickRef.current({
          latitude: Number(event.lngLat.lat.toFixed(5)),
          longitude: Number(event.lngLat.lng.toFixed(5)),
        });
      }
    });

    mapRef.current = map;
    return () => {
      map.remove();
      mapRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    for (const marker of markersRef.current) {
      marker.remove();
    }
    markersRef.current = [];

    for (const item of markers) {
      const el = document.createElement("button");
      el.type = "button";
      el.title = item.label;
      el.setAttribute("aria-label", item.label);
      const isSelected = selectedId === item.id;
      el.style.width = isSelected ? "22px" : "16px";
      el.style.height = isSelected ? "22px" : "16px";
      el.style.borderRadius = "999px";
      el.style.background = PIN_COLORS[item.kind];
      el.style.border = "2.5px solid #ffffff";
      el.style.boxShadow = "0 2px 6px rgba(0,0,0,0.35)";
      el.style.cursor = "pointer";
      el.style.transition = "transform 120ms ease";

      if (onSelectMarker) {
        el.addEventListener("click", (e) => {
          e.stopPropagation();
          onSelectMarker(item.id);
        });
      }

      const marker = new maplibregl.Marker({ element: el })
        .setLngLat([item.longitude, item.latitude])
        .addTo(map);
      markersRef.current.push(marker);
    }
  }, [markers, selectedId, onSelectMarker]);

  return (
    <div
      style={{
        position: "relative",
        borderRadius: 12,
        overflow: "hidden",
        border: "1px solid #d9e2dc",
      }}
    >
      <div ref={containerRef} style={{ width: "100%", height }} />
      <div
        style={{
          position: "absolute",
          bottom: 8,
          left: 8,
          background: "rgba(255,255,255,0.9)",
          padding: "2px 8px",
          borderRadius: 6,
          fontSize: 11,
          color: "#334155",
        }}
      >
        © OpenStreetMap contributors (ODbL) • OpenFreeMap
      </div>
    </div>
  );
}
