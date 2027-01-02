"use client";

import type { PlaceSummaryDto } from "@poklady/api-client";
import {
  AppBadge,
  AppButton,
  AppCard,
  AppDataTable,
  AppGroup,
  AppLoader,
  AppSegmentedControl,
  AppSimpleGrid,
  AppStack,
  AppText,
  AppTextInput,
  EmptyState,
  ErrorState,
  LoadingSkeletonGrid,
  UiIcon,
  showErrorToast,
  type AppTableColumn,
} from "@poklady/ui";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { SmartImage } from "@/components/smart-image";
import { getCategoryMeta, localizeProducerText } from "@/lib/categories";
import { getMessages, pickLocalized, type Locale } from "@/lib/i18n";

const PAGE_SIZE = 24;

interface CatalogResponse {
  items: PlaceSummaryDto[];
  totalCount: number;
}

function getLocalizedKindLabel(kind: string, locale: Locale): string {
  if (locale === "cs") {
    switch (kind) {
      case "farm":
        return "Lokální farma";
      case "craft":
        return "Řemeslo & výroba";
      default:
        return "Památka & příroda";
    }
  }
  switch (kind) {
    case "farm":
      return "Local Farm";
    case "craft":
      return "Craft & Artisan";
    default:
      return "Heritage & Nature";
  }
}

function getKindColor(kind: string): string {
  if (kind === "farm") return "amber";
  if (kind === "craft") return "violet";
  return "spruce";
}

