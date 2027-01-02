"use client";

import "maplibre-gl/dist/maplibre-gl.css";
import { UiIcon } from "@poklady/ui";
import * as maplibregl from "maplibre-gl";
import { useCallback, useEffect, useRef, useState } from "react";
import type { Locale } from "@/lib/i18n";
import {
  buildRasterStyle,
  getEraAttribution,
  getEraYearLabel,
  getMapEra,
  isLikelyCzechSumava,
  MAP_ERAS,
  type MapEraId,
} from "@/lib/map-layers";

export interface TimeMachineMapProps {
  latitude: number;
  longitude: number;
  placeName: string;
  locale: Locale;
  defaultLeftEra?: MapEraId;
  defaultRightEra?: MapEraId;
  zoom?: number;
  height?: number;
}

export function TimeMachineMap({
  latitude,
  longitude,
  placeName,
  locale,
  defaultLeftEra = "ortofoto-1950",
  defaultRightEra = "ortofoto-now",
  zoom = 14.5,
  height = 480,
}: TimeMachineMapProps) {
  const inCzechia = isLikelyCzechSumava(latitude, longitude);
  const initialLeftEra: MapEraId =
    !inCzechia && getMapEra(defaultLeftEra).czOnly ? "esri-satellite" : defaultLeftEra;
  const initialRightEra: MapEraId =
    !inCzechia && getMapEra(defaultRightEra).czOnly ? "opentopomap" : defaultRightEra;

  const [leftEraId, setLeftEraId] = useState<MapEraId>(initialLeftEra);
  const [rightEraId, setRightEraId] = useState<MapEraId>(initialRightEra);
  const [splitPercent, setSplitPercent] = useState<number>(50);
  const [leftLoading, setLeftLoading] = useState<boolean>(true);
  const [rightLoading, setRightLoading] = useState<boolean>(true);

  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const leftContainerRef = useRef<HTMLDivElement | null>(null);
  const rightContainerRef = useRef<HTMLDivElement | null>(null);
  const leftMapRef = useRef<maplibregl.Map | null>(null);
  const rightMapRef = useRef<maplibregl.Map | null>(null);
  const leftEraMountedRef = useRef<string>(initialLeftEra);
  const rightEraMountedRef = useRef<string>(initialRightEra);
  const isSyncingRef = useRef(false);
  const isDraggingRef = useRef(false);

  const leftEra = getMapEra(leftEraId);
  const rightEra = getMapEra(rightEraId);

  useEffect(() => {
    if (!leftContainerRef.current || !rightContainerRef.current) return;
    if (leftMapRef.current || rightMapRef.current) return;

    maplibregl.setWorkerUrl("/maplibre-gl-worker.mjs");

    const commonOpts = {
      center: [longitude, latitude] as [number, number],
      zoom,
      minZoom: 10,
      maxZoom: 18,
      attributionControl: false as const,
    };

    const leftMap = new maplibregl.Map({
      ...commonOpts,
      container: leftContainerRef.current,
      style: buildRasterStyle(getMapEra(initialLeftEra), locale) as
        maplibregl.StyleSpecification | string,
    });

    const rightMap = new maplibregl.Map({
      ...commonOpts,
      container: rightContainerRef.current,
      style: buildRasterStyle(getMapEra(initialRightEra), locale) as
        maplibregl.StyleSpecification | string,
    });

    rightMap.addControl(new maplibregl.NavigationControl({ showCompass: false }), "top-right");

    const makePin = () => {
      const el = document.createElement("div");
      el.style.width = "16px";
      el.style.height = "16px";
      el.style.borderRadius = "50%";
      el.style.background = "#b84a39";
      el.style.border = "3px solid #ffffff";
      el.style.boxShadow = "0 0 0 3px rgba(184, 74, 57, 0.35), 0 2px 8px rgba(0,0,0,0.45)";
      el.title = placeName;
      return el;
    };

    new maplibregl.Marker({ element: makePin() }).setLngLat([longitude, latitude]).addTo(leftMap);
    new maplibregl.Marker({ element: makePin() }).setLngLat([longitude, latitude]).addTo(rightMap);

    const syncMaps = (source: maplibregl.Map, target: maplibregl.Map) => {
      if (isSyncingRef.current) return;
      isSyncingRef.current = true;
      target.jumpTo({
        center: source.getCenter(),
        zoom: source.getZoom(),
        bearing: source.getBearing(),
        pitch: source.getPitch(),
      });
      isSyncingRef.current = false;
    };

    leftMap.on("move", () => syncMaps(leftMap, rightMap));
    rightMap.on("move", () => syncMaps(rightMap, leftMap));
    leftMap.on("load", () => setLeftLoading(false));
    leftMap.on("idle", () => setLeftLoading(false));
    leftMap.on("error", () => setLeftLoading(false));
    rightMap.on("load", () => setRightLoading(false));
    rightMap.on("idle", () => setRightLoading(false));
    rightMap.on("error", () => setRightLoading(false));

    const loadingTimeout = window.setTimeout(() => {
      setLeftLoading(false);
      setRightLoading(false);
    }, 4500);

    leftMapRef.current = leftMap;
    rightMapRef.current = rightMap;
    leftEraMountedRef.current = initialLeftEra;
    rightEraMountedRef.current = initialRightEra;

    return () => {
      window.clearTimeout(loadingTimeout);
      leftMap.remove();
      rightMap.remove();
      leftMapRef.current = null;
      rightMapRef.current = null;
    };
  }, [latitude, longitude, zoom, placeName, initialLeftEra, initialRightEra, locale]);

  useEffect(() => {
    if (!leftMapRef.current || leftEraMountedRef.current === leftEra.id) return;
    leftEraMountedRef.current = leftEra.id;
    setLeftLoading(true);
    leftMapRef.current.setStyle(
      buildRasterStyle(leftEra, locale) as maplibregl.StyleSpecification | string,
    );
  }, [leftEra, locale]);

  useEffect(() => {
    if (!rightMapRef.current || rightEraMountedRef.current === rightEra.id) return;
    rightEraMountedRef.current = rightEra.id;
    setRightLoading(true);
    rightMapRef.current.setStyle(
      buildRasterStyle(rightEra, locale) as maplibregl.StyleSpecification | string,
    );
  }, [rightEra, locale]);

  const updateSplitFromClientX = useCallback((clientX: number) => {
    const rect = wrapperRef.current?.getBoundingClientRect();
    if (!rect || rect.width <= 0) return;
    const pct = ((clientX - rect.left) / rect.width) * 100;
    setSplitPercent(Math.max(4, Math.min(96, pct)));
  }, []);

  useEffect(() => {
    const onPointerMove = (e: PointerEvent) => {
      if (!isDraggingRef.current) return;
      updateSplitFromClientX(e.clientX);
    };
    const onPointerUp = () => {
      isDraggingRef.current = false;
    };
    window.addEventListener("pointermove", onPointerMove);
    window.addEventListener("pointerup", onPointerUp);
    return () => {
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", onPointerUp);
    };
  }, [updateSplitFromClientX]);

  return (
    <div
      style={{
        borderRadius: 16,
        overflow: "hidden",
        border: "1px solid #d9e2dc",
        background: "#121c16",
        boxShadow: "0 12px 32px rgba(20, 42, 28, 0.09)",
      }}
    >
      {/* Dual Era Selector Bar */}
      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 12,
          padding: "12px 16px",
          background: "#f7faf8",
          borderBottom: "1px solid #e2ebe5",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
          <span
            style={{
              fontSize: 11,
              fontWeight: 700,
              textTransform: "uppercase",
              letterSpacing: "0.06em",
              color: "#8c3a2b",
              background: "#fdece9",
              padding: "3px 8px",
              borderRadius: 999,
            }}
          >
            {locale === "cs" ? "Vlevo (Minulost)" : "Left (Past)"}
          </span>
          <select
            aria-label={locale === "cs" ? "Historická vrstva vlevo" : "Left historical layer"}
            value={leftEraId}
            onChange={(e) => setLeftEraId(e.target.value as MapEraId)}
            style={{
              padding: "6px 10px",
              borderRadius: 8,
              border: "1px solid #cbd7cf",
              background: "#ffffff",
              fontSize: 13,
              fontWeight: 600,
              color: "#1a2e22",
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

        <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
          <span
            style={{
              fontSize: 11,
              fontWeight: 700,
              textTransform: "uppercase",
              letterSpacing: "0.06em",
              color: "#1e5233",
              background: "#e6f2ea",
              padding: "3px 8px",
              borderRadius: 999,
            }}
          >
            {locale === "cs" ? "Vpravo (Porovnání)" : "Right (Compare)"}
          </span>
          <select
            aria-label={locale === "cs" ? "Srovnávací vrstva vpravo" : "Right comparison layer"}
            value={rightEraId}
            onChange={(e) => setRightEraId(e.target.value as MapEraId)}
            style={{
              padding: "6px 10px",
              borderRadius: 8,
              border: "1px solid #cbd7cf",
              background: "#ffffff",
              fontSize: 13,
              fontWeight: 600,
              color: "#1a2e22",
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

      {/* Synchronized Split-Curtain Map Canvas */}
      <div
        ref={wrapperRef}
        style={{
          position: "relative",
          width: "100%",
          height,
          userSelect: "none",
          touchAction: "none",
        }}
      >
        {/* Right (bottom full-width layer) */}
        <div
          ref={rightContainerRef}
          style={{ position: "absolute", inset: 0, width: "100%", height: "100%" }}
        />

        {/* Left (top clipped layer with opaque backing so missing tiles never bleed through) */}
        <div
          ref={leftContainerRef}
          style={{
            position: "absolute",
            inset: 0,
            width: "100%",
            height: "100%",
            background: "#e8efe9",
            clipPath: `inset(0 ${100 - splitPercent}% 0 0)`,
            WebkitClipPath: `inset(0 ${100 - splitPercent}% 0 0)`,
            pointerEvents: "none",
            zIndex: 2,
          }}
        />
        {!inCzechia && (leftEra.czOnly || rightEra.czOnly) && (
          <div
            style={{
              position: "absolute",
              bottom: 12,
              left: "50%",
              transform: "translateX(-50%)",
              zIndex: 6,
              background: "rgba(18, 28, 22, 0.88)",
              color: "#ffffff",
              padding: "6px 12px",
              borderRadius: 999,
              fontSize: 12,
              fontWeight: 500,
              whiteSpace: "nowrap",
              pointerEvents: "none",
            }}
          >
            {locale === "cs"
              ? "Archivní vrstvy CENIA/ČÚZK pokrývají jen ČR — pro Bavorsko zvol Satelit (CZ+DE) nebo Topo (CZ+DE)"
              : locale === "de"
                ? "CENIA/ČÚZK deckt nur Tschechien ab — für Bayern wähle Satellit (CZ+DE) oder Topo (CZ+DE)"
                : "CENIA/ČÚZK covers Czechia only — for Bavaria switch to Satellite (CZ+DE) or Topo (CZ+DE)"}
          </div>
        )}

        {/* Loading indicator for slow connections */}
        {(leftLoading || rightLoading) && (
          <div
            style={{
              position: "absolute",
              inset: 0,
              zIndex: 5,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              background: "rgba(244, 247, 245, 0.55)",
              backdropFilter: "blur(2px)",
              pointerEvents: "none",
            }}
          >
            <div
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 10,
                padding: "8px 14px",
                borderRadius: 999,
                background: "rgba(255, 255, 255, 0.95)",
                border: "1px solid #d5e0d8",
                boxShadow: "0 4px 16px rgba(15, 36, 24, 0.12)",
                fontSize: 13,
                fontWeight: 600,
                color: "#1f5a3f",
              }}
            >
              <span
                style={{
                  width: 16,
                  height: 16,
                  border: "2.5px solid #d5e0d8",
                  borderTopColor: "#1f5a3f",
                  borderRadius: "50%",
                  display: "inline-block",
                  animation: "spin 0.8s linear infinite",
                }}
              />
              {locale === "cs"
                ? "Načítám historickou a současnou mapu…"
                : locale === "de"
                  ? "Lade historische und aktuelle Karte…"
                  : "Loading historical & current maps…"}
            </div>
          </div>
        )}

        {/* Floating Era Badges */}
        <div
          style={{
            position: "absolute",
            top: 12,
            left: 12,
            zIndex: 4,
            background: "rgba(18, 28, 22, 0.84)",
            backdropFilter: "blur(6px)",
            color: "#ffffff",
            padding: "5px 10px",
            borderRadius: 8,
            fontSize: 12,
            fontWeight: 600,
            pointerEvents: "none",
          }}
        >
          {getEraYearLabel(leftEra, locale)} · {locale === "cs" ? leftEra.nameCs : leftEra.nameEn}
        </div>

        <div
          style={{
            position: "absolute",
            top: 12,
            right: 52,
            zIndex: 4,
            background: "rgba(18, 28, 22, 0.84)",
            backdropFilter: "blur(6px)",
            color: "#ffffff",
            padding: "5px 10px",
            borderRadius: 8,
            fontSize: 12,
            fontWeight: 600,
            pointerEvents: "none",
          }}
        >
          {getEraYearLabel(rightEra, locale)} ·{" "}
          {locale === "cs" ? rightEra.nameCs : rightEra.nameEn}
        </div>

        {/* Draggable Split Handle */}
        <div
          role="slider"
          tabIndex={0}
          aria-label={
            locale === "cs"
              ? "Posuvník stroje času (vlevo minulost, vpravo současnost)"
              : "Time machine comparison slider"
          }
          aria-valuemin={4}
          aria-valuemax={96}
          aria-valuenow={Math.round(splitPercent)}
          onPointerDown={(e) => {
            isDraggingRef.current = true;
            updateSplitFromClientX(e.clientX);
          }}
          onKeyDown={(e) => {
            if (e.key === "ArrowLeft") setSplitPercent((p) => Math.max(4, p - 4));
            if (e.key === "ArrowRight") setSplitPercent((p) => Math.min(96, p + 4));
          }}
          style={{
            position: "absolute",
            top: 0,
            bottom: 0,
            left: `${splitPercent}%`,
            transform: "translateX(-50%)",
            width: 32,
            zIndex: 6,
            cursor: "ew-resize",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <div
            style={{
              position: "absolute",
              top: 0,
              bottom: 0,
              width: 3,
              background: "#ffffff",
              boxShadow: "0 0 12px rgba(0,0,0,0.65)",
            }}
          />
          <div
            style={{
              position: "relative",
              width: 40,
              height: 40,
              borderRadius: "50%",
              background: "#1e5233",
              border: "3px solid #ffffff",
              color: "#ffffff",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              lineHeight: 0,
              boxShadow: "0 4px 14px rgba(0,0,0,0.45)",
            }}
          >
            <UiIcon name="compareArrows" size={18} />
          </div>
        </div>
      </div>

      {/* Quick Presets + Official Attribution Footer */}
      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 8,
          padding: "10px 16px",
          background: "#f7faf8",
          borderTop: "1px solid #e2ebe5",
          fontSize: 11,
          color: "#4d6155",
        }}
      >
        <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
          {[
            {
              labelCs: "1836 vs. Dnes",
              labelEn: "1836 vs. Today",
              l: "military-2" as MapEraId,
              r: "ortofoto-now" as MapEraId,
            },
            {
              labelCs: "1950 vs. Dnes",
              labelEn: "1950 vs. Today",
              l: "ortofoto-1950" as MapEraId,
              r: "ortofoto-now" as MapEraId,
            },
            {
              labelCs: "1950 vs. Lidar",
              labelEn: "1950 vs. Lidar",
              l: "ortofoto-1950" as MapEraId,
              r: "lidar-dmr5g" as MapEraId,
            },
            {
              labelCs: "1877 vs. 1950",
              labelEn: "1877 vs. 1950",
              l: "military-3" as MapEraId,
              r: "ortofoto-1950" as MapEraId,
            },
          ].map((preset) => (
            <button
              key={preset.labelEn}
              type="button"
              onClick={() => {
                setLeftEraId(preset.l);
                setRightEraId(preset.r);
              }}
              style={{
                border:
                  leftEraId === preset.l && rightEraId === preset.r
                    ? "1px solid #1e5233"
                    : "1px solid #cfdcd3",
                background:
                  leftEraId === preset.l && rightEraId === preset.r ? "#1e5233" : "#ffffff",
                color: leftEraId === preset.l && rightEraId === preset.r ? "#ffffff" : "#1e5233",
                borderRadius: 999,
                padding: "3px 10px",
                fontSize: 11,
                fontWeight: 600,
                cursor: "pointer",
              }}
            >
              {locale === "cs" ? preset.labelCs : preset.labelEn}
            </button>
          ))}
        </div>
        <span>
          {getEraAttribution(leftEra, locale)} · {getEraAttribution(rightEra, locale)}
        </span>
      </div>
    </div>
  );
}
