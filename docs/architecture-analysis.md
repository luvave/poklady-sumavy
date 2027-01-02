# Poklady Šumavy — Podrobná produktová a technická analýza

> **Název produktu:** Poklady Šumavy (`poklady-sumavy` / `pokladysumavy.cz`)  
> **Jazyky:** Bilingvní čeština (`cs`) a angličtina (`en`)  
> **Cíl:** Rychlý, unikátní a reálně použitelný turistický nástroj pro **Šumavu** (atrakce + lokální farmy a regionální produkty + historie ze sémantického webu + denní hra), který zároveň slouží jako **senior-level produkční portfolio (.NET 11 + Next.js 16 / React 19 + Mantine 9 + TanStack)**.

---

## 1. Produktová vize, persony a pevný rozsah v1

### Pro koho aplikaci stavíme

1. **Turista / rodina plánující víkend na Šumavě (CZ & EN):** Hledá zajímavé místo (vrchol, jezero, hrad, zaniklou obec), aktuální počasí a rovnou si k výletu najde poctivou lokální farmu nebo pekárnu v okolí (<= 10 km) a jedním klikem otevře trasu v **Mapy.cz**.
2. **Hravý návštěvník (fanoušek _kdetosakra.cz_ / GeoGuessr):** Chce si za 60 sekund bez registrace zahrát denní 5kolovou hru **„Kde na Šumavě?“** nad archivními fotkami z Wikimedia Commons.
3. **Recruiter / technický lídr:** Prohlédne si živou aplikaci, přepne na `/o-mne` a `/architektura`, otevře veřejný GitHub monorepo a uvidí špičkový clean code, low coupling, wrappery, SEO, výkon, licence a AI-ready workflow.

### Striktní rozsah v1 (jednoduchý, čistý nástroj — žádné přebujelé monstrum)

| V rozsahu v1 (Ano)                                                                       | Mimo rozsah v1 (Ne)                                                      |
| ---------------------------------------------------------------------------------------- | ------------------------------------------------------------------------ |
| Pouze region **Šumava** (kurátorovaná + synchronizovaná data)                            | Celá Evropa / globální pokrytí                                           |
| Bilingvní **CS / EN** s lokalizovanými SEO URL a `hreflang`                              | Uživatelské nahrávání POI a moderační fronta                             |
| Vlastní topografická **MapLibre GL** mapa + split katalog + `Cmd+K` Spotlight            | Vlastní turn-by-turn navigace (řešíme zdarma deep-linkem do **Mapy.cz**) |
| Atrakce + **Lokální farmy & regionální produkty** + přímé odkazy na výrobce              | E-shop / platební brána                                                  |
| Prostorový dotaz „Okolní farmy <= 10 km“ (PostGIS)                                       | Sociální síť, komentáře, chat                                            |
| Denní 5kolová hra **„Kde na Šumavě?“** + cvičný režim + žebříček                         | Real-time WebSocket multiplayer                                          |
| Účet (Clerk): **Oblíbené**, **Check-iny**, **Plán výletu**, **4 Šumavské výzvy**         | Uživatelský editor vlastních výzev (v2)                                  |
| Právní soulad: **GDPR souhlasy**, **Cookie Bar**, **smazání účtu**, **atribuce licencí** | Vlastní CMS administrace                                                 |
| Portfolio stránky **`/o-mne`** a **`/architektura`**                                     | Blogovací platforma                                                      |

---

## 2. Priorita č. 1 — SEO-First architektura (Google & Seznam)

SEO je navržené od základu tak, aby web reálně vyskakoval na organické dotazy typu _„zaniklé obce Šumava“_, _„lokální farmy Šumava“_, _„Hůrka Šumava historie“_, _„kde koupit sýry na Šumavě“_, _„Šumava hidden gems“_.

### 2.1 Lokalizovaná URL taxonomie (CS & EN)

