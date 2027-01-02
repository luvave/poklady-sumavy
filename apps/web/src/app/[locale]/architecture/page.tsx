import {
  AppBadge,
  AppCard,
  AppContainer,
  AppGroup,
  AppSimpleGrid,
  AppStack,
  AppText,
  AppTitle,
  UiIcon,
} from "@poklady/ui";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { isValidLocale, tLocale } from "@/lib/i18n";
import { buildLocalizedMetadata } from "@/lib/seo";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  if (!isValidLocale(locale)) return {};
  return buildLocalizedMetadata({
    locale,
    title: tLocale(locale, {
      cs: "O aplikaci — Architektura & technologie Poklady Šumavy",
      en: "About App — Architecture & Engineering of Poklady Šumavy",
      de: "Über die App — Architektur & Technologie von Poklady Šumavy",
    }),
    description: tLocale(locale, {
      cs: "Detailní popis architektury aplikace Poklady Šumavy: .NET 11, Next.js 16, PostgreSQL/PostGIS, sémantický web (Wikidata, JSON-LD, RDF), MapLibre GL a historické mapy ČÚZK/CENIA.",
      en: "Detailed architecture overview of Poklady Šumavy: .NET 11, Next.js 16, PostgreSQL/PostGIS, Semantic Web (Wikidata, JSON-LD, RDF), MapLibre GL, and ČÚZK/CENIA historical maps.",
      de: "Detaillierte Architekturbeschreibung von Poklady Šumavy: .NET 11, Next.js 16, PostgreSQL/PostGIS, Semantic Web und historische Karten.",
    }),
    csPath: "/cs/architecture",
    enPath: "/en/architecture",
    dePath: "/de/architecture",
  });
}

