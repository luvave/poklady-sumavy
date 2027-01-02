# Poklady Šumavy

Bilingual (**CS / EN**) Šumava tourist, historical heritage, and local-food discovery platform built as a production-grade **.NET 11 + Next.js 16 + Mantine 9 + TanStack** Turborepo monorepo.

## Highlights

- **Custom Šumava Topographic Map:** Bespoke MapLibre GL vector style (OpenFreeMap / OpenStreetMap ODbL) with attractions, vanished villages (_zaniklé obce_), local farms, and regional crafts.
- **Attractions + Local Food (`<= 10 km`):** PostGIS spatial queries surface nearby farm shops, dairies, bakeries, and craft producers with direct producer links and free **Mapy.cz** route deep-links.
- **SEO-First & NextFaster Performance:** Server-rendered localized pages (`/cs/mista/[slug]`, `/en/places/[slug]`, `/cs/farmy/[slug]`, `/cs/kategorie/[slug]`), Schema.org `JSON-LD`, dynamic `sitemap.xml`, bidirectional `hreflang`, and `.NET 11 HybridCache` + background semantic-web sync.
- **Daily Game & Tourist Passport:** 5-round _"Kde na Šumavě?"_ guessing game over Wikimedia Commons archival photos, plus Clerk-authenticated Favorites, Check-ins, 4 Šumava challenges, and GDPR consent/export/deletion.
- **Senior Architecture:** Strict third-party library wrappers (`@poklady/ui`, `apps/web/src/lib/*`, `Infrastructure/*`) enforced via ESLint `no-restricted-imports`, automated CI license compliance gate, Conventional Commits, and AI-ready skills in `.agents/skills/`.

## Monorepo Structure

- `apps/web` — Next.js 16 (App Router, React 19, TypeScript, `next-intl` 4)
- `apps/api` — .NET 11 Minimal APIs (Vertical Slices, EF Core + PostGIS, xUnit)
- `packages/ui` — Mantine 9 + TanStack Table v9 + TanStack Virtual v3 wrapper layer
- `packages/api-client` — OpenAPI-generated TypeScript API client
- `packages/config` — Shared ESLint 9, Prettier, and TypeScript configs

## Local Development

```bash
cp .env.example .env
docker compose up -d
pnpm install
pnpm dev
```

## Data & License Attributions

- **Map & POI data:** © OpenStreetMap contributors (ODbL 1.0) via OpenFreeMap & Overpass API.
- **Historical metadata & media:** Wikidata (CC0 1.0), Wikipedia & Wikimedia Commons (per-item author and CC license shown alongside each photo).
- **Weather forecasts:** Open-Meteo.com (CC BY 4.0).
- **Route links:** Free outbound deep-links to Mapy.cz.