| Účel stránky                      | Česká URL (`cs`)                                   | Anglická URL (`en`)                        | Rendering           |
| --------------------------------- | -------------------------------------------------- | ------------------------------------------ | ------------------- |
| Domovská stránka & SEO rozcestník | `/cs`                                              | `/en`                                      | SSR / ISR (1h)      |
| Interaktivní mapa & katalog       | `/cs/objevuj`                                      | `/en/explore`                              | SSR + client map    |
| Programatické SEO kategorie       | `/cs/kategorie/[slug]`                             | `/en/categories/[slug]`                    | ISR (1h)            |
| Detail turistického místa         | `/cs/mista/[slug]`                                 | `/en/places/[slug]`                        | ISR (1h)            |
| Detail lokální farmy / výrobce    | `/cs/farmy/[slug]`                                 | `/en/farms/[slug]`                         | ISR (1h)            |
| Denní hra „Kde na Šumavě?“        | `/cs/kde-na-sumave`                                | `/en/play`                                 | SSR + client game   |
| Pas, oblíbené a výzvy             | `/cs/pas`                                          | `/en/passport`                             | Dynamic (`noindex`) |
| Portfolio — O mně                 | `/cs/o-mne`                                        | `/en/about`                                | Static / ISR        |
| Portfolio — Architektura          | `/cs/architektura`                                 | `/en/architecture`                         | ISR (5m)            |
| Právní stránky                    | `/cs/podminky`, `/cs/ochrana-udaju`, `/cs/licence` | `/en/terms`, `/en/privacy`, `/en/licenses` | Static              |

### 2.2 Programatické SEO huby (`/kategorie/[slug]`)

Každá kategorie má vlastní indexovatelnou stránku s úvodním textem, `ItemList` JSON-LD a interními odkazy:

- _Zaniklé obce Šumavy_ (`zanikle-obce` / `vanished-villages`)
- _Lokální farmy a sýrárny na Šumavě_ (`lokalni-farmy` / `local-farms`)
- _Šumavské vrcholy a rozhledny_ (`vrcholy-a-rozhledny` / `peaks-and-lookouts`)
- _Ledovcová jezera Šumavy_ (`ledovcova-jezera` / `glacial-lakes`)
- _Hrady a historické památky Šumavy_ (`hrady-a-pamatky` / `castles-and-heritage`)
- _Regionální řemesla a produkty Šumavy_ (`regionalni-produkty` / `regional-crafts`)

### 2.3 Strukturovaná data (`JSON-LD` / Schema.org)

- **Atrakce (`/mista/[slug]`):** `TouristAttraction` + `GeoCoordinates` + `image` (s licencí a autorem) + `sameAs` (Wikidata/Wikipedia URL) + `BreadcrumbList`.
- **Farma / výrobce (`/farmy/[slug]`):** `LocalBusiness` / `FoodEstablishment` + `GeoCoordinates` + `makesOffer` (lokální produkty: sýry, med, pečivo, řemeslo) + `url` (oficiální web výrobce) + `BreadcrumbList`.
- **Kategorie (`/kategorie/[slug]`):** `CollectionPage` + `ItemList` + `BreadcrumbList`.
- **Portfolio (`/o-mne`, `/architektura`):** `Person` + `WebApplication`.

### 2.4 Technické SEO & Core Web Vitals

- **Plné SSR HTML pro boty:** Googlebot i SeznamBot dostanou hotový HTML obsah (nadpisy `h1`–`h3`, texty, odkazy na okolní farmy, JSON-LD) bez nutnosti čekat na klientský JS.
- **Kanonické URL + `hreflang`:** Každá stránka generuje `<link rel="canonical">` a `<link rel="alternate" hreflang="cs|en|x-default">`.
- **Dynamický `sitemap.xml` a `robots.txt`:** Generováno v Next.js přímo z DB (místa, farmy, kategorie, `lastmod`, jazykové `alternates`); soukromé stránky (`/pas`) označeny `noindex`.
- **Dynamické OpenGraph obrázky (`next/og`):** Každé místo, farma i sdílený výsledek denní hry má vlastní náhledovou kartu pro sdílení na Facebooku/X/LinkedIn.
- **Interní prolinkování (SEO graf):** Každá atrakce odkazuje na _okolní farmy <= 10 km_, svou _kategorii_ a _související historická místa_ → silný crawl budget a tematická autorita.
- **Cílové Core Web Vitals:** LCP `< 1.2 s`, INP `< 100 ms`, CLS `0.00`.

