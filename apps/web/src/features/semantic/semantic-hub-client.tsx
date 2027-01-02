"use client";

import {
  AppBadge,
  AppButton,
  AppCard,
  AppDivider,
  AppGroup,
  AppLoader,
  AppSimpleGrid,
  AppStack,
  AppText,
  AppTextInput,
  AppTitle,
  UiIcon,
  showErrorToast,
  type UiIconName,
} from "@poklady/ui";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { trackEvent } from "@/lib/analytics";
import { pickLocalized, tLocale, type Locale } from "@/lib/i18n";

interface GraphPlace {
  slugCs: string;
  slugEn: string;
  nameCs: string;
  nameEn: string;
  nameDe?: string | null;
  category: string;
  municipality?: string | null;
  elevationM?: number | null;
  yearFounded?: number | null;
  yearDissolved?: number | null;
  imageUrl: string;
  relationCs: string;
  relationEn: string;
  relationDe: string;
  sharedHubIds: string[];
}

interface GraphHub {
  id: string;
  type: "person" | "culture" | "event" | "architecture" | "craft" | "nature" | string;
  titleCs: string;
  titleEn: string;
  titleDe: string;
  subtitleCs: string;
  subtitleEn: string;
  subtitleDe: string;
  descriptionCs: string;
  descriptionEn: string;
  descriptionDe: string;
  period: string;
  wikidataQid?: string | null;
  places: GraphPlace[];
}

interface GraphResponse {
  totalHubs: number;
  totalConnections: number;
  hubs: GraphHub[];
}

interface EntityGraphCenter {
  slugCs: string;
  slugEn: string;
  nameCs: string;
  nameEn: string;
  nameDe?: string | null;
  category: string;
  municipality?: string | null;
  elevationM?: number | null;
  yearFounded?: number | null;
  yearDissolved?: number | null;
  imageUrl: string;
  summaryCs: string;
  summaryEn: string;
}

interface EntityGraphNode {
  id: string;
  kind: "place" | "hub";
  slugCs?: string | null;
  slugEn?: string | null;
  hubId?: string | null;
  nameCs: string;
  nameEn: string;
  nameDe?: string | null;
  category: string;
  municipality?: string | null;
  elevationM?: number | null;
  imageUrl: string;
  relationCs: string;
  relationEn: string;
  relationDe: string;
  parentId?: string | null;
}

interface EntityEgoGraphResponse {
  center: EntityGraphCenter;
  layer1: EntityGraphNode[];
  layer2: EntityGraphNode[];
}

interface SearchPlaceHit {
  slugCs: string;
  slugEn: string;
  nameCs: string;
  nameEn: string;
  category: string;
  regionArea?: string;
}

interface VisualNode {
  id: string;
  kind: "place" | "hub";
  layer: 1 | 2;
  slugCs?: string;
  slugEn?: string;
  hubId?: string;
  label: string;
  sublabel: string;
  relation: string;
  typeColor: string;
  typeLight: string;
  typeBorder: string;
  x: number;
  y: number;
  parentId?: string;
  elevationM?: number | null;
  municipality?: string | null;
  imageUrl?: string;
}

const DEFAULT_HUB_COLOR = { fill: "#1f5a3f", light: "#eef6f1", border: "#9ec8b2", badge: "spruce" };

const HUB_COLORS: Record<string, { fill: string; light: string; border: string; badge: string }> = {
  person: { fill: "#1f5a3f", light: "#eef6f1", border: "#9ec8b2", badge: "spruce" },
  culture: { fill: "#8c3b6b", light: "#faf0f5", border: "#d8a3c2", badge: "grape" },
  event: { fill: "#b0581b", light: "#fdf3ec", border: "#e6b894", badge: "orange" },
  architecture: { fill: "#5a468c", light: "#f3f0fa", border: "#c3b5e3", badge: "violet" },
  craft: { fill: "#9c6316", light: "#fdf7ec", border: "#e5ca98", badge: "yellow" },
  nature: { fill: "#1d657c", light: "#eef6f9", border: "#9dc6d4", badge: "teal" },
};

function getHubColors(type?: string) {
  return (type ? HUB_COLORS[type] : undefined) ?? DEFAULT_HUB_COLOR;
}

function getHubTitle(hub: GraphHub, locale: Locale) {
  return locale === "cs" ? hub.titleCs : locale === "de" ? hub.titleDe : hub.titleEn;
}

function getHubDescription(hub: GraphHub, locale: Locale) {
  return locale === "cs"
    ? hub.descriptionCs
    : locale === "de"
      ? hub.descriptionDe
      : hub.descriptionEn;
}

function getNodeName(
  item: { nameCs: string; nameEn: string; nameDe?: string | null },
  locale: Locale,
) {
  return locale === "cs"
    ? item.nameCs
    : locale === "de"
      ? (item.nameDe ?? item.nameEn)
      : item.nameEn;
}

function getRelationText(
  item: { relationCs: string; relationEn: string; relationDe: string },
  locale: Locale,
) {
  return locale === "cs" ? item.relationCs : locale === "de" ? item.relationDe : item.relationEn;
}

function getTypeLabel(type: string, locale: Locale) {
  switch (type) {
    case "person":
      return tLocale(locale, {
        cs: "Osobnosti & rody",
        en: "People & Dynasties",
        de: "Persönlichkeiten & Geschlechter",
      });
    case "culture":
      return tLocale(locale, {
        cs: "Filmy, seriály & knihy",
        en: "Films, Series & Books",
        de: "Filme, Serien & Bücher",
      });
    case "event":
      return tLocale(locale, {
        cs: "Historie & stezky",
        en: "History & Trails",
        de: "Geschichte & Wege",
      });
    case "architecture":
      return tLocale(locale, {
        cs: "Hrady, rozhledny & poutě",
        en: "Castles, Towers & Monasteries",
        de: "Burgen, Türme & Klöster",
      });
    case "craft":
      return tLocale(locale, {
        cs: "Pivovary, sklářství & farmy",
        en: "Breweries, Glass & Farms",
        de: "Brauereien, Glas & Höfe",
      });
    case "nature":
      return tLocale(locale, {
        cs: "Přírodní fenomény",
        en: "Natural Phenomena",
        de: "Naturphänomene",
      });
    default:
      return tLocale(locale, { cs: "Vše", en: "All", de: "Alle" });
  }
}

