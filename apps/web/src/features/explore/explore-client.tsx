"use client";

import type { PlaceSummaryDto } from "@poklady/api-client";
import {
  AppAnchor,
  AppBadge,
  AppButton,
  AppDataTable,
  AppDrawer,
  AppGroup,
  AppSegmentedControl,
  AppStack,
  AppText,
  AppTextInput,
  type AppTableColumn,
} from "@poklady/ui";
import Link from "next/link";
import { useMemo, useState } from "react";
import { getMessages, pickLocalized, type Locale } from "@/lib/i18n";
import { SumavaMap } from "@/lib/map";

export function ExploreClient({
  locale,
  initialPlaces,
}: {
  locale: Locale;
  initialPlaces: PlaceSummaryDto[];
}) {
  const t = getMessages(locale);
  const [search, setSearch] = useState("");
  const [kindFilter, setKindFilter] = useState("all");
  const [viewMode, setViewMode] = useState("map");
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return initialPlaces.filter((place) => {
      if (kindFilter !== "all" && place.kind !== kindFilter) return false;
      if (!q) return true;
      return (
        place.nameCs.toLowerCase().includes(q) ||
        place.nameEn.toLowerCase().includes(q) ||
        place.summaryCs.toLowerCase().includes(q) ||
        place.summaryEn.toLowerCase().includes(q) ||
        place.regionArea.toLowerCase().includes(q) ||
        place.productsCs.some((p) => p.toLowerCase().includes(q)) ||
        place.productsEn.some((p) => p.toLowerCase().includes(q))
      );
    });
  }, [initialPlaces, kindFilter, search]);

  const selectedPlace = useMemo(
    () =>
      filtered.find((p) => p.id === selectedId) ??
      initialPlaces.find((p) => p.id === selectedId) ??
      null,
    [filtered, initialPlaces, selectedId],
  );

  const columns = useMemo<AppTableColumn<PlaceSummaryDto>[]>(
    () => [
      {
        id: "name",
        header: t.explore.name,
        accessorFn: (row) => pickLocalized(locale, row.nameCs, row.nameEn),
        cell: (info) => {
          const row = info.row.original;
          const slug = pickLocalized(locale, row.slugCs, row.slugEn);
          return (
            <Link
              href={`/${locale}/places/${slug}`}
              onClick={(e) => e.stopPropagation()}
              style={{ fontWeight: 600, color: "#1e5233", textDecoration: "none" }}
            >
              {String(info.getValue())}
            </Link>
          );
        },
      },
      {
        id: "kind",
        header: t.explore.kind,
        accessorKey: "kind",
        cell: (info) => {
          const val = String(info.getValue());
          return (
            <AppBadge
              color={val === "attraction" ? "spruce" : val === "farm" ? "amber" : "violet"}
              variant="light"
            >
              {val}
            </AppBadge>
          );
        },
      },
      {
        id: "regionArea",
        header: t.explore.region,
        accessorKey: "regionArea",
      },
      {
        id: "elevationM",
        header: t.explore.elevation,
        accessorKey: "elevationM",
        cell: (info) => (info.getValue() ? `${String(info.getValue())} m` : "—"),
      },
    ],
    [locale, t.explore.elevation, t.explore.kind, t.explore.name, t.explore.region],
  );

  return (
    <AppStack gap="md">
      <AppGroup justify="space-between" wrap="wrap">
        <AppTextInput
          placeholder={t.explore.searchPlaceholder}
          value={search}
          onChange={(e) => setSearch(e.currentTarget.value)}
          style={{ flex: 1, minWidth: 240 }}
        />
        <AppSegmentedControl
          value={kindFilter}
          onChange={setKindFilter}
          data={[
            { label: t.explore.all, value: "all" },
            { label: t.explore.attractions, value: "attraction" },
            { label: t.explore.farms, value: "farm" },
            { label: t.explore.crafts, value: "craft" },
          ]}
        />
        <AppSegmentedControl
          value={viewMode}
          onChange={setViewMode}
          data={[
            { label: t.explore.mapView, value: "map" },
            { label: t.explore.tableView, value: "table" },
          ]}
        />
      </AppGroup>

      {viewMode === "map" ? (
        <SumavaMap
          height={520}
          selectedId={selectedId}
          onSelectMarker={(id) => setSelectedId(id)}
          markers={filtered.map((p) => ({
            id: p.id,
            label: pickLocalized(locale, p.nameCs, p.nameEn),
            latitude: p.latitude,
            longitude: p.longitude,
            kind: p.kind,
          }))}
        />
      ) : (
        <AppDataTable
          data={filtered}
          columns={columns}
          onRowClick={(row) => setSelectedId(row.id)}
        />
      )}

      <AppDrawer
        opened={Boolean(selectedPlace)}
        onClose={() => setSelectedId(null)}
        position="right"
        size="md"
        title={
          selectedPlace ? pickLocalized(locale, selectedPlace.nameCs, selectedPlace.nameEn) : ""
        }
      >
        {selectedPlace ? (
          <AppStack gap="md">
            <img
              src={selectedPlace.media.imageUrl}
              alt={pickLocalized(locale, selectedPlace.nameCs, selectedPlace.nameEn)}
              style={{ width: "100%", height: 210, objectFit: "cover", borderRadius: 8 }}
            />
            <AppText size="xs" c="dimmed">
              {t.detail.photoAttribution}: {selectedPlace.media.author} (
              {selectedPlace.media.license})
            </AppText>
            <AppText size="sm">
              {pickLocalized(locale, selectedPlace.summaryCs, selectedPlace.summaryEn)}
            </AppText>
            <AppGroup>
              <AppButton
                component={Link}
                href={`/${locale}/places/${pickLocalized(locale, selectedPlace.slugCs, selectedPlace.slugEn)}`}
              >
                {t.explore.openDetail}
              </AppButton>
              <AppButton
                component="a"
                href={selectedPlace.mapyCzUrl}
                target="_blank"
                rel="noopener noreferrer"
                variant="outline"
              >
                {t.explore.openMapyCz}
              </AppButton>
            </AppGroup>
            {selectedPlace.websiteUrl ? (
              <AppAnchor
                href={selectedPlace.websiteUrl}
                target="_blank"
                rel="noopener noreferrer"
                size="sm"
              >
                {t.detail.visitWebsite} →
              </AppAnchor>
            ) : null}
          </AppStack>
        ) : null}
      </AppDrawer>
    </AppStack>
  );
}