---

## 3. Právní soulad, Licence, GDPR & Cookie Bar

### 3.1 Audit licencí všech externích API a dat

| Zdroj dat / služba                         | Licence                                                     | Povinnosti a jak je splníme v aplikaci                                                                                                                                                              |
| ------------------------------------------ | ----------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Wikidata SPARQL**                        | `CC0 1.0` (Public Domain)                                   | Bez omezení; v `/licence` uvedeme zdroj pro transparentnost.                                                                                                                                        |
| **Wikipedia REST API**                     | `CC BY-SA 4.0`                                              | U každého převzatého souhrnu zobrazíme odkaz na zdrojový článek a licenci `CC BY-SA 4.0`.                                                                                                           |
| **Wikimedia Commons**                      | Různé (`CC0`, `CC BY 4.0`, `CC BY-SA 4.0`, Public Domain)   | Sync job ukládá do DB `image_author`, `image_license`, `image_source_url` — pod každou fotkou zobrazíme přesnou atribuci. **Soubory bez jasné otevřené licence se při syncu automaticky přeskočí.** |
| **OpenStreetMap / Overpass / OpenFreeMap** | `ODbL 1.0`                                                  | Povinná viditelná atribuce `© OpenStreetMap contributors` přímo v rohu mapy a v `/licence`.                                                                                                         |
| **Open-Meteo API**                         | `CC BY 4.0` (free / nekomerční tier)                        | Viditelná atribuce `Weather data by Open-Meteo.com (CC BY 4.0)` v kartě počasí a v `/licence`.                                                                                                      |
| **Mapy.cz (pouze zdarma deep-linky)**      | Běžný hypertextový odkaz (`https://mapy.cz/turisticka?...`) | **Nepoužíváme placené Mapy.cz API ani jejich mapové dlaždice** — pouze otevíráme veřejný odkaz na souřadnice/trasu v novém okně (`rel="noopener noreferrer"`).                                      |

### 3.2 Automatický audit licencí knihoven (CI Gate)

- **Povolené licence:** Pouze permisivní open-source licence (`MIT`, `Apache-2.0`, `BSD-2-Clause`, `BSD-3-Clause`, `ISC`, `0BSD`, `MPL-2.0`).
- **Zakázané licence v CI:** `GPL`, `AGPL`, `SSPL`, proprietární/neznámé licence → CI build selže.
- **Nástroje v CI:** `pnpm licenses list --json` (vlastní skript s allowlistem) pro JS/TS a `dotnet-project-licenses` pro NuGet balíčky.

### 3.3 GDPR, Registrace, Souhlasy a Cookie Bar

- **Registrace & Onboarding souhlas:** Po registraci přes Clerk (před prvním uložením osobních dat jako oblíbené/check-in) uživatel potvrdí:
  1. **Povinný souhlas:** Podmínky použití (`/podminky`) + seznámení se Zásadami ochrany osobních údajů (`/ochrana-udaju`).
  2. **Auditní záznam v DB (`user_consents`):** `clerk_user_id`, `policy_version`, `accepted_at`, `ip_hash` (anonymizovaný).
- **GDPR práva v nastavení účtu (`/pas/nastaveni`):**
  - **Export mých dat (JSON)** — stažení všech check-inů, oblíbených a herních skóre.
  - **Smazat účet a všechna data** — kaskádové smazání záznamů v Neon DB + smazání účtu v Clerk přes Backend API.
- **Cookie Consent Bar (EU / ČR ePrivacy compliant):**
  - Kategorizace: **Nezbytné** (vždy aktivní: Clerk auth session, jazyková preference, uložení volby cookies) vs. **Analytické** (výchozí **VYPNUTO** — striktní opt-in).
  - Realizováno přes Mantine `Paper` + `Switch` + `Modal` („Nastavení cookies“) s tlačítky **Přijmout vše**, **Pouze nezbytné** a **Nastavení** (stejná vizuální váha, žádné dark patterns).
  - Trvalý odkaz **„Nastavení cookies“** v patičce pro kdykoliv změnu souhlasu.

---