export function ExploreClient({
  locale,
  defaultKind = "farm",
  lockedCategory,
}: {
  locale: Locale;
  defaultKind?: string;
  lockedCategory?: string;
}) {
  const t = getMessages(locale);
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [kindFilter, setKindFilter] = useState(defaultKind);
  const [viewMode, setViewMode] = useState("cards");
  const [items, setItems] = useState<PlaceSummaryDto[]>([]);
  const [totalCount, setTotalCount] = useState<number>(0);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isLoadingMore, setIsLoadingMore] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const requestIdRef = useRef(0);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(search.trim());
    }, 220);
    return () => window.clearTimeout(timer);
  }, [search]);

  const fetchCatalog = useCallback(
    async (offset: number, append: boolean) => {
      const reqId = ++requestIdRef.current;
      if (append) {
        setIsLoadingMore(true);
      } else {
        setIsLoading(true);
        setErrorMsg(null);
      }

      try {
        const params = new URLSearchParams({
          limit: String(PAGE_SIZE),
          offset: String(offset),
        });
        if (lockedCategory) {
          params.set("category", lockedCategory);
        } else if (kindFilter !== "all") {
          params.set("kind", kindFilter);
        }
        if (debouncedSearch.length > 0) {
          params.set("q", debouncedSearch);
        }

        const res = await fetch(`/api/places?${params.toString()}`, {
          headers: { Accept: "application/json" },
        });
        if (!res.ok) {
          throw new Error(`HTTP ${res.status}`);
        }
        const data = (await res.json()) as CatalogResponse;
        if (reqId !== requestIdRef.current) return;

        setItems((prev) => {
          const combined = append ? [...prev, ...data.items] : data.items;
          const seen = new Set<string>();
          return combined.filter((p) => {
            const key = `${p.nameCs.trim().toLowerCase()}|${p.category}`;
            if (seen.has(key)) return false;
            seen.add(key);
            return true;
          });
        });
        setTotalCount(data.totalCount);
        setErrorMsg(null);
      } catch {
        if (reqId !== requestIdRef.current) return;
        const msg =
          locale === "cs"
            ? "Nepodařilo se načíst katalog míst a výrobců. Zkuste to prosím znovu."
            : "Failed to load the catalog of places and producers. Please try again.";
        setErrorMsg(msg);
        showErrorToast(
          msg,
          locale === "cs" ? "Chyba načítání katalogu" : "Catalog loading error",
          "catalog-fetch-error",
        );
      } finally {
        if (reqId === requestIdRef.current) {
          setIsLoading(false);
          setIsLoadingMore(false);
        }
      }
    },
    [debouncedSearch, kindFilter, lockedCategory, locale],
  );

  useEffect(() => {
    void fetchCatalog(0, false);
  }, [fetchCatalog]);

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
            <AppBadge color={getKindColor(val)} variant="light">
              {getLocalizedKindLabel(val, locale)}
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

  const hasMore = items.length < totalCount;

  return (
    <AppStack gap="md">
      <AppGroup justify="space-between" wrap="wrap" gap="sm">
        <AppTextInput
          placeholder={t.explore.searchPlaceholder}
          value={search}
          onChange={(e) => setSearch(e.currentTarget.value)}
          leftSection={<UiIcon name="search" size={16} />}
          rightSection={
            search ? (
              <button
                type="button"
                onClick={() => setSearch("")}
                aria-label={locale === "cs" ? "Vymazat hledání" : "Clear search"}
                style={{
                  border: "none",
                  background: "transparent",
                  cursor: "pointer",
                  color: "#55685d",
                  display: "inline-flex",
                  alignItems: "center",
                }}
              >
                <UiIcon name="close" size={15} />
              </button>
            ) : null
          }
          style={{ flex: 1, minWidth: 220 }}
        />
        {!lockedCategory && (
          <AppGroup gap={6} wrap="wrap">
            {[
              { label: t.explore.all, value: "all" },
              { label: t.explore.attractions, value: "attraction" },
              { label: t.explore.farms, value: "farm" },
              { label: t.explore.crafts, value: "craft" },
            ].map((opt) => {
              const active = kindFilter === opt.value;
              return (
                <AppButton
                  key={opt.value}
                  size="xs"
                  variant={active ? "filled" : "light"}
                  color="spruce"
                  onClick={() => setKindFilter(opt.value)}
                >
                  {opt.label}
                </AppButton>
              );
            })}
          </AppGroup>
        )}
        <AppSegmentedControl
          value={viewMode}
          onChange={setViewMode}
          data={[
            {
              label: locale === "cs" ? "Karty" : locale === "de" ? "Karten" : "Cards",
              value: "cards",
            },
            { label: t.explore.tableView, value: "table" },
          ]}
        />
      </AppGroup>

      <AppGroup justify="space-between" align="center" wrap="wrap" gap="xs">
        <AppText size="sm" c="dimmed">
          {isLoading
            ? locale === "cs"
              ? "Načítám katalog…"
              : locale === "de"
                ? "Katalog wird geladen…"
                : "Loading catalog…"
            : locale === "cs"
              ? `Zobrazeno ${items.length.toLocaleString("cs-CZ")} z ${totalCount.toLocaleString("cs-CZ")} míst`
              : locale === "de"
                ? `${items.length.toLocaleString("de-DE")} von ${totalCount.toLocaleString("de-DE")} Orten angezeigt`
                : `Showing ${items.length.toLocaleString("en-US")} of ${totalCount.toLocaleString("en-US")} places`}
        </AppText>
        <AppButton
          component={Link}
          href={`/${locale}`}
          size="xs"
          variant="light"
          color="spruce"
          leftSection={<UiIcon name="map" size={14} />}
        >
          {locale === "cs"
            ? "Otevřít interaktivní atlas"
            : locale === "de"
              ? "Interaktiven Atlas öffnen"
              : "Open interactive atlas"}
        </AppButton>
      </AppGroup>

      {errorMsg && items.length === 0 ? (
        <ErrorState
          title={locale === "cs" ? "Chyba načítání" : "Loading error"}
          message={errorMsg}
          retryLabel={locale === "cs" ? "Zkusit znovu" : "Try again"}
          onRetry={() => void fetchCatalog(0, false)}
        />
      ) : isLoading ? (
        <LoadingSkeletonGrid count={6} />
      ) : items.length === 0 ? (
        <EmptyState
          title={locale === "cs" ? "Žádné výsledky" : "No results found"}
          description={
            locale === "cs"
              ? "Zkuste změnit hledaný výraz nebo přepnout filtr kategorie."
              : "Try adjusting your search query or switching the category filter."
          }
        />
      ) : viewMode === "cards" ? (
        <AppSimpleGrid cols={{ base: 1, sm: 2, lg: 3 }} spacing="md">
          {items.map((place) => {
            const name = pickLocalized(locale, place.nameCs, place.nameEn);
            const summary = localizeProducerText(
              pickLocalized(locale, place.summaryCs, place.summaryEn),
              locale,
            );
            const slug = pickLocalized(locale, place.slugCs, place.slugEn);
            const products = (locale === "cs" ? place.productsCs : place.productsEn)?.map((pr) =>
              localizeProducerText(pr, locale),
            );
            const catMeta = getCategoryMeta(place.category, place.kind);
            const catLabel = locale === "cs" ? catMeta.singularCs : catMeta.singularEn;
            return (
              <AppCard
                key={place.id}
                padding="md"
                radius="md"
                withBorder
                className="poklady-hover-card"
                style={{
                  display: "flex",
                  flexDirection: "column",
                  justifyContent: "space-between",
                }}
              >
                <AppStack gap="xs">
                  {place.media?.imageUrl ? (
                    <Link href={`/${locale}/places/${slug}`} style={{ display: "block" }}>
                      <SmartImage
                        src={place.media.imageUrl}
                        alt={name}
                        height={168}
                        borderRadius={8}
                      />
                    </Link>
                  ) : (
                    <Link
                      href={`/${locale}/places/${slug}`}
                      aria-label={name}
                      style={{
                        display: "flex",
                        flexDirection: "column",
                        alignItems: "center",
                        justifyContent: "center",
                        gap: 8,
                        width: "100%",
                        height: 148,
                        borderRadius: 8,
                        textDecoration: "none",
                        background:
                          "linear-gradient(135deg, #eef5f0 0%, #e1ece5 60%, #edf2ea 100%)",
                        border: "1px solid #d6e4db",
                        color: "#2b6143",
                      }}
                    >
                      <div
                        style={{
                          width: 46,
                          height: 46,
                          borderRadius: 14,
                          background: "rgba(255,255,255,0.88)",
                          border: "1px solid #cfe0d5",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                        }}
                      >
                        <UiIcon name={catMeta.icon} size={22} />
                      </div>
                      <span
                        style={{
                          fontSize: 11,
                          fontWeight: 700,
                          letterSpacing: "0.04em",
                          opacity: 0.85,
                        }}
                      >
                        {catLabel}
                      </span>
                    </Link>
                  )}

                  <AppGroup justify="space-between" align="center" wrap="nowrap" gap="xs">
                    <AppBadge color={getKindColor(place.kind)} variant="light" size="sm">
                      <AppGroup gap={4} wrap="nowrap">
                        <UiIcon name={catMeta.icon} size={12} />
                        <span>{getLocalizedKindLabel(place.kind, locale)}</span>
                      </AppGroup>
                    </AppBadge>
                    {place.elevationM ? (
                      <AppGroup gap={3} wrap="nowrap">
                        <UiIcon name="mountain" size={12} style={{ color: "#55685d" }} />
                        <AppText size="xs" c="dimmed">
                          {place.elevationM} m n. m.
                        </AppText>
                      </AppGroup>
                    ) : null}
                  </AppGroup>

                  <Link
                    href={`/${locale}/places/${slug}`}
                    style={{
                      textDecoration: "none",
                      color: "#163d26",
                      fontWeight: 700,
                      fontSize: 16,
                      lineHeight: 1.3,
                    }}
                  >
                    {name}
                  </Link>

                  {summary ? (
                    <AppText size="xs" c="dimmed" lineClamp={3}>
                      {summary}
                    </AppText>
                  ) : null}

                  {products && products.length > 0 ? (
                    <AppGroup gap={4} wrap="wrap">
                      {products.slice(0, 3).map((prod) => (
                        <AppBadge key={prod} size="xs" variant="outline" color="amber">
                          {prod}
                        </AppBadge>
                      ))}
                    </AppGroup>
                  ) : null}
                </AppStack>

                <AppGroup gap="xs" mt="md">
                  <AppButton
                    component={Link}
                    href={`/${locale}/places/${slug}`}
                    size="xs"
                    color={place.kind === "attraction" ? "spruce" : "amber"}
                    style={{ flex: 1 }}
                  >
                    {t.explore.openDetail}
                  </AppButton>
                  <AppButton
                    component="a"
                    href={place.mapyCzUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    size="xs"
                    variant="light"
                    color="spruce"
                  >
                    Mapy.cz ↗
                  </AppButton>
                </AppGroup>
              </AppCard>
            );
          })}
        </AppSimpleGrid>
      ) : (
        <AppDataTable data={items} columns={columns} />
      )}

      {hasMore && !isLoading ? (
        <AppGroup justify="center" mt="sm">
          <AppButton
            variant="light"
            color="spruce"
            disabled={isLoadingMore}
            onClick={() => void fetchCatalog(items.length, true)}
            leftSection={isLoadingMore ? <AppLoader size={14} color="spruce" /> : undefined}
          >
            {isLoadingMore
              ? locale === "cs"
                ? "Načítám další…"
                : "Loading more…"
              : locale === "cs"
                ? `Načíst dalších ${Math.min(PAGE_SIZE, totalCount - items.length)} míst`
                : `Load ${Math.min(PAGE_SIZE, totalCount - items.length)} more places`}
          </AppButton>
        </AppGroup>
      ) : null}
    </AppStack>
  );
}