export default async function ArchitecturePage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isValidLocale(locale)) notFound();

  const stack = [
    ".NET 11 Minimal APIs",
    "Next.js 16 App Router",
    "React 19",
    "TypeScript Strict",
    "PostgreSQL + PostGIS",
    "EF Core + HybridCache",
    "MapLibre GL (WebGL)",
    "Turborepo + pnpm",
    "Wikidata SPARQL / RDF",
    "OpenStreetMap Overpass",
    "Schema.org JSON-LD",
    "ČÚZK / CENIA WMS",
  ];

  return (
    <AppContainer size="lg" py="xl">
      <AppStack gap="xl">
        <div>
          <AppBadge color="spruce" variant="light" mb="xs">
            {tLocale(locale, {
              cs: "Technická dokumentace & architektura",
              en: "Technical Documentation & Architecture",
              de: "Technische Dokumentation & Architektur",
            })}
          </AppBadge>
          <AppTitle order={1}>
            {tLocale(locale, {
              cs: "O aplikaci Poklady Šumavy",
              en: "About Poklady Šumavy",
              de: "Über Poklady Šumavy",
            })}
          </AppTitle>
          <AppGroup gap="sm" mt="sm" wrap="wrap">
            <a
              href="https://github.com/luvave/poklady-sumavy"
              target="_blank"
              rel="noopener noreferrer"
              className="poklady-hover-chip"
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 8,
                padding: "8px 14px",
                borderRadius: 8,
                background: "#1f5a3f",
                color: "#ffffff",
                fontWeight: 600,
                fontSize: 13.5,
                textDecoration: "none",
              }}
            >
              <UiIcon name="github" size={16} />
              <span>
                {tLocale(locale, {
                  cs: "Zdrojový kód na GitHubu",
                  en: "Source code on GitHub",
                  de: "Quellcode auf GitHub",
                })}
              </span>
              <UiIcon name="external" size={13} />
            </a>
          </AppGroup>
          <AppText c="dimmed" mt="xs" maw={820} lh={1.65}>
            {tLocale(locale, {
              cs: "Poklady Šumavy jsou produkční full-stack webová aplikace propojující přes 33 900 šumavských míst, zaniklých obcí, kulturních památek a lokálních výrobců s historickými mapami (1836–2026) a otevřenými daty sémantického webu.",
              en: "Poklady Šumavy is a production full-stack web application connecting over 33,900 Šumava landmarks, vanished villages, heritage monuments, and local producers with historical maps (1836–2026) and Semantic Web open data.",
              de: "Poklady Šumavy ist eine produktive Full-Stack-Webanwendung, die über 33.900 Orte, verschwundene Dörfer, Denkmäler und regionale Betriebe mit historischen Karten (1836–2026) und offenen Semantic-Web-Daten verbindet.",
            })}
          </AppText>
          <AppGroup gap="xs" mt="md" wrap="wrap">
            {stack.map((item) => (
              <AppBadge key={item} variant="outline" color="spruce" size="sm">
                {item}
              </AppBadge>
            ))}
          </AppGroup>
        </div>

        <AppSimpleGrid cols={{ base: 1, md: 2 }} spacing="lg">
          <AppCard withBorder p="lg" radius="md">
            <AppTitle order={2} fz={20} mb="xs">
              {tLocale(locale, {
                cs: "1. Backend: .NET 11 Vertical Slice API",
                en: "1. Backend: .NET 11 Vertical Slice API",
                de: "1. Backend: .NET 11 Vertical Slice API",
              })}
            </AppTitle>
            <AppText size="sm" lh={1.65}>
              {tLocale(locale, {
                cs: "API je postavené na .NET 11 Minimal APIs v architektuře Vertical Slice (Features/Atlas, Places, Semantic, Stats, Health) nad PostgreSQL/PostGIS a EF Core. Výkon zajišťuje víceúrovňová paměťová cache (HybridCache), předpočítané GeoJSON dlaždice, SQL filtrování s omezeným stránkováním a RFC 7807 ProblemDetails pro jednotné zpracování chyb.",
                en: "Built on .NET 11 Minimal APIs using Vertical Slice Architecture over PostgreSQL/PostGIS and EF Core. Performance is powered by HybridCache, pre-indexed GeoJSON projections, bounded SQL pagination, and RFC 7807 ProblemDetails error handling.",
                de: "Aufgebaut auf .NET 11 Minimal APIs in Vertical-Slice-Architektur über PostgreSQL/PostGIS und EF Core mit HybridCache, GeoJSON-Projektionen und RFC 7807 ProblemDetails.",
              })}
            </AppText>
          </AppCard>

          <AppCard withBorder p="lg" radius="md">
            <AppTitle order={2} fz={20} mb="xs">
              {tLocale(locale, {
                cs: "2. Frontend: Next.js 16, React 19 & přísné wrappery",
                en: "2. Frontend: Next.js 16, React 19 & Strict Wrappers",
                de: "2. Frontend: Next.js 16, React 19 & strikte Wrapper",
              })}
            </AppTitle>
            <AppText size="sm" lh={1.65}>
              {tLocale(locale, {
                cs: "Veřejné stránky využívají App Router s SSR/ISR, lokalizací CS / EN / DE (hreflang, canonical, dynamický sitemap.xml a Schema.org JSON-LD). Každá knihovna třetí strany (Mantine 9, TanStack Table v9, MapLibre GL) je zapouzdřená za vlastním rozhraním v @poklady/ui a apps/web/src/lib/* — vynuceno automaticky přes ESLint pravidlo no-restricted-imports.",
                en: "Public routes use App Router with SSR/ISR, CS/EN/DE localization (hreflang, canonical, dynamic sitemap.xml, and Schema.org JSON-LD). Every third-party library (Mantine 9, TanStack Table v9, MapLibre GL) is wrapped behind @poklady/ui and apps/web/src/lib/*, enforced via ESLint no-restricted-imports.",
                de: "Öffentliche Routen nutzen App Router mit SSR/ISR und CS/EN/DE-Lokalisierung. Alle Drittanbieter-Bibliotheken sind strikt hinter @poklady/ui und internen Wrappern gekapselt.",
              })}
            </AppText>
          </AppCard>

          <AppCard withBorder p="lg" radius="md">
            <AppTitle order={2} fz={20} mb="xs">
              {tLocale(locale, {
                cs: "3. Sémantický web, datová pipeline & půlnoční sync",
                en: "3. Semantic Web, Data Pipeline & Midnight Sync",
                de: "3. Semantic Web, Daten-Pipeline & Mitternachts-Sync",
              })}
            </AppTitle>
            <AppText size="sm" lh={1.65}>
              {tLocale(locale, {
                cs: "Oddělený modul Infrastructure/Sync kombinuje Wikidata SPARQL (33 500+ entit, QID, NPÚ ID, historické názvy, osobnosti), OpenStreetMap Overpass (468 lokálních farem, pekáren, pivovarů a řemesel) a legální extrakci veřejného Schema.org JSON-LD z webů výrobců. Každá entita má navíc vlastní 5★ Linked Open Data JSON-LD endpoint (/api/places/{slug}/linked-data). Synchronizace běží automaticky každou půlnoc (BackgroundService + GitHub Actions cron).",
                en: "A dedicated Infrastructure/Sync module combines Wikidata SPARQL (33,500+ entities), OpenStreetMap Overpass (468 regional farms, bakeries, breweries, and crafts), and public Schema.org JSON-LD enrichment from producer websites. Every entity also publishes a 5-Star Linked Open Data JSON-LD endpoint (/api/places/{slug}/linked-data). Sync runs automatically at midnight via BackgroundService and GitHub Actions cron.",
                de: "Das Sync-Modul kombiniert Wikidata SPARQL, OpenStreetMap Overpass und öffentliches Schema.org JSON-LD. Jede Entität bietet einen Linked-Open-Data JSON-LD Endpoint; die Aktualisierung läuft automatisch um Mitternacht.",
              })}
            </AppText>
          </AppCard>

          <AppCard withBorder p="lg" radius="md">
            <AppTitle order={2} fz={20} mb="xs">
              {tLocale(locale, {
                cs: "4. Mapy (WebGL) & 8vrstvý Stroj času (1836–2026)",
                en: "4. WebGL Maps & 8-Era Time Machine (1836–2026)",
                de: "4. WebGL-Karten & 8-Epochen-Zeitmaschine (1836–2026)",
              })}
            </AppTitle>
            <AppText size="sm" lh={1.65}>
              {tLocale(locale, {
                cs: "Atlas vykresluje 33 900+ bodů plynule přes MapLibre GL WebGL clustering a same-origin CDN GeoJSON proxy (úvodní RSC payload je pouze ~8 KB). Stroj času na každém detailu porovnává historické vojenské mapování (1836, 1877), letecké ortofoto z 50. let (CENIA WMS), současné ortofoto ČÚZK, reliéfní Lidar (DMR 5G) a vektorovou mapu OpenFreeMap.",
                en: "The Atlas renders 33,900+ markers smoothly using MapLibre GL WebGL clustering and a same-origin CDN-cached GeoJSON proxy (~8 KB initial RSC payload). The embedded Time Machine compares 1836/1877 military surveys, 1950s CENIA aerial orthophotos, modern ČÚZK orthophotos, Lidar DMR 5G hillshade, and OpenFreeMap vectors.",
                de: "Der Atlas rendert 33.900+ Punkte flüssig über MapLibre GL WebGL-Clustering. Die Zeitmaschine vergleicht Militärkarten (1836/1877), 1950er Luftbilder (CENIA), ČÚZK-Orthofotos, Lidar DMR 5G und OpenFreeMap.",
              })}
            </AppText>
          </AppCard>
        </AppSimpleGrid>

        <AppCard withBorder p="lg" radius="md" style={{ background: "#f7faf8" }}>
          <AppTitle order={2} fz={20} mb="xs">
            {tLocale(locale, {
              cs: "5. Kvalita, bezpečnost & CI/CD",
              en: "5. Quality Gates, Security & CI/CD",
              de: "5. Qualitätssicherung, Sicherheit & CI/CD",
            })}
          </AppTitle>
          <AppText size="sm" lh={1.65}>
            {tLocale(locale, {
              cs: "Monorepo (Turborepo + pnpm) hlídá každý commit přes Husky & Commitlint (Conventional Commits) a GitHub Actions CI: Prettier, ESLint, strict TypeScript, automatický audit licencí všech produkčních balíčků (pouze permisivní licence), dotnet format, integrační xUnit testy a produkční buildy pro Vercel (frontend) a Render (Docker .NET 11 API). Vnější HTTP dotazy mají SSRF ochranu (blokování privátních IP rozsahů a vynucené HTTPS).",
              en: "The Turborepo + pnpm monorepo enforces Husky & Commitlint (Conventional Commits) and GitHub Actions CI: Prettier, ESLint, strict TypeScript, automated production dependency license auditing, dotnet format, xUnit integration tests, and production deployments to Vercel and Render (Docker .NET 11 API), with SSRF-protected HTTPS outbound fetching.",
              de: "Das Monorepo erzwingt Conventional Commits, Prettier, ESLint, strict TypeScript, Lizenz-Audits, dotnet format, xUnit-Tests und sichere Deployments auf Vercel und Render.",
            })}
          </AppText>
        </AppCard>
      </AppStack>
    </AppContainer>
  );
}