## 4. Senior-level architektura: Low Coupling, DRY, SRP & Wrappery

Aby byl kód skutečně na **seniorní produkční úrovni**, dodržujeme tato pravidla napříč celým monorepem:

### 4.1 Pravidlo striktních wrapperů (Adapter / Facade Pattern)

**Žádný doménový nebo feature kód nesmí přímo importovat externí knihovnu.** Každá knihovna je zapouzdřená za naším vlastním rozhraním (wrapperem) a toto pravidlo **automaticky vynucuje ESLint (`no-restricted-imports`)** na FE a **ArchUnitNET / Roslyn** (členění projektů/vrstev) na BE:

| Externí knihovna                                 | Kde je zapouzdřená (Wrapper)                                                                                                                 | Co používá zbytek aplikace                                         |
| ------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------ |
| **Mantine (`@mantine/*`)**                       | `packages/ui/src/components/*` (`AppShellLayout`, `PlaceCard`, `DrawerPanel`, `SearchSpotlight`, `Toast`, `DataSkeleton`, `ConfirmModal`...) | Doménové komponenty importují **pouze** z `@poklady/ui`            |
| **TanStack Query (`@tanstack/react-query`)**     | `apps/web/src/lib/query/` (`createAppQuery`, `createAppMutation`, `QueryProvider`, `queryKeys`)                                              | Features používají jen typované hooky a `createAppQuery`           |
| **TanStack Table (`@tanstack/react-table`)**     | `packages/ui/src/components/DataTable/` (`AppDataTable`)                                                                                     | Přehled míst/farem a herní žebříček používají `AppDataTable`       |
| **TanStack Virtual (`@tanstack/react-virtual`)** | `packages/ui/src/components/VirtualList/` (`AppVirtualList`)                                                                                 | Katalog míst v `/objevuj` používá `AppVirtualList`                 |
| **MapLibre GL (`maplibre-gl`, `react-map-gl`)**  | `apps/web/src/lib/map/` (`SumavaMap`, `MapMarker`, `sumavaTopoStyle`)                                                                        | Stránky `/objevuj` a `/kde-na-sumave` neznají interní MapLibre API |
| **Clerk (`@clerk/nextjs`)**                      | `apps/web/src/lib/auth/` (`useAppAuth`, `AuthGuard`, `getServerSession`)                                                                     | Snadná vyměnitelnost auth providera bez zásahu do features         |
| **next-intl (`next-intl`)**                      | `apps/web/src/lib/i18n/` (`useAppTranslation`, `AppLink`, `routing`)                                                                         | Jednotná práce s bilingvními routami                               |
| **Externí HTTP API v .NET**                      | `PokladySumavy.Api/Infrastructure/External/` (`IWikidataClient`, `IOsmOverpassClient`, `IWeatherClient`)                                     | Business handlery závisí jen na rozhraních (Dependency Inversion)  |
| **Cache v .NET (`HybridCache`)**                 | `PokladySumavy.Api/Infrastructure/Caching/` (`IAppCache`)                                                                                    | Testovatelné a snadno vyměnitelné za Redis/in-memory               |

### 4.2 Zásady SRP, DRY & Feature-Sliced struktura