function getTypeIcon(type: string): UiIconName {
  switch (type) {
    case "person":
      return "users";
    case "culture":
      return "film";
    case "event":
      return "history";
    case "architecture":
      return "castle";
    case "craft":
      return "wheat";
    case "nature":
      return "trees";
    default:
      return "sparkles";
  }
}

export function SemanticHubClient({ locale }: { locale: Locale }) {
  const searchParams = useSearchParams();
  const initialPlaceSlug = searchParams.get("place");
  const initialHubId = searchParams.get("hub");

  const [graph, setGraph] = useState<GraphResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [typeFilter, setTypeFilter] = useState<string>("all");
  const [search, setSearch] = useState("");
  const [placeSearchHits, setPlaceSearchHits] = useState<SearchPlaceHit[]>([]);
  const [searchingPlaces, setSearchingPlaces] = useState(false);

  // Active focus: either a curated hub OR any of the 33,976 entities in PostgreSQL
  const [focusMode, setFocusMode] = useState<"hub" | "entity">(initialPlaceSlug ? "entity" : "hub");
  const [activeHubId, setActiveHubId] = useState<string>(initialHubId ?? "karel-iv");
  const [activeEntitySlug, setActiveEntitySlug] = useState<string | null>(initialPlaceSlug);
  const [entityEgo, setEntityEgo] = useState<EntityEgoGraphResponse | null>(null);
  const [entityLoading, setEntityLoading] = useState<boolean>(Boolean(initialPlaceSlug));

  // Selected node in graph (consistent for Layer 1 & Layer 2!)
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [showOuterLayer, setShowOuterLayer] = useState(true);

  // Zoom, Pan & Maximize state
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const dragStartRef = useRef<{ x: number; y: number; panX: number; panY: number } | null>(null);
  const [isMaximized, setIsMaximized] = useState(false);

  const syncUrl = useCallback((mode: "hub" | "entity", targetId: string) => {
    if (typeof window === "undefined") return;
    const url = new URL(window.location.href);
    if (mode === "entity") {
      url.searchParams.set("place", targetId);
      url.searchParams.delete("hub");
    } else {
      url.searchParams.set("hub", targetId);
      url.searchParams.delete("place");
    }
    window.history.replaceState(null, "", url.toString());
    trackEvent("semantic_node_focused", { mode, target_id: targetId });
  }, []);

  // Load curated graph hubs
  useEffect(() => {
    let active = true;
    async function loadGraph() {
      setLoading(true);
      try {
        const res = await fetch("/api/semantic/graph", {
          headers: { Accept: "application/json" },
        });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = (await res.json()) as GraphResponse;
        if (!active) return;
        setGraph(data);
        if (!initialPlaceSlug && initialHubId && data.hubs.some((h) => h.id === initialHubId)) {
          setActiveHubId(initialHubId);
        } else if (
          !initialPlaceSlug &&
          data.hubs.length > 0 &&
          !data.hubs.some((h) => h.id === activeHubId)
        ) {
          const firstHub = data.hubs[0];
          if (firstHub) setActiveHubId(firstHub.id);
        }
      } catch {
        if (!active) return;
        showErrorToast(
          tLocale(locale, {
            cs: "Nepodařilo se načíst graf souvislostí. Zkuste to prosím znovu.",
            en: "Failed to load the connections graph. Please try again.",
            de: "Der Beziehungsgraph konnte nicht geladen werden. Bitte erneut versuchen.",
          }),
          tLocale(locale, { cs: "Chyba načítání", en: "Loading error", de: "Ladefehler" }),
          "semantic-graph-error",
        );
      } finally {
        if (active) setLoading(false);
      }
    }
    void loadGraph();
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [locale]);

  // Load dynamic 2-layer ego-graph whenever focusMode === "entity"
  useEffect(() => {
    if (focusMode !== "entity" || !activeEntitySlug) {
      setEntityEgo(null);
      setEntityLoading(false);
      return;
    }
    const targetSlug = activeEntitySlug;
    let active = true;
    setEntityLoading(true);
    setSelectedNodeId(null);
    async function loadEgo() {
      try {
        const res = await fetch(`/api/semantic/entity/${encodeURIComponent(targetSlug)}`, {
          headers: { Accept: "application/json" },
        });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = (await res.json()) as EntityEgoGraphResponse;
        if (!active) return;
        setEntityEgo(data);
      } catch {
        if (!active) return;
        showErrorToast(
          tLocale(locale, {
            cs: "Nepodařilo se načíst graf souvislostí pro tuto entitu.",
            en: "Could not load the connections graph for this entity.",
            de: "Der Beziehungsgraph für diesen Eintrag konnte nicht geladen werden.",
          }),
          tLocale(locale, { cs: "Chyba načítání", en: "Loading error", de: "Ladefehler" }),
          "semantic-entity-error",
        );
        setFocusMode("hub");
      } finally {
        if (active) setEntityLoading(false);
      }
    }
    void loadEgo();
    return () => {
      active = false;
    };
  }, [focusMode, activeEntitySlug, locale]);

  // Global DB entity search (debounced) above all categories
  useEffect(() => {
    const q = search.trim();
    if (q.length < 2) {
      setPlaceSearchHits([]);
      setSearchingPlaces(false);
      return;
    }
    let active = true;
    const timer = window.setTimeout(async () => {
      setSearchingPlaces(true);
      try {
        const res = await fetch(`/api/places?q=${encodeURIComponent(q)}&limit=8`, {
          headers: { Accept: "application/json" },
        });
        if (!res.ok) return;
        const data = (await res.json()) as { items?: SearchPlaceHit[] };
        if (active) {
          setPlaceSearchHits(data.items ?? []);
        }
      } catch {
        if (active) setPlaceSearchHits([]);
      } finally {
        if (active) setSearchingPlaces(false);
      }
    }, 260);
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [search]);

  // Close maximize on Esc
  useEffect(() => {
    if (!isMaximized) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setIsMaximized(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [isMaximized]);

  const focusHub = useCallback(
    (hubId: string) => {
      const target = graph?.hubs.find((h) => h.id === hubId);
      if (target && typeFilter !== "all" && target.type !== typeFilter) {
        setTypeFilter("all");
      }
      setFocusMode("hub");
      setActiveEntitySlug(null);
      setActiveHubId(hubId);
      setSelectedNodeId(null);
      setZoom(1);
      setPan({ x: 0, y: 0 });
      syncUrl("hub", hubId);
    },
    [graph, syncUrl, typeFilter],
  );

  const focusEntity = useCallback(
    (slugCs: string) => {
      setFocusMode("entity");
      setActiveEntitySlug(slugCs);
      setSelectedNodeId(null);
      setSearch("");
      setPlaceSearchHits([]);
      setZoom(1);
      setPan({ x: 0, y: 0 });
      syncUrl("entity", slugCs);
    },
    [syncUrl],
  );

  const hubMap = useMemo(() => {
    const map = new Map<string, GraphHub>();
    for (const h of graph?.hubs ?? []) map.set(h.id, h);
    return map;
  }, [graph]);

  const filteredHubs = useMemo(() => {
    if (!graph) return [];
    const q = search.trim().toLowerCase();
    return graph.hubs.filter((h) => {
      if (typeFilter !== "all" && h.type !== typeFilter) return false;
      if (!q) return true;
      const inHub =
        h.titleCs.toLowerCase().includes(q) ||
        h.titleEn.toLowerCase().includes(q) ||
        h.titleDe.toLowerCase().includes(q) ||
        h.descriptionCs.toLowerCase().includes(q) ||
        h.descriptionEn.toLowerCase().includes(q);
      const inPlaces = h.places.some(
        (p) =>
          p.nameCs.toLowerCase().includes(q) ||
          p.nameEn.toLowerCase().includes(q) ||
          (p.nameDe?.toLowerCase().includes(q) ?? false),
      );
      return inHub || inPlaces;
    });
  }, [graph, typeFilter, search]);

  const activeHub = useMemo(() => {
    if (!graph) return null;
    return hubMap.get(activeHubId) ?? filteredHubs[0] ?? graph.hubs[0] ?? null;
  }, [graph, hubMap, activeHubId, filteredHubs]);

  // Build unified visual layout (Center + Layer 1 + Layer 2 with labels on BOTH layers!)
  const { centerLabel, centerSubtitle, centerColor, centerSlug, visualNodes, edges } =
    useMemo(() => {
      const cx = 560;
      const cy = 340;
      const nodes: VisualNode[] = [];
      const edgeList: Array<{
        id: string;
        x1: number;
        y1: number;
        x2: number;
        y2: number;
        label: string;
        layer: 1 | 2;
        color: string;
        highlighted: boolean;
      }> = [];

      if (focusMode === "entity" && entityEgo) {
        const c = entityEgo.center;
        const l1 = entityEgo.layer1;
        const l1Map = new Map<string, VisualNode>();

        l1.forEach((item, idx) => {
          const angle = (idx / Math.max(l1.length, 1)) * Math.PI * 2 - Math.PI / 2;
          const rx = l1.length > 7 ? 245 : 225;
          const ry = l1.length > 7 ? 175 : 165;
          const x = cx + rx * Math.cos(angle);
          const y = cy + ry * Math.sin(angle);
          const col = item.kind === "hub" ? getHubColors(item.category) : DEFAULT_HUB_COLOR;
          const vNode: VisualNode = {
            id: item.id,
            kind: item.kind,
            layer: 1,
            slugCs: item.slugCs ?? undefined,
            slugEn: item.slugEn ?? undefined,
            hubId: item.hubId ?? undefined,
            label: getNodeName(item, locale),
            sublabel:
              item.kind === "hub"
                ? getTypeLabel(item.category, locale)
                : (item.municipality ?? (item.elevationM ? `${item.elevationM} m` : "")),
            relation: getRelationText(item, locale),
            typeColor: col.fill,
            typeLight: col.light,
            typeBorder: col.border,
            x,
            y,
            elevationM: item.elevationM,
            municipality: item.municipality,
            imageUrl: item.imageUrl,
          };
          nodes.push(vNode);
          l1Map.set(vNode.id, vNode);
          edgeList.push({
            id: `e1-${vNode.id}`,
            x1: cx,
            y1: cy,
            x2: x,
            y2: y,
            label: vNode.relation,
            layer: 1,
            color: col.fill,
            highlighted: selectedNodeId === vNode.id,
          });
        });

        if (showOuterLayer) {
          const l2 = entityEgo.layer2;
          const siblingTotals = new Map<string, number>();
          const siblingSeen = new Map<string, number>();
          for (const item of l2) {
            const key = item.parentId ?? "__root__";
            siblingTotals.set(key, (siblingTotals.get(key) ?? 0) + 1);
          }
          l2.forEach((item, idx) => {
            const parent = item.parentId ? l1Map.get(item.parentId) : undefined;
            const groupKey = item.parentId ?? "__root__";
            const siblingIdx = siblingSeen.get(groupKey) ?? 0;
            siblingSeen.set(groupKey, siblingIdx + 1);
            const siblingCount = siblingTotals.get(groupKey) ?? 1;
            const fanOffset = (siblingIdx - (siblingCount - 1) / 2) * 0.28;
            const baseAngle = parent
              ? Math.atan2(parent.y - cy, parent.x - cx) + fanOffset
              : (idx / Math.max(l2.length, 1)) * Math.PI * 2 - Math.PI / 4;
            const radialBump = siblingCount > 2 && siblingIdx % 2 === 1 ? 36 : 0;
            const x = cx + (445 + radialBump) * Math.cos(baseAngle);
            const y = cy + (285 + radialBump * 0.65) * Math.sin(baseAngle);
            const col = item.kind === "hub" ? getHubColors(item.category) : getHubColors("nature");
            const vNode: VisualNode = {
              id: item.id,
              kind: item.kind,
              layer: 2,
              slugCs: item.slugCs ?? undefined,
              slugEn: item.slugEn ?? undefined,
              hubId: item.hubId ?? undefined,
              label: getNodeName(item, locale),
              sublabel:
                item.kind === "hub"
                  ? getTypeLabel(item.category, locale)
                  : (item.municipality ?? (item.elevationM ? `${item.elevationM} m` : "")),
              relation: getRelationText(item, locale),
              typeColor: col.fill,
              typeLight: col.light,
              typeBorder: col.border,
              x,
              y,
              parentId: parent?.id,
              elevationM: item.elevationM,
              municipality: item.municipality,
              imageUrl: item.imageUrl,
            };
            nodes.push(vNode);
            if (parent) {
              edgeList.push({
                id: `e2-${vNode.id}`,
                x1: parent.x,
                y1: parent.y,
                x2: x,
                y2: y,
                label: vNode.relation,
                layer: 2,
                color: col.fill,
                highlighted: selectedNodeId === vNode.id || selectedNodeId === parent.id,
              });
            }
          });
        }

        return {
          centerLabel: getNodeName(c, locale),
          centerSubtitle:
            [c.municipality, c.elevationM ? `${c.elevationM} m n. m.` : null]
              .filter(Boolean)
              .join(" · ") ||
            tLocale(locale, {
              cs: "Zaměřená entita",
              en: "Focused entity",
              de: "Fokussierter Eintrag",
            }),
          centerColor: DEFAULT_HUB_COLOR,
          centerSlug: pickLocalized(locale, c.slugCs, c.slugEn),
          visualNodes: nodes,
          edges: edgeList,
        };
      }

      // Topic Hub Mode
      if (!activeHub) {
        return {
          centerLabel: "",
          centerSubtitle: "",
          centerColor: DEFAULT_HUB_COLOR,
          centerSlug: null as string | null,
          visualNodes: nodes,
          edges: edgeList,
        };
      }

      const hubCol = getHubColors(activeHub.type);
      const l1Places = activeHub.places;
      const l1Map = new Map<string, VisualNode>();

      l1Places.forEach((p, idx) => {
        const angle = (idx / Math.max(l1Places.length, 1)) * Math.PI * 2 - Math.PI / 2;
        const rx = l1Places.length > 7 ? 245 : 225;
        const ry = l1Places.length > 7 ? 175 : 165;
        const x = cx + rx * Math.cos(angle);
        const y = cy + ry * Math.sin(angle);
        const vNode: VisualNode = {
          id: `place:${p.slugCs}`,
          kind: "place",
          layer: 1,
          slugCs: p.slugCs,
          slugEn: p.slugEn,
          label: getNodeName(p, locale),
          sublabel: p.municipality ?? (p.elevationM ? `${p.elevationM} m` : ""),
          relation: getRelationText(p, locale),
          typeColor: hubCol.fill,
          typeLight: hubCol.light,
          typeBorder: hubCol.border,
          x,
          y,
          elevationM: p.elevationM,
          municipality: p.municipality,
          imageUrl: p.imageUrl,
        };
        nodes.push(vNode);
        l1Map.set(vNode.id, vNode);
        edgeList.push({
          id: `e1-${vNode.id}`,
          x1: cx,
          y1: cy,
          x2: x,
          y2: y,
          label: vNode.relation,
          layer: 1,
          color: hubCol.fill,
          highlighted: selectedNodeId === vNode.id,
        });
      });

      if (showOuterLayer) {
        const outerHubConnections = new Map<
          string,
          { hub: GraphHub; viaPlace: VisualNode; relation: string }
        >();
        for (const p of l1Places) {
          const viaNode = l1Map.get(`place:${p.slugCs}`);
          if (!viaNode) continue;
          for (const otherId of p.sharedHubIds) {
            if (otherId === activeHub.id || outerHubConnections.has(otherId)) continue;
            const otherHub = hubMap.get(otherId);
            if (!otherHub) continue;
            const peerPlace = otherHub.places.find((pl) => pl.slugCs === p.slugCs);
            outerHubConnections.set(otherId, {
              hub: otherHub,
              viaPlace: viaNode,
              relation: peerPlace
                ? getRelationText(peerPlace, locale)
                : tLocale(locale, {
                    cs: `společné místo · ${viaNode.label}`,
                    en: `shared place · ${viaNode.label}`,
                    de: `gemeinsamer Ort · ${viaNode.label}`,
                  }),
            });
          }
        }

        const outerEntries = Array.from(outerHubConnections.values()).slice(0, 8);
        outerEntries.forEach((entry, idx) => {
          const angle = (idx / Math.max(outerEntries.length, 1)) * Math.PI * 2 - Math.PI / 4;
          const x = cx + 445 * Math.cos(angle);
          const y = cy + 285 * Math.sin(angle);
          const oCol = getHubColors(entry.hub.type);
          const vNode: VisualNode = {
            id: `hub:${entry.hub.id}`,
            kind: "hub",
            layer: 2,
            hubId: entry.hub.id,
            label: getHubTitle(entry.hub, locale),
            sublabel: getTypeLabel(entry.hub.type, locale),
            relation: entry.relation,
            typeColor: oCol.fill,
            typeLight: oCol.light,
            typeBorder: oCol.border,
            x,
            y,
            parentId: entry.viaPlace.id,
          };
          nodes.push(vNode);
          edgeList.push({
            id: `e2-${vNode.id}`,
            x1: entry.viaPlace.x,
            y1: entry.viaPlace.y,
            x2: x,
            y2: y,
            label: entry.relation,
            layer: 2,
            color: oCol.fill,
            highlighted: selectedNodeId === vNode.id || selectedNodeId === entry.viaPlace.id,
          });
        });
      }

      return {
        centerLabel: getHubTitle(activeHub, locale),
        centerSubtitle: activeHub.period,
        centerColor: hubCol,
        centerSlug: null as string | null,
        visualNodes: nodes,
        edges: edgeList,
      };
    }, [focusMode, entityEgo, activeHub, hubMap, locale, showOuterLayer, selectedNodeId]);

  const selectedNode = useMemo(
    () => visualNodes.find((n) => n.id === selectedNodeId) ?? null,
    [visualNodes, selectedNodeId],
  );

  // Pan & Wheel handlers (native non-passive wheel listener prevents page scroll!)
  const svgCanvasRef = useRef<SVGSVGElement | null>(null);

  useEffect(() => {
    const el = svgCanvasRef.current;
    if (!el) return;
    const onNativeWheel = (e: WheelEvent) => {
      if (e.ctrlKey || e.metaKey) return;
      e.preventDefault();
      e.stopPropagation();
      const factor = e.deltaY < 0 ? 1.14 : 0.88;
      setZoom((z) => Math.max(0.55, Math.min(2.6, Number((z * factor).toFixed(2)))));
    };
    el.addEventListener("wheel", onNativeWheel, { passive: false });
    return () => el.removeEventListener("wheel", onNativeWheel);
  }, [loading, isMaximized]);

  const handlePointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    if ((e.target as Element).closest("[data-graph-node]")) return;
    setIsDragging(true);
    dragStartRef.current = { x: e.clientX, y: e.clientY, panX: pan.x, panY: pan.y };
  };

  const handlePointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!isDragging || !dragStartRef.current) return;
    const dx = (e.clientX - dragStartRef.current.x) / zoom;
    const dy = (e.clientY - dragStartRef.current.y) / zoom;
    setPan({ x: dragStartRef.current.panX + dx, y: dragStartRef.current.panY + dy });
  };

  const handlePointerUp = () => {
    setIsDragging(false);
    dragStartRef.current = null;
  };

  if (loading) {
    return (
      <AppStack align="center" justify="center" gap="sm" style={{ minHeight: "48vh" }}>
        <AppLoader size="lg" color="spruce" />
        <AppText size="sm" c="dimmed">
          {tLocale(locale, {
            cs: "Načítám vícevrstvý graf souvislostí Šumavy…",
            en: "Loading Šumava multi-layer connections graph…",
            de: "Lade mehrschichtigen Beziehungsgraphen des Böhmerwalds…",
          })}
        </AppText>
      </AppStack>
    );
  }

  const graphCanvasSection = (
    <AppCard
      withBorder
      padding="md"
      radius={isMaximized ? 0 : "lg"}
      style={{
        background: "#ffffff",
        position: isMaximized ? "fixed" : "relative",
        inset: isMaximized ? 0 : undefined,
        zIndex: isMaximized ? 900 : 1,
        height: isMaximized ? "100dvh" : undefined,
        display: "flex",
        flexDirection: "column",
        overflow: "hidden",
      }}
    >
      {/* Top Graph Header + Map-style Zoom/Maximize Toolbar */}
      <AppGroup justify="space-between" align="center" wrap="wrap" gap="sm" mb="xs">
        <AppGroup gap="xs" wrap="wrap">
          <AppBadge color={centerColor.badge} variant="filled" size="md">
            <AppGroup gap={5} wrap="nowrap">
              <UiIcon
                name={focusMode === "entity" ? "focus" : getTypeIcon(activeHub?.type ?? "all")}
                size={13}
              />
              <span>
                {focusMode === "entity"
                  ? tLocale(locale, { cs: "Graf entity", en: "Entity Graph", de: "Eintragsgraph" })
                  : getTypeLabel(activeHub?.type ?? "all", locale)}
              </span>
            </AppGroup>
          </AppBadge>
          <AppTitle order={3} style={{ fontSize: "1.15rem", margin: 0 }}>
            {centerLabel}
          </AppTitle>
          {centerSubtitle && (
            <AppBadge variant="light" color="gray" size="sm">
              {centerSubtitle}
            </AppBadge>
          )}
          {centerSlug && (
            <Link href={`/${locale}/places/${centerSlug}`} style={{ textDecoration: "none" }}>
              <AppButton size="xs" variant="light" color="spruce">
                <AppGroup gap={5} wrap="nowrap">
                  <span>
                    {tLocale(locale, { cs: "Detail místa", en: "Place detail", de: "Ortsdetail" })}
                  </span>
                  <UiIcon name="arrowRight" size={13} />
                </AppGroup>
              </AppButton>
            </Link>
          )}
        </AppGroup>

        {/* Map-like zoom, layer toggle & maximize controls */}
        <AppGroup gap={6} wrap="wrap">
          <AppButton
            size="xs"
            variant={showOuterLayer ? "filled" : "light"}
            color="spruce"
            onClick={() => setShowOuterLayer((v) => !v)}
          >
            <AppGroup gap={5} wrap="nowrap">
              <UiIcon name="layers" size={14} />
              <span>
                {showOuterLayer
                  ? tLocale(locale, {
                      cs: "2. vrstva: zapnuta",
                      en: "Layer 2: on",
                      de: "Ebene 2: an",
                    })
                  : tLocale(locale, {
                      cs: "2. vrstva: vypnuta",
                      en: "Layer 2: off",
                      de: "Ebene 2: aus",
                    })}
              </span>
            </AppGroup>
          </AppButton>
          <AppButton
            size="xs"
            variant="default"
            onClick={() => setZoom((z) => Math.min(2.6, Number((z * 1.2).toFixed(2))))}
            aria-label={tLocale(locale, { cs: "Přiblížit graf", en: "Zoom in", de: "Vergrößern" })}
          >
            <UiIcon name="zoomIn" size={15} />
          </AppButton>
          <AppButton
            size="xs"
            variant="default"
            onClick={() => setZoom((z) => Math.max(0.55, Number((z / 1.2).toFixed(2))))}
            aria-label={tLocale(locale, { cs: "Oddálit graf", en: "Zoom out", de: "Verkleinern" })}
          >
            <UiIcon name="zoomOut" size={15} />
          </AppButton>
          <AppButton
            size="xs"
            variant="default"
            onClick={() => {
              setZoom(1);
              setPan({ x: 0, y: 0 });
            }}
            aria-label={tLocale(locale, {
              cs: "Vycentrovat graf",
              en: "Reset view",
              de: "Ansicht zurücksetzen",
            })}
          >
            <AppGroup gap={4} wrap="nowrap">
              <UiIcon name="focus" size={14} />
              <span>{Math.round(zoom * 100)}%</span>
            </AppGroup>
          </AppButton>
          <AppButton size="xs" variant="default" onClick={() => setIsMaximized((v) => !v)}>
            <AppGroup gap={5} wrap="nowrap">
              <UiIcon name={isMaximized ? "minimize" : "maximize"} size={14} />
              <span>
                {isMaximized
                  ? tLocale(locale, {
                      cs: "Zmenšit (Esc)",
                      en: "Exit (Esc)",
                      de: "Verkleinern (Esc)",
                    })
                  : tLocale(locale, { cs: "Maximalizovat", en: "Maximize", de: "Maximieren" })}
              </span>
            </AppGroup>
          </AppButton>
        </AppGroup>
      </AppGroup>

      {/* Interactive Zoomable & Pannable SVG Canvas */}
      <div
        style={{
          position: "relative",
          flex: 1,
          minHeight: isMaximized ? "calc(100dvh - 110px)" : 540,
          borderRadius: 12,
          border: "1px solid #e2ebe5",
          background: "radial-gradient(circle at 50% 48%, #f7fbf8 0%, #eef5f0 100%)",
          overflow: "hidden",
          overscrollBehavior: "contain",
        }}
      >
        {entityLoading && (
          <div
            style={{
              position: "absolute",
              inset: 0,
              zIndex: 20,
              background: "rgba(255,255,255,0.82)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              flexDirection: "column",
              gap: 10,
            }}
          >
            <AppLoader size="md" color="spruce" />
            <AppText size="sm" c="dimmed">
              {tLocale(locale, {
                cs: "Sestavuji 2vrstvý graf souvislostí pro entitu…",
                en: "Building 2-layer graph for entity…",
                de: "Erstelle 2-Ebenen-Graph für Eintrag…",
              })}
            </AppText>
          </div>
        )}

        <svg
          ref={svgCanvasRef}
          viewBox="0 0 1120 680"
          width="100%"
          height="100%"
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerLeave={handlePointerUp}
          style={{
            display: "block",
            width: "100%",
            height: isMaximized ? "calc(100dvh - 110px)" : 540,
            cursor: isDragging ? "grabbing" : "grab",
            userSelect: "none",
            touchAction: "none",
          }}
        >
          <g
            transform={`translate(560, 340) scale(${zoom}) translate(${-560 + pan.x}, ${-340 + pan.y})`}
          >
            {/* Subtle concentric layer guide rings */}
            <circle
              cx={560}
              cy={340}
              r={205}
              fill="none"
              stroke="#d5e4da"
              strokeDasharray="4 6"
              strokeWidth={1.2}
            />
            {showOuterLayer && (
              <circle
                cx={560}
                cy={340}
                r={370}
                fill="none"
                stroke="#dce7e0"
                strokeDasharray="6 8"
                strokeWidth={1.2}
              />
            )}

            {/* Edges + Edge Labels for BOTH Layer 1 AND Layer 2 */}
            {edges.map((e) => {
              const mx = (e.x1 + e.x2) / 2;
              const my = (e.y1 + e.y2) / 2;
              const shortLabel = e.label.length > 26 ? `${e.label.slice(0, 24)}…` : e.label;
              const pillW = Math.max(76, shortLabel.length * 5.6 + 14);
              return (
                <g key={e.id}>
                  <line
                    x1={e.x1}
                    y1={e.y1}
                    x2={e.x2}
                    y2={e.y2}
                    stroke={e.highlighted ? e.color : e.layer === 1 ? "#8eb29d" : "#a9bfd0"}
                    strokeWidth={e.highlighted ? 2.8 : e.layer === 1 ? 1.8 : 1.4}
                    strokeDasharray={e.layer === 2 ? "6 4" : undefined}
                    opacity={e.highlighted ? 1 : 0.85}
                  />
                  <rect
                    x={mx - pillW / 2}
                    y={my - 9}
                    width={pillW}
                    height={18}
                    rx={9}
                    fill={e.highlighted ? e.color : "rgba(255,255,255,0.95)"}
                    stroke={e.layer === 1 ? "#c9ddd0" : "#cddce6"}
                    strokeWidth={1}
                  />
                  <text
                    x={mx}
                    y={my + 3.5}
                    textAnchor="middle"
                    fontSize={9.5}
                    fontWeight={600}
                    fill={e.highlighted ? "#ffffff" : "#3a5446"}
                  >
                    {shortLabel}
                  </text>
                </g>
              );
            })}

            {/* Center Node */}
            <g>
              <rect
                x={560 - 104}
                y={340 - 34}
                width={208}
                height={68}
                rx={18}
                fill={centerColor.fill}
                stroke="#ffffff"
                strokeWidth={3}
              />
              <text
                x={560}
                y={335}
                textAnchor="middle"
                fontSize={13.5}
                fontWeight={800}
                fill="#ffffff"
              >
                {centerLabel.length > 26 ? `${centerLabel.slice(0, 24)}…` : centerLabel}
              </text>
              <text
                x={560}
                y={354}
                textAnchor="middle"
                fontSize={10.5}
                fill="rgba(255,255,255,0.88)"
              >
                {centerSubtitle.length > 30 ? `${centerSubtitle.slice(0, 28)}…` : centerSubtitle}
              </text>
            </g>

            {/* Layer 1 & Layer 2 Nodes — UNIFIED click behavior! */}
            {visualNodes.map((n) => {
              const isSelected = selectedNodeId === n.id;
              const w = n.layer === 1 ? 156 : 146;
              const h = n.layer === 1 ? 46 : 42;
              const shortName = n.label.length > 20 ? `${n.label.slice(0, 18)}…` : n.label;
              const shortSub = n.sublabel.length > 22 ? `${n.sublabel.slice(0, 20)}…` : n.sublabel;
              return (
                <g
                  key={n.id}
                  data-graph-node="true"
                  role="button"
                  tabIndex={0}
                  onClick={(ev) => {
                    ev.stopPropagation();
                    setSelectedNodeId(n.id);
                  }}
                  onKeyDown={(ev) => {
                    if (ev.key === "Enter" || ev.key === " ") {
                      ev.preventDefault();
                      setSelectedNodeId(n.id);
                    }
                  }}
                  style={{ cursor: "pointer" }}
                >
                  <rect
                    x={n.x - w / 2}
                    y={n.y - h / 2}
                    width={w}
                    height={h}
                    rx={n.kind === "hub" ? 20 : 12}
                    fill={isSelected ? n.typeColor : n.typeLight}
                    stroke={isSelected ? "#10281c" : n.typeBorder}
                    strokeWidth={isSelected ? 2.6 : 1.6}
                  />
                  <text
                    x={n.x}
                    y={n.y - (shortSub ? 3 : -4)}
                    textAnchor="middle"
                    fontSize={n.layer === 1 ? 11.5 : 10.5}
                    fontWeight={700}
                    fill={isSelected ? "#ffffff" : "#152b1f"}
                  >
                    {shortName}
                  </text>
                  {shortSub && (
                    <text
                      x={n.x}
                      y={n.y + 12}
                      textAnchor="middle"
                      fontSize={9.5}
                      fill={isSelected ? "rgba(255,255,255,0.9)" : "#4c6658"}
                    >
                      {shortSub}
                    </text>
                  )}
                </g>
              );
            })}
          </g>
        </svg>

        {/* Bottom-left Legend & Hint */}
        <div
          style={{
            position: "absolute",
            left: 12,
            bottom: 12,
            background: "rgba(255,255,255,0.92)",
            backdropFilter: "blur(6px)",
            border: "1px solid #d7e5dc",
            borderRadius: 10,
            padding: "6px 10px",
            pointerEvents: "none",
          }}
        >
          <AppText size="xs" c="dimmed">
            {tLocale(locale, {
              cs: "Kolečko myši = zoom · Tažení = posun · Klik na libovolný uzel = náhled & Zaměřit",
              en: "Scroll = zoom · Drag = pan · Click any node = preview & Focus",
              de: "Mausrad = Zoom · Ziehen = Verschieben · Klick auf Knoten = Vorschau & Fokussieren",
            })}
          </AppText>
        </div>

        {/* Bottom-right Unified Node Action Card with "Zaměřit" (Focus) Button! */}
        {selectedNode && (
          <AppCard
            withBorder
            shadow="md"
            padding="sm"
            radius="md"
            style={{
              position: "absolute",
              right: 14,
              bottom: 14,
              width: "min(330px, calc(100% - 28px))",
              background: "rgba(255,255,255,0.98)",
              borderColor: selectedNode.typeBorder,
              zIndex: 15,
            }}
          >
            <AppStack gap={8}>
              <AppGroup justify="space-between" align="flex-start" wrap="nowrap" gap="xs">
                <AppStack gap={2} style={{ minWidth: 0 }}>
                  <AppGroup gap={6}>
                    <AppBadge size="xs" variant="light" color="spruce">
                      {selectedNode.layer === 1
                        ? tLocale(locale, { cs: "1. vrstva", en: "Layer 1", de: "Ebene 1" })
                        : tLocale(locale, { cs: "2. vrstva", en: "Layer 2", de: "Ebene 2" })}
                    </AppBadge>
                    <AppBadge size="xs" variant="outline" color="gray">
                      {selectedNode.kind === "hub"
                        ? tLocale(locale, { cs: "Téma", en: "Topic", de: "Thema" })
                        : tLocale(locale, { cs: "Entita", en: "Entity", de: "Eintrag" })}
                    </AppBadge>
                  </AppGroup>
                  <AppText fw={700} size="sm" lineClamp={2}>
                    {selectedNode.label}
                  </AppText>
                  <AppText size="xs" c="dimmed">
                    {selectedNode.relation}
                  </AppText>
                </AppStack>
                <button
                  type="button"
                  onClick={() => setSelectedNodeId(null)}
                  aria-label={tLocale(locale, { cs: "Zavřít", en: "Close", de: "Schließen" })}
                  style={{
                    border: "none",
                    background: "transparent",
                    cursor: "pointer",
                    color: "#55685d",
                    padding: 4,
                  }}
                >
                  <UiIcon name="close" size={16} />
                </button>
              </AppGroup>

              <AppGroup gap="xs" wrap="wrap">
                <AppButton
                  size="xs"
                  color="spruce"
                  onClick={() => {
                    if (selectedNode.kind === "hub" && selectedNode.hubId) {
                      focusHub(selectedNode.hubId);
                    } else if (selectedNode.slugCs) {
                      focusEntity(selectedNode.slugCs);
                    }
                  }}
                >
                  <AppGroup gap={5} wrap="nowrap">
                    <UiIcon name="focus" size={14} />
                    <span>
                      {tLocale(locale, {
                        cs: "Zaměřit v grafu",
                        en: "Focus in graph",
                        de: "Im Graph fokussieren",
                      })}
                    </span>
                  </AppGroup>
                </AppButton>

                {selectedNode.kind === "place" && (selectedNode.slugCs || selectedNode.slugEn) && (
                  <Link
                    href={`/${locale}/places/${pickLocalized(
                      locale,
                      selectedNode.slugCs ?? "",
                      selectedNode.slugEn ?? selectedNode.slugCs ?? "",
                    )}`}
                    style={{ textDecoration: "none" }}
                  >
                    <AppButton size="xs" variant="light" color="spruce">
                      <AppGroup gap={5} wrap="nowrap">
                        <span>
                          {tLocale(locale, {
                            cs: "Otevřít detail",
                            en: "Open detail",
                            de: "Detail öffnen",
                          })}
                        </span>
                        <UiIcon name="arrowRight" size={13} />
                      </AppGroup>
                    </AppButton>
                  </Link>
                )}
              </AppGroup>
            </AppStack>
          </AppCard>
        )}
      </div>
    </AppCard>
  );

  return (
    <AppStack gap="lg">
      {/* 1. Universal Search Bar ABOVE all categories — searches topics + ALL 33,976 places! */}
      <AppCard withBorder padding="md" radius="lg" style={{ background: "#ffffff" }}>
        <AppStack gap="md">
          <AppGroup justify="space-between" align="center" wrap="wrap" gap="sm">
            <AppTextInput
              value={search}
              onChange={(e) => setSearch(e.currentTarget.value)}
              placeholder={tLocale(locale, {
                cs: "Hledat jakoukoli ze 33 976 šumavských entit nebo téma (např. Bučina, Kašperk, Karel IV., Pivovar Lyer)…",
                en: "Search any of 33,976 Šumava entities or topics (e.g. Bučina, Kašperk, Charles IV, Lyer Brewery)…",
                de: "Suche nach einem der 33.976 Böhmerwald-Einträge oder Themen (z. B. Bučina, Kašperk, Karl IV.)…",
              })}
              leftSection={<UiIcon name="search" size={16} />}
              rightSection={
                search ? (
                  <button
                    type="button"
                    onClick={() => {
                      setSearch("");
                      setPlaceSearchHits([]);
                    }}
                    aria-label={tLocale(locale, { cs: "Vymazat", en: "Clear", de: "Löschen" })}
                    style={{
                      border: "none",
                      background: "transparent",
                      cursor: "pointer",
                      color: "#55685d",
                    }}
                  >
                    <UiIcon name="close" size={15} />
                  </button>
                ) : null
              }
              style={{ flex: 1, minWidth: 260 }}
            />
            {graph && (
              <AppGroup gap="xs">
                <AppBadge variant="light" color="spruce" size="md">
                  <AppGroup gap={4} wrap="nowrap">
                    <UiIcon name="sparkles" size={13} />
                    <span>
                      {graph.totalHubs}{" "}
                      {tLocale(locale, { cs: "témat", en: "topics", de: "Themen" })}
                    </span>
                  </AppGroup>
                </AppBadge>
                <AppBadge variant="light" color="teal" size="md">
                  <AppGroup gap={4} wrap="nowrap">
                    <UiIcon name="link" size={13} />
                    <span>
                      {graph.totalConnections}+{" "}
                      {tLocale(locale, {
                        cs: "kurátorovaných vazeb",
                        en: "curated links",
                        de: "Verknüpfungen",
                      })}
                    </span>
                  </AppGroup>
                </AppBadge>
              </AppGroup>
            )}
          </AppGroup>

          {/* Instant DB entity search dropdown results */}
          {(searchingPlaces || placeSearchHits.length > 0) && (
            <AppCard withBorder padding="xs" radius="md" style={{ background: "#f7fbf8" }}>
              <AppStack gap={6}>
                <AppText size="xs" fw={700} c="dimmed">
                  {searchingPlaces
                    ? tLocale(locale, {
                        cs: "Hledám ve 33 976 entitách Šumavy…",
                        en: "Searching 33,976 Šumava entities…",
                        de: "Suche in 33.976 Einträgen…",
                      })
                    : tLocale(locale, {
                        cs: "Nalezené entity — kliknutím zaměř graf přímo na místo:",
                        en: "Matching entities — click to focus the graph directly on this place:",
                        de: "Passende Einträge — klicken zum Fokussieren im Graphen:",
                      })}
                </AppText>
                <AppGroup gap={6} wrap="wrap">
                  {placeSearchHits.map((hit) => (
                    <AppButton
                      key={hit.slugCs}
                      size="xs"
                      variant="light"
                      color="spruce"
                      onClick={() => focusEntity(hit.slugCs)}
                    >
                      <AppGroup gap={5} wrap="nowrap">
                        <UiIcon name="focus" size={13} />
                        <span>{pickLocalized(locale, hit.nameCs, hit.nameEn)}</span>
                      </AppGroup>
                    </AppButton>
                  ))}
                </AppGroup>
              </AppStack>
            </AppCard>
          )}

          <AppDivider />

          {/* 2. Category Filters with Icons */}
          <AppStack gap={8}>
            <AppText size="xs" fw={700} c="dimmed" tt="uppercase">
              {tLocale(locale, {
                cs: "Kategorie témat",
                en: "Topic categories",
                de: "Themenkategorien",
              })}
            </AppText>
            <AppGroup gap={8} wrap="wrap">
              {(
                ["all", "person", "culture", "event", "architecture", "craft", "nature"] as const
              ).map((typeKey) => {
                const active = typeFilter === typeKey;
                return (
                  <AppButton
                    key={typeKey}
                    size="xs"
                    variant={active ? "filled" : "light"}
                    color={typeKey === "all" ? "spruce" : getHubColors(typeKey).badge}
                    onClick={() => setTypeFilter(typeKey)}
                  >
                    <AppGroup gap={5} wrap="nowrap">
                      <UiIcon name={getTypeIcon(typeKey)} size={14} />
                      <span>{getTypeLabel(typeKey, locale)}</span>
                    </AppGroup>
                  </AppButton>
                );
              })}
            </AppGroup>
          </AppStack>

          <AppDivider />

          {/* 3. Quick Topic Selection Pills */}
          <AppStack gap={8}>
            <AppText size="xs" fw={700} c="dimmed" tt="uppercase">
              {tLocale(locale, {
                cs: "Rychlý výběr příběhu / okruhu",
                en: "Quick topic selection",
                de: "Schnellauswahl Thema",
              })}
            </AppText>
            <AppGroup gap={8} wrap="wrap">
              {filteredHubs.map((hub) => {
                const isSelected = focusMode === "hub" && activeHub?.id === hub.id;
                const col = getHubColors(hub.type);
                return (
                  <button
                    key={hub.id}
                    type="button"
                    className="poklady-hover-chip"
                    onClick={() => focusHub(hub.id)}
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: 6,
                      padding: "6px 12px",
                      borderRadius: 999,
                      border: `1.5px solid ${isSelected ? col.fill : col.border}`,
                      background: isSelected ? col.fill : col.light,
                      color: isSelected ? "#ffffff" : "#163022",
                      fontSize: "0.82rem",
                      fontWeight: 600,
                      cursor: "pointer",
                    }}
                  >
                    <UiIcon name={getTypeIcon(hub.type)} size={13} />
                    <span>{getHubTitle(hub, locale)}</span>
                    <span style={{ opacity: 0.75, fontSize: "0.75rem" }}>
                      ({hub.places.length})
                    </span>
                  </button>
                );
              })}
            </AppGroup>
          </AppStack>
        </AppStack>
      </AppCard>

      {/* 4. Interactive 2-Layer Zoomable Graph Canvas */}
      {graphCanvasSection}

      {/* 5. Contextual Story Summary + Connected Cards Below */}
      {focusMode === "hub" && activeHub && (
        <AppCard withBorder padding="md" radius="lg" style={{ background: "#ffffff" }}>
          <AppStack gap="md">
            <AppGroup justify="space-between" align="flex-start" wrap="wrap" gap="sm">
              <AppStack gap={4} style={{ maxWidth: 820 }}>
                <AppTitle order={4}>{getHubTitle(activeHub, locale)}</AppTitle>
                <AppText size="sm" c="dimmed">
                  {getHubDescription(activeHub, locale)}
                </AppText>
              </AppStack>
              <AppBadge variant="light" color="gray" size="md">
                {activeHub.period}
              </AppBadge>
            </AppGroup>

            <AppDivider />

            <AppSimpleGrid cols={{ base: 1, sm: 2, lg: 3 }} spacing="sm">
              {activeHub.places.map((p) => {
                const slug = pickLocalized(locale, p.slugCs, p.slugEn);
                return (
                  <AppCard
                    key={p.slugCs}
                    withBorder
                    padding="sm"
                    radius="md"
                    className="poklady-hover-card"
                  >
                    <AppStack gap={6}>
                      <AppGroup justify="space-between" align="flex-start" gap="xs">
                        <AppText fw={700} size="sm">
                          {getNodeName(p, locale)}
                        </AppText>
                        {p.elevationM && (
                          <AppBadge size="xs" variant="light" color="spruce">
                            {p.elevationM} m
                          </AppBadge>
                        )}
                      </AppGroup>
                      <AppText size="xs" c="dimmed">
                        {getRelationText(p, locale)}
                      </AppText>
                      <AppGroup gap="xs" mt={4}>
                        <AppButton
                          size="xs"
                          variant="light"
                          color="spruce"
                          onClick={() => focusEntity(p.slugCs)}
                        >
                          <AppGroup gap={4} wrap="nowrap">
                            <UiIcon name="focus" size={13} />
                            <span>
                              {tLocale(locale, { cs: "Zaměřit", en: "Focus", de: "Fokus" })}
                            </span>
                          </AppGroup>
                        </AppButton>
                        <Link href={`/${locale}/places/${slug}`} style={{ textDecoration: "none" }}>
                          <AppButton size="xs" variant="subtle" color="spruce">
                            <AppGroup gap={4} wrap="nowrap">
                              <span>
                                {tLocale(locale, { cs: "Detail", en: "Detail", de: "Detail" })}
                              </span>
                              <UiIcon name="arrowRight" size={13} />
                            </AppGroup>
                          </AppButton>
                        </Link>
                      </AppGroup>
                    </AppStack>
                  </AppCard>
                );
              })}
            </AppSimpleGrid>
          </AppStack>
        </AppCard>
      )}
    </AppStack>
  );
}