- **SRP (Single Responsibility Principle):** Každý soubor má jeden důvod ke změně — UI prezentační komponenta neřeší fetchování ani byznys logiku; .NET Vertical Slice odděluje `Endpoint.cs` (HTTP binding), `Handler.cs` (byznys logika), `Validator.cs` (FluentValidation) a `Contracts.cs` (DTO).
- **DRY (Don't Repeat Yourself):**
  - Jediný zdroj pravdy pro API typy: `.NET OpenAPI spec` → `pnpm gen:api` → `packages/api-client`.
  - Jediný zdroj pravdy pro URL a SEO metadata: `src/lib/seo/` (generuje `title`, `description`, `canonical`, `hreflang`, `JSON-LD` ze společných builderů).
  - Sdílené Mantine design tokeny v `packages/ui/src/theme/sumavaTheme.ts`.

---

## 5. Využití Mantine & TanStack ekosystému

### 5.1 Mantine komponenty podle obrazovek

- **Navigace & Shell:** `AppShell`, `Burger`, `Drawer` (mobilní menu), `Menu` (uživatelský profil), `SegmentedControl` (přepínač `CS / EN`), `ActionIcon`, `Tooltip`.
- **Vyhledávání & Filtry:** `@mantine/spotlight` (`Cmd+K` okamžité vyhledávání atrakcí a farem), `TextInput`, `Chip.Group`, `Select`, `MultiSelect`, `Breadcrumbs`.
- **Obsah & Detail místa:** `Card`, `Badge`, `Image`, `Timeline` (historická osa z Wikidat), `HoverCard` (náhled propojených entit), `Accordion` (praktické tipy & licence fotek), `Alert` (chybové/informační stavy), `Skeleton` (loading stavy bez CLS).
- **Hra & Pas:** `Progress`, `RingProgress` (skóre & splnění výzev), `Tabs`, `Modal` (GDPR souhlas, smazání účtu, potvrzení), `@mantine/notifications` (optimistická zpětná vazba), `@mantine/nprogress` (indikátor navigace), `@mantine/form` (formuláře poznámek a nastavení).

### 5.2 TanStack knihovny

- **`@tanstack/react-query`:** Klientská cache, prefetch při najetí myší na kartu/špendlík, **optimistické aktualizace** pro _Oblíbené_ a _Check-iny_ s automatickým rollbackem při chybě.
- **`@tanstack/react-table`:** Přepínatelný tabulkový přehled míst/farem (řazení podle nadmořské výšky, vzdálenosti, kategorie) a denní žebříček ve hře.
- **`@tanstack/react-virtual`:** Virtualizovaný seznam v levém panelu mapy pro okamžité 60fps scrollování bez zbytečných DOM nodů.

---

## 6. Struktura Monorepa (Turborepo + pnpm)

```text
poklady-sumavy/
├── apps/
│   ├── web/                              # Next.js 16.5 (App Router, React 19.3, TS, Mantine 9)
│   │   ├── src/
│   │   │   ├── app/[locale]/             # Tenké route soubory (SSR/ISR + metadata + JSON-LD)
│   │   │   │   ├── page.tsx              # Domů & SEO huby
│   │   │   │   ├── objevuj/              # Interaktivní mapa + katalog
│   │   │   │   ├── mista/[slug]/         # SEO detail atrakce
│   │   │   │   ├── farmy/[slug]/         # SEO detail lokální farmy / výrobce
│   │   │   │   ├── kategorie/[slug]/     # Programatické SEO kategorie
│   │   │   │   ├── kde-na-sumave/        # Denní hra
│   │   │   │   ├── pas/                  # Oblíbené, check-iny, výzvy, GDPR nastavení
│   │   │   │   ├── o-mne/                # Portfolio: About Lukas
│   │   │   │   ├── architektura/         # Portfolio: How It's Built + live stats
│   │   │   │   └── (legal)/              # podminky, ochrana-udaju, licence
│   │   │   ├── features/                 # Feature moduly (SRP): explore/, place-detail/, game/, passport/, legal/, portfolio/
│   │   │   ├── lib/                      # Wrappery externích knihoven (auth/, query/, map/, i18n/, seo/, consent/)
│   │   │   ├── messages/                 # cs.json, en.json
│   │   │   └── env.ts                    # @t3-oss/env-nextjs (Zod validace při startu)
│   │   └── next.config.ts
│   └── api/                              # .NET 11 Web API (Vertical Slices + Dockerfile)
│       ├── PokladySumavy.Api/
│       │   ├── Features/                 # Places/, Farms/, Categories/, Game/, Passport/, Favorites/, Consent/, Weather/, Sync/, Metrics/
│       │   ├── Domain/                   # Entity, ValueObjects, doménová pravidla
│       │   ├── Infrastructure/           # Persistence (EF Core + PostGIS), External (Wikidata/OSM/Meteo), Caching, Auth
│       │   ├── Common/                   # ProblemDetails, RateLimiting, Options validation
│       │   └── Dockerfile
│       └── PokladySumavy.Tests/          # xUnit + WebApplicationFactory + Testcontainers
├── packages/
│   ├── ui/                               # Jediný wrapper kolem Mantine, TanStack Table & Virtual + Šumava Theme
│   ├── api-client/                       # Auto-generovaný TS klient z .NET OpenAPI (`openapi-typescript`)
│   └── config/                           # Sdílený ESLint 9 flat config (včetně `no-restricted-imports`), Prettier, tsconfig
├── .agents/
│   └── skills/                           # AI-ready & triggerovatelné repo skills
│       ├── add-api-endpoint/SKILL.md
│       ├── add-bilingual-feature/SKILL.md
│       ├── sync-sumava-data/SKILL.md
│       ├── seo-and-perf-audit/SKILL.md
│       └── verify-pr/SKILL.md
├── .husky/                               # pre-commit (lint-staged + dotnet format), commit-msg (commitlint)
├── scripts/check-licenses.mjs            # CI allowlist audit licencí (MIT/Apache/BSD...)
├── AGENTS.md                             # Architektonická mapa a pravidla pro AI agenty
├── render.yaml                           # Blueprint pro bezplatný .NET Docker hosting na Renderu
├── turbo.json
├── pnpm-workspace.yaml
└── .editorconfig
```

---

## 7. Databázové schéma (Neon PostgreSQL + PostGIS) & API kontrakty

### 7.1 Klíčové tabulky

- **`places`**: `id`, `slug_cs` (unique), `slug_en` (unique), `kind` (`attraction | farm | craft`), `category` (`peak | lake | castle | vanished_village | lookout | farm | bakery | brewery | craft`), `name_cs`, `name_en`, `summary_cs`, `summary_en`, `location` (`geography(Point, 4326)` + `GiST` index), `elevation_m`, `founded_year`, `wikidata_id`, `osm_id`, `wikipedia_url_cs`, `wikipedia_url_en`, `website_url`, `opening_hours`, `local_products_tags[]`, `image_url`, `image_author`, `image_license`, `image_source_url`, `is_curated`, `updated_at`.
- **`place_semantic_links`**: `id`, `place_id`, `relation_type` (`era | person | event | style`), `label_cs`, `label_en`, `wikidata_id`, `wikipedia_url`.
- **`challenges`** & **`challenge_places`**: 4 kurátorované šumavské výzvy + přiřazená místa.
- **`user_favorites`**: `clerk_user_id`, `place_id`, `created_at` (composite PK) — ukládání oblíbených míst a farem.
- **`user_checkins`**: `id`, `clerk_user_id`, `place_id`, `visited_at`, `note`, `created_at` (unique `clerk_user_id, place_id`).
- **`user_consents`**: `id`, `clerk_user_id`, `policy_version`, `accepted_at`, `analytics_opt_in`.
- **`daily_games`** & **`game_attempts`**: deterministická 5kolová denní hra + skóre a série.

### 7.2 Přehled hlavních REST API endpointů (.NET 11)

| Metoda & Cesta                                | Auth      | Cache / ISR       | Účel                                                                                   |
| --------------------------------------------- | --------- | ----------------- | -------------------------------------------------------------------------------------- |
| `GET /api/v1/places`                          | Veřejné   | `HybridCache` 5m  | Seznam míst/farem s filtry (kategorie, text, bbox, stránkování)                        |
| `GET /api/v1/places/{slug}`                   | Veřejné   | `HybridCache` 15m | Detail místa + sémantické odkazy + licence fotky + **okolní farmy <= 10 km (PostGIS)** |
| `GET /api/v1/categories/{slug}`               | Veřejné   | `HybridCache` 30m | Data pro programatické SEO huby                                                        |
| `GET /api/v1/weather?lat=&lon=`               | Veřejné   | `HybridCache` 30m | Proxied Open-Meteo předpověď (zaokrouhleno na 5 km mřížku)                             |
| `GET /api/v1/sitemap-entries`                 | Veřejné   | `HybridCache` 1h  | Slugs + `updated_at` pro Next.js `sitemap.xml`                                         |
| `GET /api/v1/game/daily`                      | Veřejné   | `HybridCache` 1h  | 5 kol dnešní hry (bez vyzrazení přesných souřadnic!)                                   |
| `POST /api/v1/game/daily/guess`               | Volitelné | —                 | Serverový výpočet vzdálenosti (PostGIS `ST_Distance`) a skóre                          |
| `GET/POST/DELETE /api/v1/me/favorites`        | Clerk JWT | No-store          | Správa oblíbených míst a farem                                                         |
| `GET/POST/DELETE /api/v1/me/checkins`         | Clerk JWT | No-store          | Šumavský pas & progres výzev                                                           |
| `POST /api/v1/me/consent`                     | Clerk JWT | No-store          | Uložení GDPR souhlasu (verze + timestamp)                                              |
| `GET /api/v1/me/export` & `DELETE /api/v1/me` | Clerk JWT | No-store          | GDPR export dat (JSON) & kompletní smazání účtu                                        |
| `GET /api/v1/metrics/public`                  | Veřejné   | `HybridCache` 1m  | Živé statistiky pro `/architektura` (počet míst, cache hit rate, latence)              |

---

## 8. Nasazení, Bezpečnost, DX & AI-Ready repozitář

- **Nasazení (100% zdarma & spravovatelné z Devina):**
  - `apps/web` → **Vercel** (PR preview URL, Edge CDN, `next/image`, `next/og`).
  - `Clerk` + `Neon PostgreSQL/PostGIS` → **Vercel Marketplace** (přímo přes `vercel integration` CLI z Devina).
  - `apps/api` → **Render Free Docker** (`render.yaml` Blueprint). Veřejné SEO stránky používají Next.js ISR, takže případný cold start free-tier kontejneru nezpomalí návštěvníky ani Googlebota.
- **Bezpečnost:** Clerk RS256 JWKS validace v .NET, přísný CORS allowlist, ASP.NET Core `RateLimiter`, CSP/HSTS hlavičky v Next.js, validace env proměnných při startu (`@t3-oss/env-nextjs` + `ValidateOnStart()`), RFC 7807 `ProblemDetails`.
- **DX & CI/CD:** ESLint 9 flat config (včetně `no-restricted-imports` pro vynucení wrapperů + `jsx-a11y`), Prettier, `.editorconfig`, Roslyn analyzers (`TreatWarningsAsErrors`), `dotnet format`, Husky + `lint-staged` + Commitlint, CI license check.
- **AI-Ready Repo:** `AGENTS.md` + 5 triggerovatelných skills v `.agents/skills/` (`add-api-endpoint`, `add-bilingual-feature`, `sync-sumava-data`, `seo-and-perf-audit`, `verify-pr`).

---

## 9. Plán realizace (4 fáze)

1. **Fáze 1 — Produkční Monorepo Scaffold:** Turborepo 2 + pnpm, Next.js 16 + React 19 + next-intl 4 + Mantine 9 wrappery (`packages/ui`) + TanStack wrappery (Query v5, Table v9, Virtual v3), .NET 11 API + EF Core PostGIS, Husky/ESLint (`no-restricted-imports`)/Prettier/`dotnet format`, CI včetně license auditu, `AGENTS.md` + AI skills.
2. **Fáze 2 — Šumavská data, Vlastní mapa & SEO stránky:** Seed kurátorovaných míst + lokálních farem, `.NET` sync job (Wikidata/Wikimedia s licencemi + OSM Overpass) + Open-Meteo proxy, vlastní MapLibre topografický styl, `/objevuj`, `/mista/[slug]`, `/farmy/[slug]`, `/kategorie/[slug]`, `JSON-LD`, `sitemap.xml`, `hreflang`, Mapy.cz deep-linky.
3. **Fáze 3 — Auth (Clerk), GDPR, Oblíbené, Pas & Hra:** Propojení Clerk JWT s .NET, GDPR onboarding souhlas + Cookie Bar + export/smazání účtu, Oblíbené & Check-iny s TanStack Query optimistic updates, 4 Šumavské výzvy (`/pas`), denní hra `/kde-na-sumave` + TanStack Table žebříček.
4. **Fáze 4 — Portfolio (`/o-mne`, `/architektura`), Performance & Nasazení:** Živé metriky, Core Web Vitals & NextFaster audit, nasazení na Vercel + Neon + Clerk + Render.
